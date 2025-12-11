import { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import ScreenshotTestCase, { IScreenshotTestCase } from '../../models/screenshotTestCases.model';
import { TestCaseModel } from '../../models/testCases.model';
import { AIConfigModel } from '../../models/aiConfig.model';
import { AIGenerationHistoryModel } from '../../models/aiGenerationHistory.model';
import { generateTestCasesWithLLM, reviewTestCases } from '../../utils/llmService';
import { getMaxTestCaseNumber } from '../../services/testCases.service';
import mongoose, { Types } from 'mongoose';

export const generateTestCasesForScreenshot = async (req: Request, res: Response) => {
    const requestId = uuidv4();
    const startTime = Date.now();
    
    // Set CORS headers early to prevent timeout issues
    const origin = req.headers.origin;
    if (origin) {
        res.setHeader('Access-Control-Allow-Origin', origin);
        res.setHeader('Access-Control-Allow-Credentials', 'true');
    }
    
    console.log(`[${requestId}] Received request to generate test cases`, {
        headers: { ...req.headers, authorization: req.headers.authorization ? '***' : 'missing' },
        body: { ...req.body, screenshotUrl: req.body.screenshotUrl ? 'URL present' : 'URL missing' },
        query: req.query
    });

    try {
        const { screenshotUrl, userId, context } = req.body; // Added context support
        const projectId = req.headers['project-id'] as string;
        const projectObjectId = new Types.ObjectId(projectId);

        // Validate required fields
        if (!projectId) {
            const errorMsg = 'Create or select a project before generating test cases';
            console.error(`[${requestId}] ${errorMsg}`);
            return res.status(400).json({
                success: false,
                message: errorMsg,
                requestId
            });
        }

        if (!screenshotUrl || !userId) {
            const errorMsg = 'screenshotUrl and userId are required in the request body';
            console.error(`[${requestId}] ${errorMsg}`, {
                hasScreenshotUrl: !!screenshotUrl,
                hasUserId: !!userId
            });
            return res.status(400).json({
                success: false,
                message: errorMsg,
                requestId
            });
        }

        console.log(`[${requestId}] Fetching AI configuration for project`);

        // Get AI configuration
        let aiConfig = await AIConfigModel.findOne({ projectId: projectObjectId });

        // Create default config if not exists
        if (!aiConfig) {
            console.log(`[${requestId}] No AI config found, creating default`);
            aiConfig = await AIConfigModel.create({
                projectId: projectObjectId,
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

        console.log(`[${requestId}] Using AI config:`, {
            detailLevel: aiConfig.detailLevel,
            llmModel: aiConfig.llmModel,
            testCaseTypes: aiConfig.testCaseTypes,
            autoReview: aiConfig.autoReview,
            hasContext: !!context
        });
        console.log(`[${requestId}] Calling LLM with screenshot URL (truncated):`,
            screenshotUrl.substring(0, 50) + '...');

        // Call LLM service with AI config
        const response = await generateTestCasesWithLLM(aiConfig, {
            imageUrl: screenshotUrl,
            context: context // Individual screenshot context
        }).catch(error => {
            console.error(`[${requestId}] Error from LLM service:`, error.message);
            throw new Error(`LLM service error: ${error.message}`);
        });

        if (!response || !response.testCases || response.testCases.length === 0) {
            const errorMsg = 'Received empty response from LLM service';
            console.error(`[${requestId}] ${errorMsg}`);
            return res.status(500).json({
                success: false,
                message: errorMsg,
                requestId
            });
        }

        console.log(`[${requestId}] LLM service returned ${response.testCases.length} test cases`);

        // Auto-review if enabled
        let finalTestCases = response.testCases;
        if (aiConfig.autoReview) {
            console.log(`[${requestId}] Auto-reviewing test cases`);
            finalTestCases = await reviewTestCases(aiConfig, response.testCases);
            console.log(`[${requestId}] Review complete`);
        }

        let parsedTestCases = finalTestCases;
        console.log(`[${requestId}] Processing ${parsedTestCases.length} test cases`);

        // Process and save test cases
        const savedTestCases = [];

        // Get the max test case number to ensure proper sequencing
        const maxNumber = await getMaxTestCaseNumber(projectId);

        try {
            for (let i = 0; i < parsedTestCases.length; i++) {
                const testCase = parsedTestCases[i];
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

                // Generate sequential IDs from the max number
                const testCaseId = `TC${(maxNumber + i + 1).toString().padStart(3, '0')}`;

                const newTestCase = new TestCaseModel({
                    testCaseId,
                    projectId: projectObjectId,
                    title: testCase.title || `Test Case ${Date.now()}`,
                    preCondition: testCase.preCondition || '',
                    steps: convertedSteps,
                    expectedResult: expectedResults,
                    actualResult: Array.isArray(testCase.actualResult)
                        ? testCase.actualResult
                        : [testCase.actualResult || ''],
                    passFail: testCase.passFail || '',
                    description: testCase.description || '',
                    status: 'ToDo',
                    automationStatus: 'AUTOMATED', // AI-generated test cases are automated
                    priority: testCase.priority || 'medium',
                    typeOfTestCase: testCase.typeOfTestCase || testCase.type || 'Functional',
                    createdBy: userId,
                    updatedBy: userId,
                    owner: userId,
                    tags: testCase.tags || [],
                    sourceType: 'screenshot',
                    isAiGenerated: true,
                    screenshotUrl,
                });

                const savedDbCase = await newTestCase.save();
                savedTestCases.push({
                    _id: savedDbCase._id,
                    testCaseId: savedDbCase.testCaseId,
                    title: savedDbCase.title,
                    steps: savedDbCase.steps.map((s: any) => s.stepDescription),
                    expectedResult: savedDbCase.expectedResult,
                    actualResult: savedDbCase.actualResult,
                    createdBy: savedDbCase.createdBy,
                    screenshotUrl: savedDbCase.screenshotUrl,
                    createdAt: savedDbCase.createdAt,
                });
            }

            console.log(`[${requestId}] Successfully saved ${savedTestCases.length} test cases`);

            // Log generation history
            try {
                const processingTime = (Date.now() - startTime) / 1000; // in seconds
                await AIGenerationHistoryModel.create({
                    projectId: projectObjectId,
                    userId,
                    generationType: 'screenshot',
                    testCasesGenerated: savedTestCases.length,
                    aiConfig: {
                        llmModel: aiConfig.llmModel,
                        detailLevel: aiConfig.detailLevel,
                        testCaseTypes: aiConfig.testCaseTypes,
                        autoReview: aiConfig.autoReview,
                        checkerModel: aiConfig.checkerModel
                    },
                    context,
                    imageUrl: screenshotUrl,
                    testCaseIds: savedTestCases.map(tc => tc._id),
                    processingTime
                });
                console.log(`[${requestId}] Generation history logged`);
            } catch (historyError: any) {
                console.error(`[${requestId}] Failed to log generation history:`, historyError.message);
                // Don't fail the request if history logging fails
            }

            return res.status(200).json({
                success: true,
                message: 'Test cases generated successfully',
                testCases: savedTestCases,
                requestId
            });

        } catch (dbError: any) {
            console.error(`[${requestId}] Database error:`, dbError.message);
            return res.status(500).json({
                success: false,
                message: 'Error saving test cases to database',
                error: dbError.message,
                requestId
            });
        }

    } catch (error: any) {
        console.error(`[${requestId || 'unknown'}] Unhandled error:`, {
            message: error.message,
            stack: error.stack,
            ...(error.response?.data && { responseData: error.response.data })
        });
        
        // Extract meaningful error message
        let errorMessage = 'Something went wrong';
        if (error.message) {
            // Include error message if it's safe to expose
            const safeMessage = error.message;
            // Don't expose stack traces or sensitive info in production
            if (process.env.NODE_ENV === 'development') {
                errorMessage = safeMessage;
            } else {
                // In production, include user-friendly error messages
                if (safeMessage.includes('API key')) {
                    errorMessage = 'AI service configuration error. Please contact support.';
                } else if (safeMessage.includes('timeout') || safeMessage.includes('ECONNRESET')) {
                    errorMessage = 'Request timed out. Please try again.';
                } else if (safeMessage.includes('network') || safeMessage.includes('ENOTFOUND')) {
                    errorMessage = 'Network error. Please check your connection and try again.';
                } else if (safeMessage.includes('database') || safeMessage.includes('Mongo')) {
                    errorMessage = 'Database error. Please try again later.';
                } else {
                    errorMessage = safeMessage.substring(0, 200); // Limit length
                }
            }
        }
        
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: errorMessage,
            ...(process.env.NODE_ENV === 'development' && { 
                stack: error.stack,
                fullError: error.message 
            }),
            requestId: requestId || 'unknown'
        });
    }
};

interface UpdateTestCaseRequest {
    testCaseId: string;
    title: string;
    preCondition?: string;
    steps: string[];
    expectedResult?: string[];
    actualResult?: string[];
    passFail?: string;
    userId: string;
}

export const updateScreenshotTestCases = async (req: Request, res: Response) => {
    const { testCaseId } = req.params;
    const updates: UpdateTestCaseRequest = req.body;
    try {

        const existingTestCase = await ScreenshotTestCase.find({
            $and: [
                { _id: testCaseId },
                { createdBy: req.body.userId },
            ]
        });

        if (!existingTestCase) {
            res.status(404).json({ success: false, message: 'Test case for screenshot not found' }); return;
        }

        const updateData: Partial<IScreenshotTestCase> = {
            ...updates,
        };

        const updatedTestCase = await ScreenshotTestCase.findByIdAndUpdate(
            testCaseId,
            updateData,
            { new: true, runValidators: true }
        ).populate('createdBy', 'username email'); // Populate creator info

        if (!updatedTestCase) {
            res.status(404).json({ success: false, message: 'Test case for screenshot not found after update attempt' }); return;
        }

        res.status(200).json({
            success: true,
            message: 'Test case for screenshot updated successfully',
            data: updatedTestCase
        }); return;

    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        }); return;
    }
}

// export const deleteScreenshotTestCases = async (req: Request, res: Response) => {
//     const { testCaseId } = req.params;
//     try {

//         const existingTestCase = await ScreenshotTestCase.find({
//             $and: [
//                 { _id: testCaseId },
//                 // { createdBy: req.body.userId },
//             ]
//         });

//         if (!existingTestCase) {
//             res.status(404).json({ success: false, message: 'Test case for screenshot not found' }); return;
//         }

//         const DeletedTestCase = await ScreenshotTestCase.findByIdAndDelete(
//             testCaseId
//         )

//         if (!DeletedTestCase) {
//             res.status(404).json({ success: false, message: 'Test case for screenshot not found after Delete attempt' }); return;
//         }

//         res.status(200).json({
//             success: true,
//             message: 'Test case for screenshot Deleted successfully',
//             testCaseId: testCaseId
//         }); return;

//     } catch (error: any) {
//         res.status(500).json({
//             success: false,
//             message: 'Internal server error',
//             error: error.message
//         }); return;
//     }
// }

export const deleteScreenshotTestCases = async (req: Request, res: Response) => {
    const { testCaseId } = req.params;
    
    try {
        // First, find the test case to get its testCaseId
        const testCase = await TestCaseModel.findOne({_id:testCaseId});
    
        if (!testCase) {
            res.status(404).json({ 
                success: false, 
                message: 'Test case for screenshot not found' 
            }); return;
        }

        // Delete from both collections in parallel
        // const [deletedScreenshotCase, deletedMainCase] = await Promise.all([
        //     // Delete from ScreenshotTestCase collection
        //     ScreenshotTestCase.findByIdAndDelete(testCaseId),
        //     // Also delete from the main TestCaseModel collection using the testCaseId
        //     TestCaseModel.findOneAndDelete({ 
        //         testCaseId: testCase.testCaseId,
        //         sourceType: 'screenshot'
        //     })
        // ]);

        // if (!deletedScreenshotCase) {
        //     res.status(404).json({ 
        //         success: false, 
        //         message: 'Test case for screenshot not found after delete attempt' 
        //     }); return;
        // }


        const deletedTestCase = await TestCaseModel.findOneAndDelete({ 
            _id: testCaseId,
        });

        if (!deletedTestCase) {
            res.status(404).json({ 
                success: false, 
                message: 'Test case for screenshot not found after delete attempt' 
            }); return;
        }

        res.status(200).json({
            success: true,
            message: 'Test case and its screenshot reference deleted successfully',
            testCaseId: testCaseId
        });

    } catch (error: any) {
        console.error('Error deleting test case:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: error.message
        }); return;
    }
};


export const getTestCases = async (req: Request, res: Response) => {
    const { projectId } = req.query; // Optional project filter
    const { userId } = req.params;
    try {
        const testCases = await ScreenshotTestCase.find({ createdBy: userId })
            .sort({ testCaseId: 1, updatedAt: -1 })
            .populate('createdBy', 'username email');

        res.status(200).json({
            success: true,
            data: testCases
        }); return;

    } catch (error) {
        console.error('Error fetching grouped test cases:', error);
        res.status(500).json({
            success: false,
            message: 'Internal server error',
                        error: error instanceof Error ? error.message : 'Unknown error'
        }); return;
    }
};

export const generateTestCasesFromFlow = async (req: Request, res: Response) => {

    const requestId = uuidv4();
    const startTime = Date.now();
    console.log(`[${requestId}] Received request to generate test cases from flow`);

    try {
        const { userId, flowDescription, screenshots } = req.body;
        const projectId = req.headers['project-id'] as string;
        const projectObjectId = new Types.ObjectId(projectId);

        // Validate required fields
        if (!projectId) {
            return res.status(400).json({
                success: false,
                message: 'Create or select a project before generating test cases',
                requestId
            });
        }

        if (!userId || !screenshots || !Array.isArray(screenshots) || screenshots.length === 0) {
            return res.status(400).json({
                success: false,
                message: 'userId and screenshots array are required',
                requestId
            });
        }

        console.log(`[${requestId}] Generating test cases for flow with ${screenshots.length} screenshots`);
        
        // Get AI configuration
        let aiConfig = await AIConfigModel.findOne({ projectId: projectObjectId });

        // Create default config if not exists
        if (!aiConfig) {
            aiConfig = await AIConfigModel.create({
                projectId: projectObjectId,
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

        console.log(`[${requestId}] Using AI config:`, {
            detailLevel: aiConfig.detailLevel,
            llmModel: aiConfig.llmModel,
            testCaseTypes: aiConfig.testCaseTypes,
            autoReview: aiConfig.autoReview
        });
        
        // Build context with flow description and all screenshots
        const flowContext = `User Flow Description: ${flowDescription || 'Not provided'}\n\nThis is a sequential user flow with ${screenshots.length} screens. Generate comprehensive test cases that cover the entire user journey across these screens.`;
        
        // Prepare screenshots data for LLM
        const screenshotsData = screenshots.map((screenshot: any, index: number) => ({
            url: screenshot.url,
            context: screenshot.context || `Screen ${index + 1} of ${screenshots.length}`,
            order: screenshot.order || index + 1
        }));
        
        // Call LLM service with flow data
        const response = await generateTestCasesWithLLM(aiConfig, {
            imageUrl: screenshotsData[0]?.url, // Using the first screenshot's URL
            context: flowContext
        });

        if (!response || !response.testCases || response.testCases.length === 0) {
            return res.status(500).json({
                success: false,
                message: 'Received empty response from LLM service',
                requestId
            });
        }

        console.log(`[${requestId}] LLM service returned ${response.testCases.length} test cases`);

        // Auto-review if enabled
        let finalTestCases = response.testCases;
        if (aiConfig.autoReview) {
            console.log(`[${requestId}] Auto-reviewing test cases`);
            finalTestCases = await reviewTestCases(aiConfig, response.testCases);
        }

        // Process and save test cases
        const savedTestCases = [];
        
        // Get the max test case number to ensure proper sequencing
        const maxTCNumber = await getMaxTestCaseNumber(projectId);

        for (let idx = 0; idx < finalTestCases.length; idx++) {
            const testCase = finalTestCases[idx];
            const expectedResults = Array.isArray(testCase.expectedResults) 
                ? testCase.expectedResults 
                : (Array.isArray(testCase.expectedResult) 
                    ? testCase.expectedResult 
                    : [testCase.expectedResult || testCase.expectedResults || '']);

            const convertedSteps = Array.isArray(testCase.steps)
                ? testCase.steps.map((step: string, stepIdx: number) => ({
                    stepNumber: stepIdx + 1,
                    stepDescription: step,
                    action: step,
                    expectedResult: expectedResults[stepIdx] || expectedResults[0] || '',
                    actualResult: '',
                    stepStatus: 'skipped' as const,
                }))
                : [];

            // Use the first screenshot as the primary screenshot URL
            const primaryScreenshotUrl = screenshots[0]?.url || '';

            // Generate sequential IDs from the max number
            const testCaseId = `TC${(maxTCNumber + idx + 1).toString().padStart(3, '0')}`;

            const newTestCase = new TestCaseModel({
                testCaseId,
                projectId: projectObjectId,
                title: testCase.title || `Test Case ${Date.now()}`,
                preCondition: testCase.preCondition || '',
                steps: convertedSteps,
                expectedResult: expectedResults,
                actualResult: Array.isArray(testCase.actualResult) 
                    ? testCase.actualResult 
                    : [testCase.actualResult || ''],
                passFail: testCase.passFail || '',
                description: testCase.description || '',
                status: 'ToDo',
                automationStatus: 'AUTOMATED', // AI-generated test cases are automated
                priority: testCase.priority || 'medium',
                typeOfTestCase: testCase.typeOfTestCase || testCase.type || 'Functional',
                createdBy: userId,
                updatedBy: userId,
                owner: userId,
                tags: testCase.tags || [],
                sourceType: 'screenshot',
                isAiGenerated: true,
                screenshotUrl: primaryScreenshotUrl,
            });

            const savedDbCase = await newTestCase.save();
            savedTestCases.push({
                _id: savedDbCase._id,
                testCaseId: savedDbCase.testCaseId,
                title: savedDbCase.title,
                steps: savedDbCase.steps.map((s: any) => s.stepDescription),
                expectedResult: savedDbCase.expectedResult,
                actualResult: savedDbCase.actualResult,
                createdBy: savedDbCase.createdBy,
                screenshotUrl: savedDbCase.screenshotUrl,
                createdAt: savedDbCase.createdAt,
            });
        }

        console.log(`[${requestId}] Successfully saved ${savedTestCases.length} test cases`);

        // Log generation history
        try {
            const processingTime = (Date.now() - startTime) / 1000;
            await AIGenerationHistoryModel.create({
                projectId: projectObjectId,
                userId,
                generationType: 'screenshot',
                testCasesGenerated: savedTestCases.length,
                aiConfig: {
                    llmModel: aiConfig.llmModel,
                    detailLevel: aiConfig.detailLevel,
                    testCaseTypes: aiConfig.testCaseTypes,
                    autoReview: aiConfig.autoReview,
                    checkerModel: aiConfig.checkerModel
                },
                context: flowContext,
                imageUrl: screenshots[0]?.url || '',
                testCaseIds: savedTestCases.map(tc => tc._id),
                processingTime
            });
        } catch (historyError: any) {
            console.error(`[${requestId}] Failed to log generation history:`, historyError.message);
        }

        return res.status(200).json({
            success: true,
            message: 'Flow test cases generated successfully',
            testCases: savedTestCases,
            requestId
        });

    } catch (error: any) {
        console.error(`[${requestId || 'unknown'}] Error generating flow test cases:`, {
            message: error.message,
            stack: error.stack
        });
        
        return res.status(500).json({
            success: false,
            message: 'Internal server error',
            error: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong',
            requestId: requestId || 'unknown'
        });
    }
};