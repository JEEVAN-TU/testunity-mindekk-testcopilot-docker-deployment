import { Request, Response } from "express";
import axios from 'axios';
import qs from "qs";
import FigmaTestCase from "../../models/figmaTestCases.model";
import { TestCaseModel } from "../../models/testCases.model";
import ConnectionHistoryModel from "../../models/ConnectionHistorySchema";
import User from "../../models/user.model";
import Integration from "../../models/userIntegrations.model";
import { AIGenerationHistoryModel } from '../../models/aiGenerationHistory.model';
import mongoose, { Types } from 'mongoose'

import {
  saveFigmaTestCases,
  getFigmaTestCasesByUserId,
  updateFigmaTestCasesById,
  deleteFigmaTestCasesById,
  // createFigmaTestHistoryByUserId,
} from "../../services/figmaTestCases.service"

import { AIConfigModel } from '../../models/aiConfig.model';
import { generateTestCasesWithLLM, reviewTestCases } from '../../utils/llmService';
const {
  FIGMA_CLIENT_ID,
  FIGMA_CLIENT_SECRET,
} = process.env;
const FIGMA_REDIRECT_URI = process.env.FIGMA_REDIRECT_URI as string;
const FIGMA_API_BASE = "https://api.figma.com/v1";
// const ACCESS_TOKEN = process.env.FIGMA_ACCESS_TOKEN as string;

const stateStore: Record<string, string> = {}; // Temporary store for state validation

/**
 * Helper function to handle Figma API errors, especially rate limits
 */
const handleFigmaApiError = (error: any, context: string = 'Figma API') => {
  if (error.response) {
    const status = error.response.status;
    const headers = error.response.headers || {};
    const retryAfter = headers['retry-after'] || headers['Retry-After'];
    
    if (status === 429) {
      // Rate limit exceeded
      const retryAfterSeconds = retryAfter ? parseInt(retryAfter, 10) : null;
      const retryAfterHours = retryAfterSeconds ? Math.ceil(retryAfterSeconds / 3600) : null;
      const retryAfterDays = retryAfterHours ? Math.ceil(retryAfterHours / 24) : null;
      
      let retryMessage = '';
      if (retryAfterDays && retryAfterDays > 1) {
        retryMessage = `Please try again in approximately ${retryAfterDays} day(s).`;
      } else if (retryAfterHours && retryAfterHours > 1) {
        retryMessage = `Please try again in approximately ${retryAfterHours} hour(s).`;
      } else if (retryAfterSeconds) {
        retryMessage = `Please try again in approximately ${Math.ceil(retryAfterSeconds / 60)} minute(s).`;
      } else {
        retryMessage = 'Please try again later.';
      }
      
      const errorMessage = `Figma API rate limit exceeded. ${retryMessage} Your Figma plan tier may have request limits. Consider upgrading your Figma plan or reducing the frequency of requests.`;
      
      console.error(`${context} - Rate limit exceeded:`, {
        status: 429,
        retryAfter: retryAfterSeconds,
        retryAfterHours,
        retryAfterDays,
        planTier: headers['x-figma-plan-tier'] || 'unknown'
      });
      
      return {
        status: 429,
        message: errorMessage,
        retryAfter: retryAfterSeconds,
        error: 'RATE_LIMIT_EXCEEDED'
      };
    } else if (status === 403) {
      return {
        status: 403,
        message: 'Figma API access forbidden. Please check your access token permissions.',
        error: 'FORBIDDEN'
      };
    } else if (status === 404) {
      return {
        status: 404,
        message: 'Figma file or resource not found. Please verify the file key and access token.',
        error: 'NOT_FOUND'
      };
    } else {
      return {
        status: status,
        message: `Figma API error: ${error.response.data?.err || error.response.data?.message || error.message}`,
        error: 'FIGMA_API_ERROR'
      };
    }
  } else if (error.request) {
    return {
      status: 503,
      message: 'Unable to connect to Figma API. Please check your internet connection and try again.',
      error: 'NETWORK_ERROR'
    };
  } else {
    return {
      status: 500,
      message: `Error: ${error.message}`,
      error: 'UNKNOWN_ERROR'
    };
  }
};

export const getFigmapages = async (req: Request, res: Response) => {
  try {
    console.log("Get Figma pages API hit");

    const { figmaAccessToken, figmaFileKey, service } = req.body;
    const projectId = req.headers['project-id'] as string;
    const userId = (req as any).user.userId;

    if (!figmaAccessToken || !figmaFileKey) {
      res.status(400).json({ message: "Missing required parameters" }); return
    }

    const headers = { "X-Figma-Token": figmaAccessToken};

    const response = await axios.get(`${FIGMA_API_BASE}/files/${figmaFileKey}?depth=1`, { headers });
    // const raw = response.data.document;

    const pages = response.data.document.children.map((page: any) => ({
      id: page.id,
      name: page.name,
    }));

    //For History----------------------------------------------------------------------------
    const isFileKeyPresent =  await ConnectionHistoryModel.find({figmaFileKey: figmaFileKey, projectId});
    if(!isFileKeyPresent || isFileKeyPresent.length === 0){
    await ConnectionHistoryModel.create({
        userId,
        projectId,
        connectionType: 'figma',
        figmaFileKey: figmaFileKey,
        figmaAccessToken: figmaAccessToken,
        figmaName: response.data.name,
        lastUsed: new Date()
      });
    };

    res.json({
      success: true,
      figmaFileName: response.data.name,
      pages,
      // raw
    }); return;
  } catch (error: any) {
    console.error("Error fetching Figma files:", error);
    const errorInfo = handleFigmaApiError(error, 'getFigmapages');
    res.status(errorInfo.status).json({ 
      message: errorInfo.message, 
      error: errorInfo.error,
      retryAfter: errorInfo.retryAfter 
    });
  }
};

const saveFigmaIntegrationFunction = async (
  userId: string,
  service: string,
  accessToken: string,
  fileKey: string,
  name: string
) => {
  if (!userId || !service || !accessToken || !fileKey) {
    throw new Error('userId, service, accessToken, and fileKey are required');
  }

  const existingIntegration = await Integration.findOne({ userId, service, accessToken, fileKey });

  if (existingIntegration) {
    existingIntegration.lastAccessedAt = new Date();
    await existingIntegration.save();

    return {
      existing: true,
      updated: true,
      integration: existingIntegration,
    };
  }

  const newIntegration = new Integration({
    userId,
    service,
    accessToken,
    fileKey,
    name,
    lastAccessedAt: new Date(),
  });

  await newIntegration.save();

  return {
    existing: false,
    created: true,
    integration: newIntegration,
  };
};

//////////////////////////////////

const fetchFramesForPage = async (figmaFileKey: string, pageId: string, headers: object) => {
  try {
    const response = await axios.get(`${FIGMA_API_BASE}/files/${figmaFileKey}/nodes?ids=${pageId}`, { headers });

    const rootNode = response.data.nodes[pageId]?.document;
  const nodes = rootNode.children;
  if (!rootNode) return [];

  let frames: any[] = [];

  // First, collect direct frames
  for (const node of rootNode.children || []) {
    if (node.type === "FRAME") {
      frames.push({ id: node.id, name: node.name, type: node.type });
    }
  }

  // Iterate through sections and extract frames inside them
  for (const node of rootNode.children || []) {
    if (node.type === "SECTION") {
      for (const child of node.children || []) {
        if (child.type === "FRAME") {
          frames.push({ id: child.id, name: child.name, type: child.type });
        }
      }
    }
  }

  return frames;
  } catch (error: any) {
    console.error("Error fetching Figma frames for page:", error);
    const errorInfo = handleFigmaApiError(error, 'fetchFramesForPage');
    throw new Error(errorInfo.message);
  }
};

// Function to fetch images for a list of frame IDs
export const fetchFigmaImages = async (figmaFileKey: string, frameIds: string[], headers: object) => {
  if (frameIds.length === 0) return {};
  try {
    const response = await axios.get(`${FIGMA_API_BASE}/images/${figmaFileKey}?ids=${frameIds.join(",")}`, { headers });
    return response.data.images || {};
  } catch (error: any) {
    console.error("Error fetching Figma images:", error);
    const errorInfo = handleFigmaApiError(error, 'fetchFigmaImages');
    throw new Error(errorInfo.message);
  }
};

export const getFigmaFramesByPageId = async (req: Request, res: Response) => {
  try {
    console.log("Get Figma frames for pages API hit");
    const projectId = req.headers['project-id'] as string;
    const { figmaAccessToken, figmaFileKey, pageId, userId } = req.body;
    if (!figmaAccessToken || !figmaFileKey) {
      res.status(400).json({ message: "Missing required parameters" }); return
    }
    const headers = { "X-Figma-Token": figmaAccessToken };

    const frames = await fetchFramesForPage(figmaFileKey, pageId, headers);
    const frameIds = frames.map((frame: any) => frame.id);

    // Step 2: Fetch test cases matching userId, fileKey, accessToken, and frameIds
    const existingTestCases = await TestCaseModel.find({
      // createdBy: userId,
      figmaFileKey,
      projectId,
      // figmaAccessToken,
      figmaFrameId: { $in: frameIds },
    }).select("figmaFrameId");

    const existingFrameIdsSet = new Set(
      existingTestCases.map((tc) => tc.figmaFrameId)
    );

    const frameImages = await fetchFigmaImages(figmaFileKey, frameIds, headers);
    const framesWithImages = frames.map((frame: any) => ({
      ...frame,
      imageUrl: frameImages[frame.id] || null,
      isTestCaseGenerated: existingFrameIdsSet.has(frame.id),
    }));

    res.json({
      sucess: true,
      pageId,
      figmaFileKey,
      frames: framesWithImages
    });
  } catch (error: any) {
    console.error("Error fetching Figma frames for page:", error);
    const errorInfo = handleFigmaApiError(error, 'getFigmaFramesByPageId');
    res.status(errorInfo.status).json({ 
      message: errorInfo.message, 
      error: errorInfo.error,
      retryAfter: errorInfo.retryAfter 
    });
  }
};

export const fetchFigmaName = async (req: Request, res: Response) => {
  const { figmaAccessToken, figmaFileKey } = req.body;
  const headers = { "X-Figma-Token": figmaAccessToken };
  try {
    const response = await axios.get(`${FIGMA_API_BASE}/files/${figmaFileKey}`, { headers });
    res.status(200).json({ message: response.data.name });

  } catch (error: any) {
    console.error("Error fetching Figma name:", error);
    const errorInfo = handleFigmaApiError(error, 'fetchFigmaName');
    res.status(errorInfo.status).json({ 
      message: errorInfo.message, 
      error: errorInfo.error,
      retryAfter: errorInfo.retryAfter 
    });
  }
};

async function generateNextTestCaseIdBase(projectId: string): Promise<string> {
  const latestCase = await TestCaseModel.findOne({
      projectId,
      testCaseId: { $regex: /^TC\d+$/ }
    })
      .sort({ createdAt: -1 })
      .lean();

    if (!latestCase || !latestCase.testCaseId) {
      return 'TC001'; // Start from TC001 if no test case exists for this project
    }

    const match = latestCase.testCaseId.match(/^TC(\d+)$/);
    const nextNumber = match ? parseInt(match[1], 10) + 1 : 1;
    const padded = String(nextNumber).padStart(3, '0');

    return `TC${padded}`;
}

export const generateTestCasesForFigma = async (req: Request, res: Response) => {
  const startTime = Date.now();
  const { imageUrl, figmaFrameId, figmaFileKey, regenrateTestCase, context } = req.body; // Added context support
  const userId = (req as any).user.userId;
  const projectId = req.headers['project-id'] as string;

  if(!projectId){
      res.status(400).json({
      success: false,
      message: "Create or select a project before generating test cases",
    });return
  }

  if (
       !imageUrl ||
       !figmaFrameId ||
       !figmaFileKey || 
       !userId
    ) {
     res.status(400).json({
      success: false,
      message: "Missing required parameters: userId, imageUrl, figmaFrameId, figmaFileKey",
    });return
  }

  try {
       // If regenerating, delete existing test cases first
       if (regenrateTestCase) {
          await TestCaseModel.deleteMany({
          figmaFrameId,
          figmaFileKey,
          projectId: new Types.ObjectId(projectId),
        });
        }
    
    console.log('Fetching AI configuration for project');
    
    // Get AI configuration
    let aiConfig = await AIConfigModel.findOne({ projectId });
    
    // Create default config if not exists
    if (!aiConfig) {
        console.log('No AI config found, creating default');
        aiConfig = await AIConfigModel.create({
            projectId,
            userId,
            detailLevel: 'comprehensive',
            llmModel: 'gpt-4o',
            testCaseTypes: ['Functional', 'UI/UX'],
            aboutProject: '',
            autoReview: false,
            apiKeys: {
                openai: process.env.OPENAI_API_KEY
            }
        });
    }

    console.log('Using AI config:', {
        detailLevel: aiConfig.detailLevel,
        llmModel: aiConfig.llmModel,
        testCaseTypes: aiConfig.testCaseTypes,
        autoReview: aiConfig.autoReview,
        hasContext: !!context
    });
    
    // Generate test cases using LLM service with AI config
    const response = await generateTestCasesWithLLM(aiConfig, {
        imageUrl,
        context: context // Individual frame context
    });
    
    if (!response || !response.testCases || response.testCases.length === 0) {
       res.status(400).json({
        success: false,
        message: "No response from LLM service",
      });return
    }

    console.log(`LLM service returned ${response.testCases.length} test cases`);

    // Auto-review if enabled
    let finalTestCases = response.testCases;
    if (aiConfig.autoReview) {
        console.log('Auto-reviewing test cases');
        finalTestCases = await reviewTestCases(aiConfig, response.testCases);
        console.log('Review complete');
    }

    const parsedTestCases = finalTestCases;
    const saved: any[] = [];

    // Generate the first test case ID, then calculate subsequent IDs to avoid duplicates
    const firstTCId = await generateNextTestCaseIdBase(projectId);
    const baseTCNum = parseInt(firstTCId.replace('TC', ''), 10);

    for (const [index, testCase] of parsedTestCases.entries()) {
      // Get expected results array (handle both singular and plural)
      const expectedResults = Array.isArray(testCase.expectedResults) 
        ? testCase.expectedResults 
        : (Array.isArray(testCase.expectedResult) 
            ? testCase.expectedResult 
            : [testCase.expectedResult || testCase.expectedResults || '']);

      const convertedSteps = Array.isArray(testCase.steps)
        ? testCase.steps.map((step: string, idx: number) => ({
            stepNumber: idx + 1,
            stepDescription: step,
            action: step,
            expectedResult: expectedResults[idx] || expectedResults[0] || '',
            actualResult: '',
            stepStatus: 'skipped' as const,
          }))
        : [];

      // Generate sequential IDs from the base number
      const testCaseId = `TC${(baseTCNum + index).toString().padStart(3, '0')}`;

      const baseData = {
        projectId: new Types.ObjectId(projectId as string),
        testCaseId,
        title: testCase.title,
        description: testCase.description,
        preCondition: testCase.preCondition || '',
        steps: convertedSteps,
        expectedResult: expectedResults,
        actualResult: [testCase.actualResult || ''],
        passFail: testCase.passFail || '',
        status: 'ToDo' as const,
        automationStatus: 'AUTOMATED' as const, // AI-generated test cases are automated
        priority: testCase.priority || 'medium' as const,
        typeOfTestCase: testCase.typeOfTestCase || testCase.type || 'Functional',
        createdBy: new mongoose.Types.ObjectId(userId),
        owner: new mongoose.Types.ObjectId(userId),
        tags: testCase.tags || [],
        figmaFileKey,
        figmaFrameId,
        figmaUrl: imageUrl,
        sourceType: 'figma' as const,
        isAiGenerated: true
      };
      const newCaseForBase = new TestCaseModel({
        ...baseData,
        // testCaseId: baseTestCaseId,
      });
      await newCaseForBase.save();
      saved.push(newCaseForBase);
    }

    // Log generation history
    try {
      const processingTime = (Date.now() - startTime) / 1000;
      await AIGenerationHistoryModel.create({
        projectId,
        userId,
        generationType: 'figma',
        testCasesGenerated: saved.length,
        aiConfig: {
          llmModel: aiConfig.llmModel,
          detailLevel: aiConfig.detailLevel,
          testCaseTypes: aiConfig.testCaseTypes,
          autoReview: aiConfig.autoReview,
          checkerModel: aiConfig.checkerModel
        },
        context,
        imageUrl,
        figmaFrameId,
        testCaseIds: saved.map(tc => tc._id),
        processingTime
      });
      console.log('Figma generation history logged');
    } catch (historyError: any) {
      console.error('Failed to log Figma generation history:', historyError.message);
    }

     res.json({
      success: true,
      message: "test case saved successfully",
      testCases: saved.map(testCase => {
        const {
          _id,
          testCaseId,
          projectId,
          title,
          preCondition,
          expectedResult,
          actualResult,
          passFail,
          createdBy,
          figmaUrl,
          figmaFrameId,
          figmaFileKey,
          isAiGenerated,
          createdAt,
          updatedAt,
          __v
        } = testCase.toObject();

        return {
          _id,
          testCaseId,
          title,
          isAiGenerated,
          preCondition,
          // steps: testCase.steps.map((step: any) => step.stepDescription),
          steps: testCase?.steps,
          expectedResult,
          actualResult,
          passFail,
          createdBy,
          figmaUrl,
          figmaFrameId,
          figmaFileKey,
          createdAt,
          updatedAt,
          __v
        };
      })
    });
  } catch (error: any) {
    console.error("Error fetching test cases from GPT", error);
     res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });return
  }
};

export const generateTestCasesFromFlow = async (req: Request, res: Response) => {
  const startTime = Date.now();
  const { flowDescription, frames } = req.body;
  const userId = (req as any).user.userId;
  const projectId = req.headers['project-id'] as string;

  if (!projectId) {
    return res.status(400).json({
      success: false,
      message: "Create or select a project before generating test cases",
    });
  }

  if (!userId || !frames || !Array.isArray(frames) || frames.length === 0) {
    return res.status(400).json({
      success: false,
      message: "Missing required parameters: userId and frames array",
    });
  }

  try {
    console.log(`Generating test cases for Figma flow with ${frames.length} frames`);
    
    // Get AI configuration
    let aiConfig = await AIConfigModel.findOne({ projectId });
    
    // Create default config if not exists
    if (!aiConfig) {
      aiConfig = await AIConfigModel.create({
        projectId,
        userId,
        detailLevel: 'comprehensive',
        llmModel: 'gpt-4o',
        testCaseTypes: ['Functional', 'UI/UX'],
        aboutProject: '',
        autoReview: false,
        apiKeys: {
          openai: process.env.OPENAI_API_KEY
        }
      });
    }

    console.log('Using AI config:', {
      detailLevel: aiConfig.detailLevel,
      llmModel: aiConfig.llmModel,
      testCaseTypes: aiConfig.testCaseTypes,
      autoReview: aiConfig.autoReview
    });
    
    // Build context with flow description and all frames
    const flowContext = `User Flow Description: ${flowDescription || 'Not provided'}\n\nThis is a sequential user flow with ${frames.length} Figma frames. Generate comprehensive test cases that cover the entire user journey across these screens.`;
    
    // Prepare frames data for LLM
    const framesData = frames.map((frame: any, index: number) => ({
      url: frame.imageUrl,
      context: frame.context || `Frame ${index + 1} of ${frames.length}: ${frame.name}`,
      order: frame.order || index + 1,
      name: frame.name
    }));
    
    // Call LLM service with flow data
    const response = await generateTestCasesWithLLM(aiConfig, {
      imageUrl: framesData[0]?.url, // Using the first frame's URL since the type expects a single image URL
      context: flowContext
    });

    if (!response || !response.testCases || response.testCases.length === 0) {
      return res.status(500).json({
        success: false,
        message: "No response from LLM service",
      });
    }

    console.log(`LLM service returned ${response.testCases.length} test cases`);

    // Auto-review if enabled
    let finalTestCases = response.testCases;
    if (aiConfig.autoReview) {
      console.log('Auto-reviewing test cases');
      finalTestCases = await reviewTestCases(aiConfig, response.testCases);
    }

    const parsedTestCases = finalTestCases;
    const saved: any[] = [];

    // Use first frame's file key and frame ID as primary reference
    const primaryFrame = frames[0];

    // Generate the first test case ID, then calculate subsequent IDs to avoid duplicates
    const firstTestCaseId = await generateNextTestCaseIdBase(projectId);
    const baseNumber = parseInt(firstTestCaseId.replace('TC', ''), 10);

    for (let i = 0; i < parsedTestCases.length; i++) {
      const testCase = parsedTestCases[i];
      const expectedResults = Array.isArray(testCase.expectedResults) 
        ? testCase.expectedResults 
        : (Array.isArray(testCase.expectedResult) 
            ? testCase.expectedResult 
            : [testCase.expectedResult || testCase.expectedResults || '']);

      const convertedSteps = Array.isArray(testCase.steps)
        ? testCase.steps.map((step: string, idx: number) => ({
            stepNumber: idx + 1,
            stepDescription: step,
            action: step,
            expectedResult: expectedResults[idx] || expectedResults[0] || '',
            actualResult: '',
            stepStatus: 'skipped' as const,
          }))
        : [];

      // Generate sequential IDs from the base number
      const testCaseId = `TC${(baseNumber + i).toString().padStart(3, '0')}`;

      const baseData = {
        projectId: new Types.ObjectId(projectId as string),
        testCaseId,
        title: testCase.title,
        description: testCase.description,
        preCondition: testCase.preCondition || '',
        steps: convertedSteps,
        expectedResult: expectedResults,
        actualResult: [testCase.actualResult || ''],
        passFail: testCase.passFail || '',
        status: 'ToDo' as const,
        automationStatus: 'AUTOMATED' as const, // AI-generated test cases are automated
        priority: testCase.priority || 'medium' as const,
        typeOfTestCase: testCase.typeOfTestCase || testCase.type || 'Functional',
        createdBy: new mongoose.Types.ObjectId(userId),
        owner: new mongoose.Types.ObjectId(userId),
        tags: testCase.tags || [],
        figmaFileKey: primaryFrame.figmaFileKey,
        figmaFrameId: primaryFrame.figmaFrameId,
        figmaUrl: primaryFrame.imageUrl,
        sourceType: 'figma' as const,
        isAiGenerated: true
      };

      const newCaseForBase = new TestCaseModel(baseData);
      await newCaseForBase.save();
      saved.push(newCaseForBase);
    }

    // Log generation history
    try {
      const processingTime = (Date.now() - startTime) / 1000;
      await AIGenerationHistoryModel.create({
        projectId,
        userId,
        generationType: 'figma',
        testCasesGenerated: saved.length,
        aiConfig: {
          llmModel: aiConfig.llmModel,
          detailLevel: aiConfig.detailLevel,
          testCaseTypes: aiConfig.testCaseTypes,
          autoReview: aiConfig.autoReview,
          checkerModel: aiConfig.checkerModel
        },
        context: flowContext,
        imageUrl: primaryFrame.imageUrl,
        figmaFrameId: primaryFrame.figmaFrameId,
        testCaseIds: saved.map(tc => tc._id),
        processingTime
      });
      console.log('Figma flow generation history logged');
    } catch (historyError: any) {
      console.error('Failed to log Figma flow generation history:', historyError.message);
    }

    return res.json({
      success: true,
      message: "Flow test cases generated successfully",
      testCases: saved.map(testCase => ({
        _id: testCase._id,
        testCaseId: testCase.testCaseId,
        projectId: testCase.projectId,
        title: testCase.title,
        preCondition: testCase.preCondition,
        steps: testCase.steps,
        expectedResult: testCase.expectedResult,
        actualResult: testCase.actualResult,
        passFail: testCase.passFail,
        createdBy: testCase.createdBy,
        figmaUrl: testCase.figmaUrl,
        figmaFrameId: testCase.figmaFrameId,
        figmaFileKey: testCase.figmaFileKey,
        createdAt: testCase.createdAt,
        updatedAt: testCase.updatedAt,
      }))
    });
  } catch (error: any) {
    console.error("Error generating flow test cases from Figma", error);
    return res.status(500).json({
      success: false,
      message: "Server Error",
      error: error.message,
    });
  }
};


// export const geterateTestCasesForFigma = async (req: Request, res: Response) => {
//   const { imageUrl, figmaFrameId, userId, figmaFileKey } = req.body;
//   if (!imageUrl || !figmaFrameId || !figmaFileKey) {
//     res.status(400).json({ message: "Missing required parameters: userId and imageUrl" }); return
//   }
//   try {
//        const presentData = await FigmaTestCase.find({
//                 $and: [
//                     { createdBy: userId },
//                     { figmaFrameId },
//                     { figmaFileKey },
//                 ]
//             });

//             if (presentData.length !== 0) {

//               res.status(200).json({
//                   success: true,
//                   data: {
//                       TestCasesData: presentData
//                   }
//               }); return;
  
//           }

//     const response = await generateTestCasesFromOpenAI(imageUrl);
//     if (!response) {
//       res.status(400).json({ message: "no response from gpt" }); return;
//     }

//     const cleaned = response
//       .replace(/```json\s*/g, '')  // remove ```json
//       .replace(/```/g, '')         // remove remaining ```
//       .trim();

//       let parsed;
//       try {
//       parsed = JSON.parse(cleaned);
//       } catch (err: any) {
//         console.error("Failed to parse JSON:", err.message);
//         throw err;
//       }

//     const parsedTestCases = Array.isArray(parsed) ? parsed : [parsed];
//     const saved = [];

//     for (const testCase of parsedTestCases) {
//       const newCase = new FigmaTestCase({
//         ...testCase,
//         createdBy: userId,
//         figmaFileKey,
//         figmaFrameId,
//         testCaseId: await generateNextTestCaseId(),
//         figmaUrl: imageUrl,
//       });
//       const newCaseforBase = new TestCaseModel({
//         ...testCase,
//         createdBy: userId,
//         figmaFileKey,
//         figmaFrameId,
//         testCaseId: await generateNextTestCaseIdBase(),
//         figmaUrl: imageUrl,
//         sourceType: 'figma',
//       });
      
//       const savedDbCases =  await newCase.save();
//       const savedDbCasesBase =  await newCaseforBase.save();
//       saved.push(savedDbCases);
//       saved.push(savedDbCasesBase);
//     }
//     res.json({
//       success: true,
//       testCases: saved
//     });
//   } catch (error: any) {
//     console.error("Error fetching test cases from gpt", error);
//     res.status(500).json({ message: "Server Error", error: error.message });
//   }
// };

export const createFigmaTestCase = async (req: Request, res: Response) => {
  try {
    // const testCaseId = await generateNextTestCaseId();
    // const figmaTestCase = new FigmaTestCase({ ...req.body, testCaseId });
    // const figmaTestCase = new FigmaTestCase(req.body);
    // const savedData = await saveFigmaTestCases(figmaTestCase);
    let savedData = "not in use"
    res.status(201).json(savedData);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const getFigmaTestCaseByUserId = async (req: Request, res: Response) => {
  try {
    const userId = req.params.userId;
    console.log('userid', userId);
    // const savedTestCase = await figmaTestCase.save();
    const savedData = await getFigmaTestCasesByUserId(userId);
    res.status(201).json(savedData);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const updateFigmaTestCaseById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    // const savedTestCase = await figmaTestCase.save();
    const savedData = await updateFigmaTestCasesById(id, updateData);
    res.status(201).json(savedData);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

export const deleteFigmaTestCaseById = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const savedData = await deleteFigmaTestCasesById(id);
    res.status(201).json(savedData);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
};

const fetchFigmaNameFunction = async (figmaAccessToken: string, figmaFileKey: string): Promise<string | null> => {
  try {
    const headers = { 'X-Figma-Token': figmaAccessToken };
    const response = await axios.get(`${FIGMA_API_BASE}/files/${figmaFileKey}`, { headers });
    return response.data.name;
  } catch (error: any) {
    console.error('Error fetching Figma file name:', error);
    const errorInfo = handleFigmaApiError(error, 'fetchFigmaNameFunction');
    // Return null for this helper function, but log the error details
    console.error('Figma API error details:', errorInfo);
    return null; // Or throw an error depending on how you want to handle it
  }
};

export const saveUserFigmaCreds = async (req: Request, res: Response) => {
  try {
    const { userId, service, accessToken, fileKey, metadata } = req.body;

    if (!userId || !service || !accessToken || !fileKey) {
      res.status(400).json({
        error: 'userId, service, accessToken, and fileKey are required'
      }); return
    }

    // Check if this exact integration already exists
    const existing = await Integration.findOne({ userId, service, accessToken, fileKey });

    if (existing) {
      res.status(200).json({ message: 'Integration with this fileKey already exists. No changes made.' }); return
    }
    const figmaName = await fetchFigmaNameFunction(accessToken, fileKey);

    // Save new integration
    const newIntegration = new Integration({
      userId,
      service,
      accessToken,
      fileKey,
      name: figmaName,
      metadata: metadata || {},
      lastAccessedAt: new Date()
    });

    await newIntegration.save();
    res.status(201).json(newIntegration); return
  } catch (error: any) {
    res.status(500).json({ error: error.message }); return;
  }
}

export const updateLastAccessedAt = async (req: Request, res: Response) => {
  try {
    const { userId, service, accessToken, fileKey } = req.body;

    if (!userId || !service || !accessToken || !fileKey) {
      res.status(400).json({ error: 'userId, service, accessToken, and fileKey are required' }); return;
    }

    const updatedIntegration = await Integration.findOneAndUpdate(
      { userId, service, accessToken, fileKey },
      { $set: { lastAccessedAt: new Date() } },
      { new: true }
    );

    if (!updatedIntegration) {
      res.status(404).json({ error: 'Integration not found' }); return;
    }

    res.status(200).json(updatedIntegration); return;
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message }); return;
  }
};
export const getFigmaIntegrations = async (req: Request, res: Response) => {
  try {
    const { userId } = req.query;

    if (!userId) {
      res.status(400).json({ error: 'userId is required as query param' }); return
    }

    const integrations = await Integration.find({
      userId,
      service: 'figma',
    }).sort({ lastAccessedAt: -1 }); // Descending order

    res.status(200).json(integrations); return
  } catch (error: any) {
    console.error(error);
    res.status(500).json({ error: error.message }); return
  }
};

export const getTestCasesByFigmaDetails = async (req: Request, res: Response) => {
  try {
    const { figmaFrameId, figmaFileKey } = req.query;

    if (!figmaFrameId || !figmaFileKey) {
      res.status(400).json({
        success: false,
        message: 'Both figmaFrameId and figmaFileKey are required.',
      }); return;
    }

    const testCases = await TestCaseModel.find({
      figmaFrameId: figmaFrameId.toString(),
      figmaFileKey: figmaFileKey.toString(),
    });

    res.status(200).json({
      success: true,
      count: testCases.length,
      data: testCases,
    }); return;
  } catch (error) {
    console.error('Error fetching test cases:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error.',
    }); return;
  }
};

// async function generateNextTestCaseId(createdBy: string): Promise<string> {
//   const latestCase = await FigmaTestCase
//     .findOne({
//       testCaseId: { $regex: /^TB\d+$/ },
//       createdBy: createdBy
//     })
//     .sort({ testCaseId: -1 })
//     .lean();

//   if (!latestCase || !latestCase.testCaseId) {
//     return 'TB001'; // Start from TB001 if no document found for this user
//   }

//   const match = latestCase.testCaseId.match(/^TB(\d+)$/);
//   const nextNumber = match ? parseInt(match[1], 10) + 1 : 1;
//   const padded = String(nextNumber).padStart(3, '0');

//   return `TB${padded}`;
// }

//  export const geterateTestCasesForFigma = async (req: Request, res: Response) => {
  //   const { imageUrl, figmaFrameId, userId, figmaFileKey } = req.body;
  //   if (!imageUrl || !userId ||!figmaFrameId ||!figmaFileKey) {
  //     res.status(400).json({ message: "Missing required parameters: userId and imageUrl" }); return
  //   }
  //   try {
  //     const response = await generateTestCasesFromOpenAI(imageUrl);
  //     if (!response) {
  //       res.status(400).json({ message: "no response from gpt" }); return;
  //     }
  
  //     const cleaned = response
  //     .replace(/```json\s*/g, '')  // remove ```json
  //     .replace(/```/g, '')         // remove remaining ```
  //     .trim();
  
  //   // Step 2: Parse the cleaned string
  //   // return JSON.parse(cleaned);
  
  //     const parsedOnce = JSON.parse(cleaned);
  
  //     // type TestCase = {
  //     //   title: string;
  //     //   preConditions: string;
  //     //   steps: string[];
  //     //   expectedResults: string;
  //     //   actualResults: string;
  //     //   passFailStatus: string;
  //     // };
  
  //     // // Parse the response into test case blocks
  //     // const testCaseBlocks = response.split(/---+/)
  //     //   .map((block: string) => block.trim())
  //     //   .filter(Boolean);
  
  //     // // Process all test case blocks
  //     // const testCases: TestCase[] = testCaseBlocks.map((block: string) => {
  //     //   const titleMatch = block.match(/\*\*Title:\*\*\s*(.*)/);
  //     //   const preConditionsMatch = block.match(/\*\*Pre-conditions:\*\*\s*(.*)/);
  //     //   const stepsMatch = block.match(/\*\*Steps to Execute:\*\*\n([\s\S]*?)(?=\n\*\*|$)/);
  //     //   const expectedResultsMatch = block.match(/\*\*Expected Results:\*\*\s*(.*)/);
  //     //   const actualResultsMatch = block.match(/\*\*Actual Results:\*\*\s*(.*)/);
  //     //   const passFailStatusMatch = block.match(/\*\*Pass\/Fail Status:\*\*\s*(.*)/);
  
  //     //   const steps = stepsMatch
  //     //     ? stepsMatch[1]
  //     //       .split('\n')
  //     //       .map(line => line.replace(/^\d+\.\s*/, '').trim()) // Remove leading number if any
  //     //       .filter(line => line.length > 0)
  //     //     : [];
  
  //     //   return {
  //     //     title: titleMatch?.[1]?.trim() || '',
  //     //     preConditions: preConditionsMatch?.[1]?.trim() || '',
  //     //     steps,
  //     //     expectedResults: expectedResultsMatch?.[1]?.trim() || '',
  //     //     actualResults: actualResultsMatch?.[1]?.trim() || '',
  //     //     passFailStatus: passFailStatusMatch?.[1]?.trim() || '',
  //     //   };
  //     // });
  //     const testCaseId = await generateNextTestCaseId();
  //     // Save each test case individually
  //     const savedTestCases = await Promise.all(
  //       testCases.map(async (testCase, index) => {
  //         return await saveFigmaTestCase({
  //           testCaseId, // Pass userId if needed
  //           imageUrl,
  //           figmaFrameId,
  //           title: testCase.title,
  //           preConditions: testCase.preConditions,
  //           steps: testCase.steps,
  //           expectedResults: testCase.expectedResults,
  //           actualResults: testCase.actualResults,
  //           passFailStatus: testCase.passFailStatus,
  //           userId,
  //           figmaFileKey
  //         });
  //       })
  //     );
  
  //     // // if (savedFigmaData.status === 201) {
  //     // //   console.log('Success:', savedFigmaData.data);
  //     // // } else {
  //     // //   console.error('Error:', savedFigmaData.error);
  //     // // }
  
  //     // // res.json({
  //     // //   responseGPT: response,
  //     // //   source: imageUrl,
  //     // //   frameId,
  //     // //   // testCaseId,
  //     // //   title,
  //     // //   preConditions,
  //     // //   steps,
  //     // //   expectedResults,
  //     // //   actualResults,
  //     // //   passFailStatus
  //     // // });
  //     res.json({
  //       // result: savedTestCases,
  //       rawResponse: response,
  //       parsedOnce
  //     });
  //   } catch (error: any) {
  //     console.error("Error fetching test cases from gpt", error);
  //     res.status(500).json({ message: "Server Error", error: error.message });
  //   }
  // };
  
  // const lines = response.split("\n");
  
  // // Extract values using regex or simple string matching
  // // const testCaseId = lines[0].replace("Test Case ID: ", "").trim();
  // const title = lines[1].replace("Title: ", "").trim();
  // const preConditions = lines[2].replace("Pre-conditions: ", "").trim();
  
  // // Extract steps dynamically
  // const stepsIndex = lines.findIndex((line: any) => line.startsWith("Steps to Execute:"));
  // const expectedResultsIndex = lines.findIndex((line: any) => line.startsWith("Expected Results:"));
  // const actualResultsIndex = lines.findIndex((line: any) => line.startsWith("Actual Results:"));
  // const passFailIndex = lines.findIndex((line: any) => line.startsWith("Pass/Fail Status:"));
  
  // const steps = lines.slice(stepsIndex + 1, expectedResultsIndex).map((step: any) => step.trim()).filter((step: any) => step !== "");
  // const expectedResults = lines[expectedResultsIndex].replace("Expected Results: ", "").trim();
  // const actualResults = lines[actualResultsIndex].replace("Actual Results: ", "").trim();
  // const passFailStatus = lines[passFailIndex].replace("Pass/Fail Status: ", "").trim();
  
  // const saveFigmaTestCase = async (
  //   testCaseData: {
  //     testCaseId: any,
  //     imageUrl: any,
  //     figmaFrameId: any,
  //     title: any,
  //     preConditions: any,
  //     steps: any,
  //     expectedResults: any,
  //     actualResults: any,
  //     passFailStatus: any,
  //     userId: any,
  //     figmaFileKey: any
  //   }
  // ) => {
  //   try {
  //     const figmaTestCase = new FigmaTestCase({
  //       testCaseId: testCaseData.testCaseId,
  //       figmaUrl: testCaseData.imageUrl,
  //       figmaFrameId: testCaseData.figmaFrameId,
  //       title: testCaseData.title,
  //       preCondition: testCaseData.preConditions,
  //       steps: testCaseData.steps,
  //       expectedResults: testCaseData.expectedResults,
  //       actualResults: testCaseData.actualResults,
  //       passFailStatus: testCaseData.passFailStatus,
  //       createdBy: testCaseData.userId,
  //       figmaFileKey: testCaseData.figmaFileKey
  //     });
  
  //     const savedData = await figmaTestCase.save();
  //     return { status: 201, data: savedData };
  //   } catch (error: any) {
  //     return { status: 500, error: error.message };
  //   }
  // };

// export const figmaAuthCall = async (req: Request, res: Response) => {
//   try {
//     console.log('Figma auth call succesfull')
//     // const storedState = await redis.get(`figma_oauth_state:${state}`);
//     const state = Math.random().toString(36).substring(7); // Generate random state
//     stateStore[state] = "pending"; // Store state before redirecting
//     const authUrl = `https://www.figma.com/oauth?client_id=${FIGMA_CLIENT_ID}&redirect_uri=${encodeURIComponent(FIGMA_REDIRECT_URI)}&scope=file_read&response_type=code&state=${state}`;

//     res.cookie("oauth_state", state, { httpOnly: true, secure: true, sameSite: "strict" });
//     res.redirect(authUrl);
//   } catch (error: any) {
//     console.error('Error fetching figma auth call: ', error);
//     res.status(500).json({ message: "Server Error", error: error.message });
//   }
// };

// export const figmaAuthCallBack = async (req: Request, res: Response) => {
//   console.log('Figma Callback Hit!'); // ✅ Check if this logs
//   // console.log('Query Params:', req.query); // ✅ Logs the received query parameters
//   const { code, state } = req.query;
//   // const savedState = req.cookies.oauth_state;

//   if (!code || !state) {
//     res.status(400).json({ error: "Authorization code or state is missing" }); return
//   }

//   if (!stateStore[state as string]) {
//     res.status(403).json({ error: "Invalid state value" }); return
//   }

//   delete stateStore[state as string];

//   try {
//     const tokenResponse = await axios.post(
//       "https://api.figma.com/v1/oauth/token",
//       qs.stringify({
//         client_id: FIGMA_CLIENT_ID,
//         client_secret: FIGMA_CLIENT_SECRET,
//         redirect_uri: FIGMA_REDIRECT_URI,
//         code,
//         grant_type: "authorization_code",
//       }),
//       { headers: { "Content-Type": "application/x-www-form-urlencoded" } }
//     );

//     const { access_token } = tokenResponse.data;

//     res.json({ message: "Figma Authentication Successful", access_token });
//   } catch (error: any) {
//     console.error('GitHub OAuth Error:', error.response?.data || error.message);
//     res.status(500).json({ error: 'Internal Server Error' });
//   }
// };


// const fetchFigmaPages = async (figmaFileKey: string, headers: object) => {
//   const response = await axios.get(`${FIGMA_API_BASE}/files/${figmaFileKey}`, { headers });
//   return response.data.document.children.map((page: any) => ({
//     id: page.id,
//     name: page.name,
//   }));
// };


// export const getFigmaFramesByPageId = async (req: Request, res: Response) => {
//   try {
//     console.log("Get Figma frames for pages API hit");

//     const { figmaAccessToken, figmaFileKey, pageId } = req.body;
//     if (!figmaAccessToken || !figmaFileKey) {
//       res.status(400).json({ message: "Missing required parameters" }); return
//     }
//     const headers = { "X-Figma-Token": figmaAccessToken };

//     const frames = await fetchFramesForPage(figmaFileKey, pageId, headers);
//     const frameIds = frames.map((frame: any) => frame.id);

//     const frameImages = await fetchFigmaImages(figmaFileKey, frameIds, headers);
//     const framesWithImages = frames.map((frame: any) => ({
//       ...frame,
//       imageUrl: frameImages[frame.id] || null,
//     }));

//     res.json({
//       sucess: true,
//       pageId,
//       frames: framesWithImages
//     });
//   } catch (error: any) {
//     console.error("Error fetching Figma frames for page:", error);
//     res.status(500).json({ message: "Server Error", error: error.message });
//   }
// };

// Main function to get Figma files
// export const getFigmaFiles = async (req: Request, res: Response) => {
//   try {
//     console.log("Get Figma files API hit");

//     // Extract required parameters
//     const { figmaAccessToken, figmaFileKey } = req.body;
//     if (!figmaAccessToken || !figmaFileKey) {
//       res.status(400).json({ message: "Missing required parameters" }); return
//     }

//     const headers = { "X-Figma-Token": figmaAccessToken };

//     // Fetch Figma pages
//     const pages = await fetchFigmaPages(figmaFileKey, headers);
//     // console.log("FIGMA PAGES:", pages);

//     const result: Record<string, any[]> = {};
//     let allFrameIds: string[] = [];

//     // Fetch frames for each page
//     for (const page of pages) {
//       const frames = await fetchFramesForPage(figmaFileKey, page.id, headers);
//       result[page.name] = frames;
//       allFrameIds.push(...frames.map((frame: any) => frame.id));
//     }

//     // Fetch image URLs
//     const images = await fetchFigmaImages(figmaFileKey, allFrameIds, headers);

//     // Attach image URLs to frames
//     for (const page in result) {
//       result[page] = result[page].map((frame) => ({
//         ...frame,
//         imageUrl: images[frame.id] || null,
//       }));
//     }

//     res.json({ pages: result });
//   } catch (error: any) {
//     console.error("Error fetching Figma files:", error);
//     res.status(500).json({ message: "Server Error", error: error.message });
//   }
// };

// export const createFigmaTestsHistoryByUserId = async (req: Request, res: Response) => {
//   try {
//     const { userId } = req.params;
//     const {
//       fileKey,
//       figmaAccessToken,
//       nodeId,
//       type,
//       name,
//       imageUrl,
//       accessedAt,
//     } = req.body;
//     if (!userId) {
//       res.status(404).json({ message: 'User not found' }); return;
//     }
//     const user = await User.findById(userId);
//     if (!user) {
//       res.status(404).json({ message: 'User not found' }); return;
//     }
//     const nodeIdHistory = await FigmaAccessHistory.find({ nodeId, userId, fileKey })
//     if (!Array.isArray(nodeIdHistory) || nodeIdHistory.length === 0) {
//       const historyData = {
//         userId,
//         fileKey,
//         figmaAccessToken,
//         nodeId,
//         type,
//         name,
//         imageUrl,
//         accessedAt,
//       }
//       const savedData = await createFigmaTestHistoryByUserId(historyData);
//       res.status(201).json(savedData); return;


//     } else {

//       const upadtedData = await FigmaAccessHistory.findByIdAndUpdate(nodeIdHistory[0]._id,
//         { accessedAt: new Date() },
//         { new: true } // optional: returns the updated document
//       )
//       res.status(201).json(upadtedData); return;
//     }
//   } catch (error: any) {
//     res.status(500).json({ error: error.message });
//   }
// };

// export const getUserFigmaHistory = async (req: Request, res: Response) => {
//   try {
//     const { userId } = req.params;
//     const historyData = await FigmaAccessHistory
//       .find({ userId })
//       .sort({ accessedAt: -1 })
//       .limit(5);
//     res.status(201).json(historyData);
//   } catch (error: any) {
//     res.status(500).json({ error: error.message });
//   }
// };



// export const saveUserFigmaCreds = async (req: Request, res: Response) => {
//   try {
//     const { userId, service, accessToken, metadata, fileKey, fileName } = req.body;

//     if (!userId || !service || !accessToken || !fileKey) {
//        res.status(400).json({ error: 'userId, service, accessToken, and fileKey are required' }); return
//     }

//     // Find existing integration with same user + service + accessToken
//     const existingIntegration = await Integration.findOne({ userId: userId, service, accessToken });

//     if (existingIntegration) {
//       const fileExists = existingIntegration.resources.some((res) => res.key === fileKey);

//       if (fileExists) {
//         // File key already exists — do nothing
//         res.status(200).json({ message: 'Integration and file key already exist. No changes made.' }); return
//       }

//       // Add new file key to existing integration
//       existingIntegration.resources.push({
//         key: fileKey,
//         name: fileName || 'Untitled',
//       });

//       await existingIntegration.save();
//        res.status(200).json(existingIntegration); return;
//     }

//     // No existing integration found — create new one
//     const newIntegration = new Integration({
//       userId,
//       service,
//       accessToken,
//       metadata: metadata || {},
//       resources: [
//         {
//           key: fileKey,
//           name: fileName || 'Untitled',
//         },
//       ],
//     });

//     await newIntegration.save();
//     res.status(201).json(newIntegration); return
//   } catch (error: any) {
//     res.status(500).json({ error: error.message }); return;
//   }
// }