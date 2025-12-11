import { Request, Response } from "express";
import { TestCaseModel } from "../../models/testCases.model";
import { TestSuiteModel } from "../../models/testSuits.model";
import { TestCaseUnderTestRunSchemaModel } from "../../models/testCasesUnderTestRun.model";
import { TestStepsDefectModel } from "../../models/testCaseStepsDefect.model";
import TestRunModel from "../../models/testRun.model";
import { generateNextTestCaseId, generateNextTestCaseIds } from "../../services/testCases.service";
import User from "../../models/user.model";
import mongoose from "mongoose";
import axios from "axios";
// import { testCaseQueue } from '../../utils/queues/testCase.queue';
import { parser } from "stream-json";
import { streamArray } from "stream-json/streamers/StreamArray";


// import { importTestCasesQueue } from '../../utils/queues/importTestCasesQueue';

// export const createTestCase = async (req: Request, res: Response) => {
//     try {
//         const { title, description, status, priority, testSuiteId, preCondition, steps, expectedResult, actualResult, passFail,
//             assignedTo, createdBy, typeOfTestCase } = req.body;

//         // Validate required fields
//         if (!title || !testSuiteId || !assignedTo || !createdBy) {
//             res.status(400).json({ message: 'Required fields: testCaseId, title, testSuiteId, assignedTo, createdBy' }); return;
//         }
//         const testCaseId = await generateNextTestCaseId();
//         const testCase = new TestCaseModel({
//             testCaseId,
//             title,
//             description,
//             status: status || 'pending',
//             priority: priority || 'low',
//             testSuiteId,
//             assignedTo,
//             createdBy,
//             typeOfTestCase,
//             preCondition, steps, expectedResult, actualResult, passFail,
//         });

//         const savedTestCase = await testCase.save();
//         res.status(201).json(savedTestCase);
//     } catch (error) {
//         if (error instanceof mongoose.Error.ValidationError) {
//             res.status(400).json({ message: error.message }); return;
//         }
//         res.status(500).json({ message: 'Server error', error });
//     }
// };

export const getTestCase = async (req: Request, res: Response) => {
  try {
    const {
      search,
      id,
      createdWithin,
      page = 1,
      limit = 10,
      priority,
      typeOfTestCase,
      createdById,
      assignedToId,
      status,
      forTestSuites,
      testSuiteId,
    } = req.query as {
      id: any;
      search: any;
      createdWithin: any;
      page: any;
      limit: any;
      assignedTo: any;
      forTestSuites: any;
      priority: any;
      typeOfTestCase: any;
      projectId: any;
      createdById: any;
      assignedToId: any;
      status: any;
      testSuiteId: any;
    };
    const projectId = req.headers["project-id"] as string;
    if (!projectId || projectId === undefined) {
      res.status(200).json({
        message: "no project selected",
      });
      return;
    }

    // Convert page and limit to numbers
    const pageNumber = parseInt(page.toString(), 10);
    const limitNumber = parseInt(limit.toString(), 10);
    const skip = (pageNumber - 1) * limitNumber;

    const query: any = {};
    if (id) query._id = id;
    if (projectId && mongoose.Types.ObjectId.isValid(projectId.toString()))
      query.projectId = new mongoose.Types.ObjectId(projectId);
    if (createdById && mongoose.Types.ObjectId.isValid(createdById.toString()))
      query.createdBy = createdById;
    if (
      assignedToId &&
      mongoose.Types.ObjectId.isValid(assignedToId.toString())
    )
      query.assignedTo = assignedToId;
    if (priority) query.priority = priority;
    if (status) query.status = status;
    if (typeOfTestCase) query.typeOfTestCase = typeOfTestCase;
    if (forTestSuites === "true") query.isAssignedToSuites = false;
    if (forTestSuites === "false") query.isAssignedToSuites = true;
    if (testSuiteId && mongoose.Types.ObjectId.isValid(testSuiteId.toString()))
      query.testSuiteId = testSuiteId;
    if (search && typeof search === "string") {
      const searchQuery = search.trim();
      if (searchQuery) {
        query.$or = [
          { title: { $regex: searchQuery, $options: "i" } },
          { testCaseId: { $regex: searchQuery, $options: "i" } },
        ];
      }
    }
    if (createdWithin) {
      const now = new Date();
      let fromDate: Date;
      let toDate: Date = new Date();

      // Normalize to midnight
      const startOfToday = new Date(now.setHours(0, 0, 0, 0));

      switch (createdWithin) {
        case "today":
          fromDate = new Date(startOfToday);
          toDate = new Date(); // Now
          break;

        case "yesterday":
          fromDate = new Date(startOfToday);
          fromDate.setDate(fromDate.getDate() - 1);
          toDate = new Date(startOfToday); // start of today
          break;

        case "last7days":
          fromDate = new Date();
          fromDate.setDate(now.getDate() - 7);
          break;

        case "last30days":
          fromDate = new Date();
          fromDate.setDate(now.getDate() - 30);
          break;

        case "thisMonth":
          fromDate = new Date(now.getFullYear(), now.getMonth(), 1); // first day of current month
          break;

        case "lastMonth":
          fromDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
          toDate = new Date(now.getFullYear(), now.getMonth(), 1); // first day of this month
          break;

        default:
          // Handle invalid filter string
          res.status(400).json({ message: "Invalid 'createdWithin' filter." });
          return;
      }

      query.createdAt = toDate
        ? { $gte: fromDate, $lt: toDate }
        : { $gte: fromDate };
    }

    // Get total count of documents matching the query
    const totalCount = await TestCaseModel.countDocuments(query);

    // Get paginated results
    const testCases = await TestCaseModel.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNumber)
      .populate("assignedTo", "name email")
      .populate("createdBy", "name email")
      .populate("owner", "name email")
      .populate("testSuiteId", "title testRunId")
      .lean();

    if (!testCases || testCases.length === 0) {
      res.status(200).json({
        success: false,
        message: "No test case found matching your criteria",
        data: [],
      });
      return;
    }

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalCount / limitNumber);
    const hasNextPage = pageNumber < totalPages;
    const hasPreviousPage = pageNumber > 1;

    // Format the steps and send simplified response
    const formattedTestCases = testCases.map((tc) => {
      return {
        ...tc,
        steps: (tc.steps || []).map((step: any) => step.stepDescription),
        actualResult: tc.actualResult || [], // Ensure actualResult is always an array
        expectedResult: tc.expectedResult || [], // Ensure expectedResult is always an array
      };
    });

    res.status(200).json({
      success: true,
      data: formattedTestCases,
      pagination: {
        totalItems: totalCount,
        totalPages,
        currentPage: pageNumber,
        itemsPerPage: limitNumber,
        hasNextPage,
        hasPreviousPage,
        nextPage: hasNextPage ? pageNumber + 1 : null,
        previousPage: hasPreviousPage ? pageNumber - 1 : null,
      },
    });
    return;
  } catch (error) {
    console.error("Error fetching test case:", error);
    res.status(500).json({
      success: false,
      message: "Server error while fetching test case",
      error: error instanceof Error ? error.message : "Unknown error",
    });
    return;
  }
};

export const getRawTestCase = async (req: Request, res: Response) => {
  try {
    const { testCaseId } = req.params as { testCaseId: any };
    const projectId = req.headers["project-id"] as string;
    if (!projectId || projectId === undefined) {
      res.status(200).json({
        message: "no project selected",
      });
      return;
    }

    const testCase = await TestCaseModel.findById(testCaseId)
      .populate({ path: "createdBy", select: "name" })
      .lean();

    if (!testCase || testCase === null) {
      res.status(200).json({
        success: false,
        message: "Test case not found",
        data: null,
      });
      return;
    }

    const structuredTestCase = {
      projectId: testCase?.projectId,
      id: testCase._id,
      testCaseId: testCase.testCaseId,
      title: testCase.title,
      description: testCase.description,
      preCondition: testCase.preCondition,
      steps: testCase.steps,
      expectedResult: testCase.expectedResult,
      actualResult: testCase.actualResult,
      passFail: testCase.passFail,
      isAiGenerated: testCase.isAiGenerated,
      isAssignedToSuites: testCase.isAssignedToSuites,
      priority: testCase.priority,
      state: testCase.state,
      automationStatus: testCase.automationStatus,
      assignedTo: testCase.assignedTo,
      createdBy: testCase.createdBy,
      // createdByname: typeof testCase.createdBy === 'object' && testCase.createdBy !== null && 'name' in testCase.createdBy ? (testCase.createdBy as any).name : null,
      typeOfTestCase: testCase.typeOfTestCase,
      status: testCase.status,
      source: {
        type: testCase.sourceType,
        figma: {
          url: testCase.figmaUrl,
          frameId: testCase.figmaFrameId,
          fileKey: testCase.figmaFileKey,
          fileName: testCase.figmaFileName,
        },
        jira: {
          hostUrl: testCase.hostUrl,
          email: testCase.jiraEmail,
          storyId: testCase.jiraStoryId,
          storyName: testCase.jiraStoryName,
          projectId: testCase.jiraProjectId,
          projectName: testCase.jiraProjectName,
        },
        screenshotUrl: testCase.screenshotUrl,
      },
      attachments: testCase.attachments,
      lastAccessedAt: testCase.lastAccessedAt,
      createdAt: testCase.createdAt,
      updatedAt: testCase.updatedAt,
      tags: testCase.tags,
    };

    res.status(200).json({
      success: true,
      message: "Test case fetched successfully",
      data: structuredTestCase,
    });
    return;
  } catch (error) {
    console.error("Error fetching test case:", error);
    res.status(500).json({
      success: false,
      message: "Server error while fetching test case",
      error: error instanceof Error ? error.message : "Unknown error",
    });
    return;
  }
};

export const updateTestCase = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    
    // Validate ID
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({
        success: false,
        message: "Invalid test case ID.",
        data: null,
      });
      return;
    }
    
    console.log('🔍 Backend - Updating test case with ID:', id);

    const {
      projectId,
      testCaseId,
      title,
      preCondition,
      steps,
      expectedResult,
      actualResult,
      passFail,
      description,
      isAiGenerated,
      isAssignedToSuites,
      priority,
      testSuiteId,
      assignedTo,
      createdBy,
      typeOfTestCase,
      status,
      sourceType,
      figmaUrl,
      figmaFrameId,
      figmaFileKey,
      figmaFileName,
      lastAccessedAt,
      hostUrl,
      jiraEmail,
      jiraStoryId,
      jiraStoryName,
      jiraProjectId,
      jiraProjectName,
      screenshotUrl,
      attachments,
      automationStatus,
      state,
      tags,
      owner,
    } = req.body;

    console.log('🔍 Backend - Received automationStatus from request:', automationStatus);
    console.log('🔍 Backend - automationStatus type:', typeof automationStatus);
    console.log('🔍 Backend - automationStatus value:', JSON.stringify(automationStatus));
    console.log('🔍 Backend - Received attachments:', attachments ? `${Array.isArray(attachments) ? attachments.length : 'not array'} attachment(s)` : 'none');
    if (attachments && Array.isArray(attachments)) {
      console.log('🔍 Backend - Attachments details:', JSON.stringify(attachments.map((att: any) => ({
        hasFileName: !!(att?.fileName),
        hasFileUrl: !!(att?.fileUrl),
        fileName: att?.fileName || 'missing',
        fileUrl: att?.fileUrl || 'missing'
      })), null, 2));
    }

    // Prepare dynamic update object
    const updatePayload: any = {};

    // Convert projectId to ObjectId if provided
    if (projectId !== undefined && mongoose.Types.ObjectId.isValid(projectId.toString())) {
      updatePayload.projectId = new mongoose.Types.ObjectId(projectId);
    }
    
    if (testCaseId !== undefined) updatePayload.testCaseId = testCaseId;
    if (title !== undefined) updatePayload.title = title;
    if (preCondition !== undefined) updatePayload.preCondition = preCondition;
    if (steps !== undefined) updatePayload.steps = steps;
    if (expectedResult !== undefined)
      updatePayload.expectedResult = expectedResult;
    if (actualResult !== undefined) updatePayload.actualResult = actualResult;
    if (passFail !== undefined) updatePayload.passFail = passFail;
    if (description !== undefined) updatePayload.description = description;
    if (isAiGenerated !== undefined)
      updatePayload.isAiGenerated = isAiGenerated;
    if (isAssignedToSuites !== undefined)
      updatePayload.isAssignedToSuites = isAssignedToSuites;
    if (priority !== undefined) updatePayload.priority = priority;
    if (testSuiteId !== undefined && mongoose.Types.ObjectId.isValid(testSuiteId.toString())) {
      updatePayload.testSuiteId = new mongoose.Types.ObjectId(testSuiteId);
    }
    if (assignedTo !== undefined && mongoose.Types.ObjectId.isValid(assignedTo.toString())) {
      updatePayload.assignedTo = new mongoose.Types.ObjectId(assignedTo);
    }
    if (createdBy !== undefined && mongoose.Types.ObjectId.isValid(createdBy.toString())) {
      updatePayload.createdBy = new mongoose.Types.ObjectId(createdBy);
    }
    if (typeOfTestCase !== undefined)
      updatePayload.typeOfTestCase = typeOfTestCase;
    if (status !== undefined) updatePayload.status = status;
    if (sourceType !== undefined) updatePayload.sourceType = sourceType;
    if (figmaUrl !== undefined) updatePayload.figmaUrl = figmaUrl;
    if (figmaFrameId !== undefined) updatePayload.figmaFrameId = figmaFrameId;
    if (figmaFileKey !== undefined) updatePayload.figmaFileKey = figmaFileKey;
    if (figmaFileName !== undefined)
      updatePayload.figmaFileName = figmaFileName;
    if (lastAccessedAt !== undefined)
      updatePayload.lastAccessedAt = lastAccessedAt;
    if (hostUrl !== undefined) updatePayload.hostUrl = hostUrl;
    if (jiraEmail !== undefined) updatePayload.jiraEmail = jiraEmail;
    if (jiraStoryId !== undefined) updatePayload.jiraStoryId = jiraStoryId;
    if (jiraStoryName !== undefined)
      updatePayload.jiraStoryName = jiraStoryName;
    if (jiraProjectId !== undefined)
      updatePayload.jiraProjectId = jiraProjectId;
    if (jiraProjectName !== undefined)
      updatePayload.jiraProjectName = jiraProjectName;
    if (screenshotUrl !== undefined)
      updatePayload.screenshotUrl = screenshotUrl;
    
    // Handle attachments with validation
    if (attachments !== undefined) {
      // If attachments is explicitly set to null, clear all attachments
      if (attachments === null) {
        updatePayload.attachments = [];
        console.log('✅ Backend - Clearing all attachments (explicitly set to null)');
      } else if (Array.isArray(attachments)) {
        // Normalize and filter attachments - handle both formats:
        // 1. Backend format: { fileName, fileUrl }
        // 2. Frontend format: { name, url }
        const validAttachments = attachments.map((attachment: any) => {
          if (!attachment || typeof attachment !== 'object') {
            return null;
          }
          
          // Normalize field names - support both formats
          const fileName = attachment.fileName || attachment.name;
          const fileUrl = attachment.fileUrl || attachment.url;
          
          // Validate required fields
          const hasFileName = fileName && typeof fileName === 'string' && fileName.trim() !== '';
          const hasFileUrl = fileUrl && typeof fileUrl === 'string' && fileUrl.trim() !== '';
          
          if (!hasFileName || !hasFileUrl) {
            console.warn('⚠️ Backend - Skipping invalid attachment (missing fileName/fileUrl or name/url):', attachment);
            return null;
          }
          
          // Return normalized attachment in backend format (only fields that match schema)
          return {
            fileName: fileName.trim(),
            fileUrl: fileUrl.trim(),
            uploadedAt: attachment.uploadedAt || new Date(),
          };
        }).filter((att: any) => att !== null); // Remove null entries
        
        // Only update attachments if:
        // 1. We have valid attachments to set, OR
        // 2. The original array was empty (user wants to clear attachments)
        // If all attachments were invalid but the array wasn't empty, preserve existing attachments
        if (validAttachments.length > 0) {
          // Check if we need to merge with existing attachments
          // If frontend only sends new attachments, we should merge with existing ones
          // But if frontend sends all attachments (existing + new), we should use them as-is
          // For now, we'll assume frontend sends all attachments, but we'll log for debugging
          const existingTestCase = await TestCaseModel.findById(id).select('attachments').lean();
          const existingAttachments = existingTestCase?.attachments || [];
          
          console.log(`📦 Backend - Existing attachments: ${existingAttachments.length}, New valid attachments: ${validAttachments.length}`);
          
          // Check if new attachments are a subset of existing ones (frontend sent all)
          // If new attachments have URLs that don't exist in existing ones, they're new files
          const existingUrls = new Set(existingAttachments.map((att: any) => att.fileUrl));
          const newUrls = validAttachments.map((att: any) => att.fileUrl);
          const hasNewAttachments = newUrls.some((url: string) => !existingUrls.has(url));
          
          if (hasNewAttachments && existingAttachments.length > 0) {
            // Merge: combine existing with new, avoiding duplicates
            const mergedAttachments = [...existingAttachments];
            validAttachments.forEach((newAtt: any) => {
              // Only add if it doesn't already exist (by URL)
              if (!existingUrls.has(newAtt.fileUrl)) {
                mergedAttachments.push(newAtt);
              }
            });
            updatePayload.attachments = mergedAttachments;
            console.log(`✅ Backend - Merged attachments: ${mergedAttachments.length} total (${existingAttachments.length} existing + ${validAttachments.length - (mergedAttachments.length - existingAttachments.length)} new)`);
          } else {
            // Frontend sent all attachments (or no existing ones), use as-is
            updatePayload.attachments = validAttachments;
            console.log(`✅ Backend - Setting ${validAttachments.length} valid attachment(s) out of ${attachments.length} total`);
          }
        } else if (attachments.length === 0) {
          // User explicitly sent empty array to clear attachments
          updatePayload.attachments = [];
          console.log('✅ Backend - Clearing all attachments (empty array provided)');
        } else {
          // All attachments were invalid, but user sent non-empty array
          // This likely means the frontend sent incomplete data - preserve existing attachments
          console.warn('⚠️ Backend - All attachments were invalid. Preserving existing attachments to prevent data loss.');
          // Don't set updatePayload.attachments - this preserves existing attachments
        }
      } else {
        console.warn('⚠️ Backend - Invalid attachments format (not an array), skipping:', attachments);
        // Don't update attachments if format is invalid - preserve existing
      }
    }
    
    if (automationStatus !== undefined && automationStatus !== null && automationStatus !== '') {
      // Validate automationStatus is a valid enum value
      const validAutomationStatuses = [
        "NOT_AUTOMATED",
        "IN_PROGRESS",
        "AUTOMATED",
        "NEEDS_UPDATE",
        "BLOCKED",
        "DEPRECATED",
        "MANUAL_ONLY",
      ];
      const automationStatusStr = String(automationStatus).trim();
      console.log('🔍 Backend - Processing automationStatus:', automationStatusStr);
      if (validAutomationStatuses.includes(automationStatusStr)) {
        updatePayload.automationStatus = automationStatusStr;
        console.log('✅ Backend - automationStatus added to updatePayload:', updatePayload.automationStatus);
      } else {
        console.warn(`❌ Backend - Invalid automationStatus value: ${automationStatusStr}. Skipping update.`);
      }
    } else {
      console.log('⚠️ Backend - automationStatus is undefined, null, or empty. Skipping update.');
    }
    if (state !== undefined) updatePayload.state = state;
    if (tags !== undefined) updatePayload.tags = tags;
    if (owner !== undefined && owner !== null && owner !== '') {
      if (mongoose.Types.ObjectId.isValid(owner.toString())) {
        updatePayload.owner = new mongoose.Types.ObjectId(owner);
        console.log('✅ Backend - Owner set to:', updatePayload.owner);
      } else {
        console.warn('⚠️ Backend - Invalid owner ID:', owner);
        // Don't set owner if invalid, but don't fail the update
      }
    }

    console.log('📦 Backend - Final updatePayload:', JSON.stringify(updatePayload, null, 2));
    console.log('📦 Backend - updatePayload.automationStatus:', updatePayload.automationStatus);

    // Perform update - use the updatePayload directly
    console.log('📦 Backend - About to update with payload keys:', Object.keys(updatePayload));
    
    const updatedTestCase = await TestCaseModel.findByIdAndUpdate(
      id,
      updatePayload,
      { new: true, runValidators: true }
    );

    if (!updatedTestCase) {
      res.status(404).json({
        success: false,
        message: "Test case not found.",
        data: null,
      });
      return;
    }

    console.log('✅ Backend - Updated test case automationStatus:', updatedTestCase.automationStatus);
    console.log('✅ Backend - Updated test case attachments count:', updatedTestCase.attachments?.length || 0);
    if (updatedTestCase.attachments && updatedTestCase.attachments.length > 0) {
      console.log('✅ Backend - Updated test case attachments:', JSON.stringify(updatedTestCase.attachments.map((att: any) => ({
        fileName: att.fileName,
        fileUrl: att.fileUrl ? 'present' : 'missing'
      })), null, 2));
    }
    console.log('✅ Backend - Full updated test case:', JSON.stringify({
      _id: updatedTestCase._id,
      title: updatedTestCase.title,
      automationStatus: updatedTestCase.automationStatus,
      attachmentsCount: updatedTestCase.attachments?.length || 0,
    }, null, 2));

    res.status(200).json({
      success: true,
      message: "Test case updated successfully.",
      data: updatedTestCase,
    });
    return;
  } catch (error: any) {
    console.error('❌ Backend - Error updating test case:', error);
    console.error('❌ Backend - Error stack:', error.stack);
    console.error('❌ Backend - Error name:', error.name);
    
    // Handle Mongoose validation errors specifically
    if (error.name === 'ValidationError' && error.errors) {
      console.error('❌ Backend - Mongoose validation errors:', JSON.stringify(error.errors, null, 2));
      
      // Check if the error is related to attachments
      const attachmentErrors: string[] = [];
      Object.keys(error.errors).forEach((key) => {
        if (key.includes('attachments')) {
          attachmentErrors.push(error.errors[key].message);
        }
      });
      
      if (attachmentErrors.length > 0) {
        return res.status(400).json({
          success: false,
          message: "Failed to update test case due to invalid attachment data. Please ensure all attachments have both file name and file URL.",
          error: attachmentErrors.join('; '),
          data: null,
        });
      }
      
      // Return validation error with details
      return res.status(400).json({
        success: false,
        message: "Validation error while updating test case.",
        error: error.message,
        validationErrors: process.env.NODE_ENV === 'development' ? error.errors : undefined,
        data: null,
      });
    }
    
    res.status(500).json({
      success: false,
      message: "Internal server error while updating test case.",
      error: error.message,
      stack: process.env.NODE_ENV === 'development' ? error.stack : undefined,
      data: null,
    });
    return;
  }
};

export const deleteTestCase = async (req: Request, res: Response) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      await session.abortTransaction();
      session.endSession();
      return res.status(400).json({ message: "Invalid ID format" });
    }

    // First, get the test case to find its test suite ID
    const testCase = await TestCaseModel.findById(id).session(session);
    
    if (!testCase) {
      await session.abortTransaction();
      session.endSession();
      return res.status(404).json({ message: "Test case not found" });
    }

    const testSuiteId = testCase.testSuiteId;
    
    // Delete the test case
    await TestCaseModel.findByIdAndDelete(id).session(session);
    
    // If the test case was assigned to a test suite, update the test suite
    if (testSuiteId) {
      // First, remove the test case ID from the test suite's testCases array
      const updatedSuite = await TestSuiteModel.findByIdAndUpdate(
        testSuiteId,
        { $pull: { testCases: id } },
        { session, new: true }
      );
      
      // Get the actual count of test cases from the database
      const actualTestCasesCount = await TestCaseModel.countDocuments({
        testSuiteId: testSuiteId,
        _id: { $ne: id } // Exclude the test case being deleted
      }).session(session);
      
      // Update the totalCases to match the actual count
      await TestSuiteModel.findByIdAndUpdate(
        testSuiteId,
        { $set: { totalCases: actualTestCasesCount } },
        { session }
      );
    }
    
    await session.commitTransaction();
    session.endSession();
    
    res.json({ 
      success: true,
      message: "Test case deleted successfully",
      data: {
        testSuiteId: testSuiteId?.toString()
      }
    });
  } catch (error: unknown) {
    await session.abortTransaction();
    session.endSession();
    console.error('Error deleting test case:', error);
    const errorMessage = error instanceof Error ? error.message : 'An unknown error occurred';
    res.status(500).json({ 
      success: false,
      message: "Server error while deleting test case",
      error: errorMessage 
    });
  }
};

export const getTestCasesByTestSuite = async (req: Request, res: Response) => {
  try {
    const { testSuiteId } = req.params;
    const { status, priority, type} = req.query;

    // Validate testSuiteId
    if (!mongoose.Types.ObjectId.isValid(testSuiteId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid Test Suite ID format",
      });
    }

    // Build filter object
    const filter: any = {
      testSuiteId: new mongoose.Types.ObjectId(testSuiteId),
    };

    // Add optional filters
    if (status) filter.status = status;
    if (priority) filter.priority = priority;
    if (type) filter.typeOfTestCase = type;

    // Query with population
    const testCases = await TestCaseModel.find(filter)
      .populate("assignedTo", "name email role")
      .populate("createdBy", "name email")
      .populate("owner", "name email")
      .populate("testSuiteId", "name description")
      .sort({ createdAt: -1 }); // Newest first

    res.status(200).json({
      success: true,
      count: testCases.length,
      data: testCases,
    });
  } catch (error) {
    console.error("Error fetching test cases:", error);
    res.status(500).json({
      success: false,
      message: "Server error while fetching test cases",
      error: error instanceof Error ? error.message : error,
    });
  }
};

export const assignTestCasesToTestSuite = async (
  req: Request,
  res: Response
) => {
  try {
    const { testSuiteId } = req.params;
    const { testCaseIds } = req.body;

    // Validate inputs
    if (!mongoose.isValidObjectId(testSuiteId)) {
      res.status(400).json({
        success: false,
        message: "Invalid Test Suite ID format",
      });
      return;
    }

    if (!Array.isArray(testCaseIds) || testCaseIds.length === 0) {
      res.status(400).json({
        success: false,
        message: "testCaseIds must be a non-empty array",
      });
      return;
    }

    // Validate each test case ID
    const invalidIds = testCaseIds.filter(
      (id) => !mongoose.isValidObjectId(id)
    );
    if (invalidIds.length > 0) {
      res.status(400).json({
        success: false,
        message: "Contains invalid Test Case IDs",
        invalidIds,
      });
      return;
    }

    const testCaseObjectIds = testCaseIds.map(
      (id) => new mongoose.Types.ObjectId(id)
    );

    // Find Test Suite
    const testSuite = await TestSuiteModel.findById(testSuiteId);
    if (!testSuite) {
      res.status(404).json({
        success: false,
        message: "Test Suite not found",
      });
      return;
    }

    // Check that all test cases exist
    const foundCount = await TestCaseModel.countDocuments({
      _id: { $in: testCaseObjectIds },
    });
    if (foundCount !== testCaseObjectIds.length) {
      res.status(404).json({
        success: false,
        message: "Some Test Cases not found",
        found: foundCount,
        requested: testCaseObjectIds.length,
      });
      return;
    }

    // Add to testSuite.testCases array (avoid duplicates)
    const existingSet = new Set(testSuite.testCases.map((id) => id.toString()));
    testCaseObjectIds.forEach((id) => existingSet.add(id.toString()));
    testSuite.testCases = Array.from(existingSet).map(
      (id) => new mongoose.Types.ObjectId(id)
    );

    // Update testSuite counts
    testSuite.totalCases = testSuite.testCases.length;

    await testSuite.save();

    await TestCaseModel.updateMany(
      { _id: { $in: testCaseObjectIds } },
      { $set: { isAssignedToSuites: true, testSuiteId: testSuiteId } }
    );

    res.status(200).json({
      success: true,
      message: `Successfully assigned test cases to test suite`,
      data: {
        testSuiteId: testSuite._id,
        totalCasesInSuite: testSuite.testCases.length,
      },
    });
    return;
  } catch (error) {
    console.error("Error assigning test cases:", error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error instanceof Error ? error.message : "Unknown error",
    });
    return;
  }
};

export const getTestCasesBySuiteInTestRun = async (
  req: Request,
  res: Response
) => {
  try {
    const { testRunId, testSuiteId } = req.params;
    const {
      searchTerm,
      id,
      createdById,
      assignedToId,
      status,
      typeOfTestCase,
      priority,
      page = 1,
      limit = 10,
      createdTime,
    } = req.query;

    const projectId = req.headers["project-id"] as string;
    if (!projectId || projectId === undefined) {
      res.status(200).json({
        message: "no project selected",
      });
      return;
    }

    const testRun = await TestRunModel.findById(testRunId).lean();
    if (!testRun) {
      res.status(404).json({ 
        success: false,
        message: "Test run not found",
        testRunId 
      });
      return;
    }

    // Find the matching suite
    const matchedSuite = testRun.testSuites.find(
      (suite: any) => suite.suiteId?.toString() === testSuiteId
    );

    if (!matchedSuite) {
      console.log('[getTestCasesBySuiteInTestRun] Suite not found in test run:', {
        testRunId,
        testSuiteId,
        availableSuites: testRun.testSuites.map((s: any) => ({
          suiteId: s.suiteId?.toString(),
          testCasesCount: s.testCases?.length || 0
        }))
      });
      res.status(404).json({ 
        success: false,
        message: "Test suite not found in this test run.",
        testRunId,
        testSuiteId
      });
      return;
    }

    if (!matchedSuite.testCases || matchedSuite.testCases.length === 0) {
      console.log('[getTestCasesBySuiteInTestRun] Suite found but has no test cases:', {
        testRunId,
        testSuiteId,
        suiteId: matchedSuite.suiteId?.toString()
      });
      res.status(200).json({
        success: true,
        testRunId,
        testSuiteId,
        testCases: [],
        pagination: {
          totalItems: 0,
          totalPages: 0,
          currentPage: parseInt(page.toString(), 10),
          itemsPerPage: parseInt(limit.toString(), 10),
          hasNextPage: false,
          hasPreviousPage: false,
          nextPage: null,
          previousPage: null,
        },
      });
      return;
    }

    const testCaseIds = matchedSuite.testCases.map((tc: any) => tc.testCaseId);

    // Build the query
    // const query: any = { _id: { $in: testCaseIds } };
    const query: any = { globalTestCaseId: { $in: testCaseIds } };
    query.testRunModelId = testRunId; // Changed from { $in: testRunId } to just testRunId

    if (searchTerm) {
      const conditions: any[] = [
        { title: { $regex: new RegExp(searchTerm.toString(), "i") } },
        { testCaseId: { $regex: new RegExp(searchTerm.toString(), "i") } },
      ];
      query.$or = conditions;
    }
    if (id && mongoose.Types.ObjectId.isValid(id.toString())) query._id = id;
    if (projectId && mongoose.Types.ObjectId.isValid(projectId.toString()))
      query.projectId = new mongoose.Types.ObjectId(projectId);
    if (createdById && mongoose.Types.ObjectId.isValid(createdById.toString()))
      query.createdBy = createdById;
    if (
      assignedToId &&
      mongoose.Types.ObjectId.isValid(assignedToId.toString())
    )
      query.assignedTo = assignedToId;
    if (status) query.status = status;
    if (typeOfTestCase) query.typeOfTestCase = typeOfTestCase;
    if (priority) query.priority = priority;
    if (createdTime) {
      const now = new Date();
      let dateThreshold: Date | null = null;

      switch (createdTime) {
        case "24h":
          dateThreshold = new Date(now.getTime() - 24 * 60 * 60 * 1000); // 24 hours
          break;
        case "1w":
          dateThreshold = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000); // 1 week
          break;
        case "1m":
          dateThreshold = new Date(now.setMonth(now.getMonth() - 1)); // 1 month
          break;
        case "3m":
          dateThreshold = new Date(now.setMonth(now.getMonth() - 3)); // 3 months
          break;
        case "6m":
          dateThreshold = new Date(now.setMonth(now.getMonth() - 6)); // 6 months
          break;
        case "1y":
          dateThreshold = new Date(now.setFullYear(now.getFullYear() - 1)); // 1 year
          break;
        default:
          dateThreshold = null;
      }

      if (dateThreshold) {
        query.createdAt = { $gte: dateThreshold };
      }
    }

    // Convert page and limit to numbers
    const pageNumber = parseInt(page.toString(), 10);
    const limitNumber = parseInt(limit.toString(), 10);
    const skip = (pageNumber - 1) * limitNumber;

    // Get total count of documents matching the query
    const totalCount = await TestCaseUnderTestRunSchemaModel.countDocuments(
      query
    );

    // Fetch the test cases with pagination
    const testCaseDetails = await TestCaseUnderTestRunSchemaModel.find(query)
      .populate({ path: "assignedTo", select: "_id name" })
      .skip(skip)
      .limit(limitNumber)
      .populate({
        path: "globalTestCaseId", // Field to populate
        select: "testCaseId title _id typeOfTestCase", // Include only field1 & field2, exclude _id
      })
      .populate({
        path: "testPlanId",
        select: "testPlanId title",
        model: "TestPlan",
      })
      .lean();

    const enrichedTestCases = testCaseDetails.map((tc) => {
      const global = tc.globalTestCaseId as any;
      const user = tc.assignedTo as any;
      return {
        ...tc,
        assignedTo: user?.name || null, // <-- flatten assignedTo to just the name
        testCaseId: global?.testCaseId || tc.testCaseId,
        title: global?.title,
        globalTestCaseObjectId: global?._id,
        // status: suiteCase?.status || tc.status || 'new'
        typeOfTestCase: global?.typeOfTestCase || null,
      };
    });

    // Calculate pagination metadata
    const totalPages = Math.ceil(totalCount / limitNumber);
    const hasNextPage = pageNumber < totalPages;
    const hasPreviousPage = pageNumber > 1;

    res.status(200).json({
      success: true,
      testRunId,
      testSuiteId,
      testCases: enrichedTestCases,
      pagination: {
        totalItems: totalCount,
        totalPages,
        currentPage: pageNumber,
        itemsPerPage: limitNumber,
        hasNextPage,
        hasPreviousPage,
        nextPage: hasNextPage ? pageNumber + 1 : null,
        previousPage: hasPreviousPage ? pageNumber - 1 : null,
      },
    });
    return;
  } catch (error: any) {
    res.status(500).json({
      message: "Error fetching test cases",
      error: error.message,
    });
    return;
  }
};

export const getTestCasesUnderTestRunByGlobalTestCaseIdForTestCases = async (
  req: Request,
  res: Response
) => {
  try {
    const { globalTestCaseId } = req.params;
    const { testRunModelId } = req.query;

    if (!globalTestCaseId || !testRunModelId) {
      res
        .status(400)
        .json({ message: "globalTestCaseId and testRunModelId are required" });
      return;
    }

    // 1. Fetch test case under test run
    const testCaseUnderRun = await TestCaseUnderTestRunSchemaModel.findOne({
      globalTestCaseId,
      testRunModelId,
    }).lean();

    if (!testCaseUnderRun) {
      res
        .status(404)
        .json({ message: "No matching test case found in test run." });
      return;
    }

    const testCasId = testCaseUnderRun.globalTestCaseId;

    // 2. Fetch original global test case
    const rawTestCase = await TestCaseModel.findById({ _id: testCasId }).lean();
    if (!rawTestCase) {
      res.status(404).json({ message: "Global test case not found." });
      return;
    }

    const defects = await TestStepsDefectModel.find({
      TestCaseIdUnderTestRunId: testCaseUnderRun._id,
    }).lean();

    const defectMap = new Map<string, any>();
    defects.forEach((defect: any) => {
      if (defect.stepCaseId) {
        defectMap.set(defect.stepCaseId.toString(), defect);
      }
    });

    const stepStatusMap = new Map<string, string>();
    if (Array.isArray(testCaseUnderRun.testStepsDetails)) {
      testCaseUnderRun.testStepsDetails.forEach((step: any) => {
        if (step.stepId && step.stepStatus) {
          stepStatusMap.set(step.stepId.toString(), step.stepStatus);
        }
      });
    }

    // 4. Build response in required format with mapped defects
    const formattedSteps = rawTestCase.steps.map((step: any) => {
      const defect = defectMap.get(step._id.toString());
      const stepIdStr = step._id.toString();
      const stepStatus = stepStatusMap.get(stepIdStr) || null;

      return {
        _id: step._id,
        stepDescription: step.stepDescription,
        expectedResult: step.expectedResult || "",
        actualResult: step.actualResult || "",
        stepStatus,
        defect: defect
          ? {
              title: defect.title || null,
              actualResult: defect.actualResult || null,
              milestone: defect.milestone || null,
              severity: defect.severity || null,
              timeSpent: defect.timeSpent || null,
              assignee: defect.assignee || null,
              status: defect.status || null,
            }
          : {
              title: null,
              actualResult: null,
              milestone: null,
              severity: null,
              timeSpent: null,
              assignee: null,
            },
      };
    });

    const responseObject = {
      _id: testCaseUnderRun._id,
      testCaseId: rawTestCase.testCaseId,
      globalTestCaseId: testCasId,
      testRunModelId: testCaseUnderRun.testRunModelId,
      testSuiteId: testCaseUnderRun.testSuiteId,
      title: rawTestCase.title,
      status: testCaseUnderRun.status,
      priority: testCaseUnderRun.priority,
      testAutomationStatus: testCaseUnderRun.testAutomationStatus,
      tags: testCaseUnderRun.tags || [],
      owner: testCaseUnderRun.owner,
      preConditions: rawTestCase.preCondition || "",
      steps: formattedSteps,
      attachedFiles: testCaseUnderRun.attachedFiles || [],
      __v: testCaseUnderRun.__v,
    };

    res.status(200).json({
      success: true,
      testCases: [responseObject],
    });
  } catch (error: any) {
    console.error("Error fetching test case:", error);
    res
      .status(500)
      .json({ message: "Internal server error", error: error.message });
  }
};

export const getTestStepDefectsByTestRunAndGlobalTestCase = async (
  req: Request,
  res: Response
) => {
  try {
    const { testRunModelId, globalTestCaseId } = req.query;

    if (!testRunModelId || !globalTestCaseId) {
      res
        .status(400)
        .json({
          error: "testRunModelId and globalTestCaseId are required in query",
        });
      return;
    }

    if (
      !mongoose.Types.ObjectId.isValid(testRunModelId.toString()) ||
      !mongoose.Types.ObjectId.isValid(globalTestCaseId.toString())
    ) {
      res.status(400).json({ error: "Invalid ObjectId format" });
      return;
    }

    // Step 1: Find matching test case under test run
    const testCaseUnderTest = await TestCaseUnderTestRunSchemaModel.findOne({
      testRunModelId,
      globalTestCaseId,
    });

    if (!testCaseUnderTest) {
      res.status(404).json({ error: "Test case under test run not found" });
      return;
    }

    // Step 2: Use _id to find step-level defects
    const stepDefects = await TestStepsDefectModel.find({
      TestCaseIdUnderTestRunId: testCaseUnderTest._id,
    });

    res.status(200).json({
      testRunModelId,
      globalTestCaseId,
      testCaseUnderTestId: testCaseUnderTest._id,
      stepDefectCount: stepDefects.length,
      stepDefects,
    });
  } catch (error) {
    console.error("Error fetching test step defects:", error);
    res.status(500).json({ error: "Internal Server Error" });
  }
};

export const createManualTestCase = async (req: Request, res: Response) => {
  try {
    const {
      title,
      description,
      status,
      state,
      automationStatus,
      priority,
      testSuiteId,
      assignedTo,
      assignedToId, // Frontend sends this field name
      createdBy,
      owner,
      typeOfTestCase,
      preCondition,
      steps,
      expectedResult,
      actualResult,
      passFail,
      lastAccessedAt,
      attachments,
      tags,
    } = req.body;
    const projectId = req.headers["project-id"] as string;
    
    console.log('[createManualTestCase] Request received:', {
      projectId,
      createdBy,
      assignedTo,
      title,
      hasSteps: !!steps,
      stepsCount: steps?.length
    });
    
    if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
      res.status(400).json({ 
        success: false, 
        message: "Valid project-id header is required" 
      });
      return;
    }

    // Validate required fields
    if (!title) {
      res.status(400).json({ 
        success: false, 
        message: "Title is required" 
      });
      return;
    }

    if (!typeOfTestCase) {
      res.status(400).json({ 
        success: false, 
        message: "Type of test case is required" 
      });
      return;
    }

    if (!status) {
      res.status(400).json({ 
        success: false, 
        message: "Status is required" 
      });
      return;
    }

    // Use assignedToId if provided, otherwise use assignedTo (for backward compatibility)
    const assignedToValue = assignedToId || assignedTo;
    
    // Validate assignedTo if provided
    if (assignedToValue && !mongoose.Types.ObjectId.isValid(assignedToValue)) {
      res.status(400).json({ 
        success: false, 
        message: "Invalid assignedTo ID format" 
      });
      return;
    }

    // Validate createdBy - it's required
    if (!createdBy) {
      res.status(400).json({ 
        success: false, 
        message: "createdBy is required" 
      });
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(createdBy)) {
      res.status(400).json({ 
        success: false, 
        message: "Invalid createdBy ID format" 
      });
      return;
    }

    // Generate test case ID
    let testCaseId: string;
    try {
      console.log('[createManualTestCase] Generating test case ID for project:', projectId);
      testCaseId = await generateNextTestCaseId(projectId);
      console.log('[createManualTestCase] Generated test case ID:', testCaseId);
    } catch (error: any) {
      console.error('[createManualTestCase] Error generating test case ID:', error);
      console.error('[createManualTestCase] Error stack:', error.stack);
      console.error('[createManualTestCase] Error name:', error.name);
      res.status(500).json({ 
        success: false, 
        message: "Failed to generate test case ID",
        error: error.message || String(error),
        details: process.env.NODE_ENV === 'development' ? error.stack : undefined
      });
      return;
    }
    
    // Prepare test case data
    const testCaseData: any = {
      testCaseId,
      title,
      description: description || '',
      status: status || 'ToDo',
      state: state || 'new',
      automationStatus: automationStatus || 'NOT_AUTOMATED',
      priority: priority || 'medium',
      testSuiteId: testSuiteId && mongoose.Types.ObjectId.isValid(testSuiteId) 
        ? new mongoose.Types.ObjectId(testSuiteId) 
        : undefined,
      assignedTo: assignedToValue && mongoose.Types.ObjectId.isValid(assignedToValue) 
        ? new mongoose.Types.ObjectId(assignedToValue) 
        : undefined,
      createdBy: new mongoose.Types.ObjectId(createdBy),
      projectId: new mongoose.Types.ObjectId(projectId),
      typeOfTestCase: typeOfTestCase || '',
      preCondition: preCondition || '',
      steps: steps || [],
      expectedResult: expectedResult || [],
      actualResult: actualResult || [],
      passFail: passFail || '',
      isAiGenerated: false,
      isAssignedToSuites: false,
      sourceType: "manual",
      attachments: (() => {
        // Validate and normalize attachments - handle both formats:
        // 1. Backend format: { fileName, fileUrl }
        // 2. Frontend format: { name, url }
        if (!attachments) return [];
        if (!Array.isArray(attachments)) {
          console.warn('[createManualTestCase] Invalid attachments format (not an array), using empty array');
          return [];
        }
        // Normalize and filter attachments
        const validAttachments = attachments.map((attachment: any) => {
          if (!attachment || typeof attachment !== 'object') {
            return null;
          }
          
          // Normalize field names - support both formats
          const fileName = attachment.fileName || attachment.name;
          const fileUrl = attachment.fileUrl || attachment.url;
          
          // Validate required fields
          const hasFileName = fileName && typeof fileName === 'string' && fileName.trim() !== '';
          const hasFileUrl = fileUrl && typeof fileUrl === 'string' && fileUrl.trim() !== '';
          
          if (!hasFileName || !hasFileUrl) {
            console.warn('[createManualTestCase] Skipping invalid attachment (missing fileName/fileUrl or name/url):', attachment);
            return null;
          }
          
          // Return normalized attachment in backend format
          return {
            fileName: fileName.trim(),
            fileUrl: fileUrl.trim(),
            uploadedAt: attachment.uploadedAt || new Date(),
          };
        }).filter((att: any) => att !== null); // Remove null entries
        
        console.log(`[createManualTestCase] Processed ${validAttachments.length} valid attachment(s) out of ${attachments.length} total`);
        return validAttachments;
      })(),
      tags: tags || [],
      milestone: '', // Add milestone field with default empty string
    };

    // Add optional fields only if provided
    if (lastAccessedAt) {
      testCaseData.lastAccessedAt = lastAccessedAt;
    }

    console.log('Creating test case with data:', {
      testCaseId,
      title,
      status,
      typeOfTestCase,
      createdBy,
      projectId,
      hasAssignedTo: !!assignedToValue,
      stepsCount: testCaseData.steps.length,
      testCaseDataKeys: Object.keys(testCaseData)
    });

    // Verify user exists before creating (to get better error message)
    try {
      const userExists = await User.exists({ _id: createdBy });
      if (!userExists) {
        res.status(400).json({ 
          success: false, 
          message: `Invalid User ID. No user found with ID: ${createdBy}` 
        });
        return;
      }
    } catch (userCheckError: any) {
      console.error('Error checking user existence:', userCheckError);
      // Continue anyway - let Mongoose validation handle it
    }

    const testCase = await TestCaseModel.create(testCaseData);

    res.status(201).json({ success: true, data: testCase });
  } catch (error: any) {
    console.error('Error creating manual test case:', error);
    console.error('Error details:', {
      name: error.name,
      message: error.message,
      stack: error.stack,
      errors: error.errors
    });
    
    // Handle Mongoose validation errors
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors || {}).map((err: any) => err.message);
      res.status(400).json({ 
        success: false, 
        message: "Validation error",
        errors: validationErrors
      });
      return;
    }

    // Handle duplicate key errors
    if (error.code === 11000) {
      res.status(400).json({ 
        success: false, 
        message: "Duplicate test case ID",
        error: error.message
      });
      return;
    }

    res.status(500).json({ 
      success: false, 
      message: error.message || 'Internal server error',
      error: process.env.NODE_ENV === 'development' ? error.stack : undefined
    });
  }
};

interface TestCaseImport {
  title: string;
  description?: string;
  preCondition?: string;
  preconditions?: string;
  'pre-condition'?: string;
  'Pre-Condition'?: string;
  'Pre-condition'?: string;
  steps?: Array<{ stepDescription: string; expectedResult?: string }>;
  expectedResult?: string;
  actualResult?: string;
  typeOfTestCase: string;
  status: string;
  sourceType?: string;
  priority?: string;
  isAiGenerated?: boolean;
  [key: string]: any; // Allow additional properties from Excel imports
}

export const importTestCases = async (req: Request, res: Response) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  
  try {
    const { testCases, userId } = req.body;
    const projectId = req.headers["project-id"] as string;

    console.log('Starting test case import', { testCasesCount: testCases?.length, userId, projectId });
    
    // Debug: Log first test case to see what fields are being sent
    if (testCases && testCases.length > 0) {
      console.log('Sample test case from frontend:', JSON.stringify(testCases[0], null, 2));
      console.log('Sample test case keys:', Object.keys(testCases[0]));
    }

    // Input validation
    if (!Array.isArray(testCases) || testCases.length === 0) {
      console.error('Import failed: No test cases provided');
      return res.status(400).json({ 
        success: false,
        message: "Test case list is empty or invalid.",
        details: "Expected an array of test cases"
      });
    }

    if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
      console.error('Import failed: Invalid project ID', { projectId });
      return res.status(400).json({ 
        success: false,
        message: "Valid projectId is required in header.",
        details: `Invalid projectId: ${projectId}`
      });
    }

    if (!userId || !mongoose.Types.ObjectId.isValid(userId)) {
      console.error('Import failed: Invalid user ID', { userId });
      return res.status(400).json({ 
        success: false,
        message: "Valid userId is required in request body.",
        details: `Invalid userId: ${userId}`
      });
    }

    // Validate each test case
    const invalidTestCases = testCases.filter(tc => !tc.title || !tc.typeOfTestCase || !tc.status);
    if (invalidTestCases.length > 0) {
      console.error('Import failed: Invalid test case data', { invalidCount: invalidTestCases.length });
      return res.status(400).json({
        success: false,
        message: `${invalidTestCases.length} test cases are missing required fields.`,
        details: "Each test case must have title, typeOfTestCase, and status"
      });
    }

    // Generate test case IDs
    const testCaseIds = await generateNextTestCaseIds(projectId, testCases.length);
    console.log(`Generated ${testCaseIds.length} test case IDs`);

    // Helper function to sanitize actualResult - remove placeholder values
    const sanitizeActualResult = (value: string | undefined): string => {
      if (!value) return '';
      const placeholderPatterns = [
        /^same\s*as\s*expected$/i,
        /^to\s*be\s*filled/i,
        /^not\s*executed/i,
        /^pending/i,
        /^n\/a$/i,
        /^-$/,
        /^\.$/,
      ];
      const trimmedValue = value.trim();
      if (placeholderPatterns.some(pattern => pattern.test(trimmedValue))) {
        return '';
      }
      return trimmedValue;
    };

    // Prepare test cases for insertion
    const testCasesToInsert = testCases.map((tc: TestCaseImport, index: number) => {
      const steps = (tc.steps || []).map(step => ({
        stepDescription: step.stepDescription || '',
        expectedResult: step.expectedResult || ''
      }));

      // Preserve exact values from Excel - no trimming or transformation
      const title = tc.title ? String(tc.title) : '';
      
      // Check all possible field name variations for preCondition
      // Use type assertion to access properties that may come from Excel with different naming
      const tcAny = tc as any;
      const preCondition = tc.preCondition 
        ? String(tc.preCondition) 
        : (tcAny.preconditions 
          ? String(tcAny.preconditions) 
          : (tcAny['pre-condition'] 
            ? String(tcAny['pre-condition']) 
            : (tcAny['Pre-Condition'] 
              ? String(tcAny['Pre-Condition']) 
              : (tcAny['Pre-condition'] 
                ? String(tcAny['Pre-condition']) 
                : ''))));

      // Debug logging for preCondition
      if (index < 3) { // Log first 3 test cases for debugging
        console.log(`[Import] Test Case ${index + 1} - Title: "${title}", PreCondition: "${preCondition}"`);
        console.log(`[Import] Raw tc object keys:`, Object.keys(tc));
        console.log(`[Import] Raw tc.preCondition:`, tc.preCondition);
        console.log(`[Import] Raw tc.preconditions:`, tcAny.preconditions);
        console.log(`[Import] Raw tc['pre-condition']:`, tcAny['pre-condition']);
        console.log(`[Import] Raw tc['Pre-Condition']:`, tcAny['Pre-Condition']);
      }

      // Set default values for required fields
      return {
        testCaseId: testCaseIds[index],
        title: title, // Preserve exact title from Excel
        description: tc.description ? String(tc.description) : '',
        preCondition: preCondition, // Preserve exact preCondition from Excel
        steps,
        expectedResult: tc.expectedResult || '',
        actualResult: sanitizeActualResult(tc.actualResult),
        typeOfTestCase: tc.typeOfTestCase,
        status: tc.status,
        sourceType: tc.sourceType || 'manual',
        isAiGenerated: tc.isAiGenerated || false,
        priority: tc.priority || 'medium',
        createdBy: new mongoose.Types.ObjectId(userId),
        projectId: new mongoose.Types.ObjectId(projectId),
        createdAt: new Date(),
        updatedAt: new Date()
      };
    });

    // Insert in batches to handle large imports
    const BATCH_SIZE = 100;
    let insertedCount = 0;
    
    // Debug: Log first test case being inserted to verify preCondition is included
    if (testCasesToInsert.length > 0) {
      console.log('🔍 First test case being inserted:', JSON.stringify({
        testCaseId: testCasesToInsert[0].testCaseId,
        title: testCasesToInsert[0].title,
        preCondition: testCasesToInsert[0].preCondition,
        description: testCasesToInsert[0].description
      }, null, 2));
    }
    
    for (let i = 0; i < testCasesToInsert.length; i += BATCH_SIZE) {
      const batch = testCasesToInsert.slice(i, i + BATCH_SIZE);
      await TestCaseModel.insertMany(batch, { session });
      insertedCount += batch.length;
      console.log(`Inserted batch ${i / BATCH_SIZE + 1}, total: ${insertedCount}`);
    }

    await session.commitTransaction();
    console.log(`Successfully imported ${insertedCount} test cases`);
    
    res.status(201).json({
      success: true,
      message: `${insertedCount} test cases imported successfully.`,
      count: insertedCount
    });
    
  } catch (error: any) {
    await session.abortTransaction();
    
    console.error('Error importing test cases:', {
      error: error.message,
      stack: error.stack,
      name: error.name
    });
    
    res.status(500).json({
      success: false,
      message: "Failed to import test cases.",
      error: process.env.NODE_ENV === 'development' ? error.message : 'Internal server error',
      ...(process.env.NODE_ENV === 'development' && { stack: error.stack })
    });
  } finally {
    session.endSession();
  }
};

export const importTestCasesV2 = async (req: Request, res: Response) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { jsonUrl, userId, sourceType, batchSize = 300 } = req.body;
    const projectId = req.headers["project-id"] as string;

    // Validate source
    // const allowedSources = ['xlsx', 'xls', 'csv'];
    // if (!allowedSources.includes(source)) {
    //     res.status(400).json({ message: `Invalid source. Allowed values are: ${allowedSources.join(', ')}` }); return;
    // }

    if (!jsonUrl || !userId) {
      res
        .status(400)
        .json({ message: "jsonUrl and userId are required in body." });
      return;
    }

    if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
      res
        .status(400)
        .json({ message: "Valid projectId is required in header." });
      return;
    }

    const response = await axios.get(jsonUrl, { responseType: "stream" });
    const pipeline = response.data.pipe(parser()).pipe(streamArray());

    let buffer: any[] = [];
    let totalImported = 0;
    let testCaseCounter = 0;

    const objectIdUser = new mongoose.Types.ObjectId(userId);
    const objectIdProject = new mongoose.Types.ObjectId(projectId);

    const allTestCases: any[] = [];

    for await (const { value: tc } of pipeline) {
      allTestCases.push(tc);
    }

    if (allTestCases.length === 0) {
      res
        .status(400)
        .json({ message: "Test case list is empty in the JSON file." });
      return;
    }

    const testCaseIds = await generateNextTestCaseIds(
      projectId,
      allTestCases.length
    );

    // Helper function to sanitize actualResult - remove placeholder values
    const sanitizeActualResult = (value: string | undefined): string => {
      if (!value) return '';
      const placeholderPatterns = [
        /^same\s*as\s*expected$/i,
        /^to\s*be\s*filled/i,
        /^not\s*executed/i,
        /^pending/i,
        /^n\/a$/i,
        /^-$/,
        /^\.$/,
      ];
      const trimmedValue = String(value).trim();
      if (placeholderPatterns.some(pattern => pattern.test(trimmedValue))) {
        return '';
      }
      return trimmedValue;
    };

    for (const tc of allTestCases) {
      const steps = Array.isArray(tc.steps)
        ? tc.steps.map((step: any) => ({
            stepDescription: step.stepDescription || "",
            stepStatus: "skipped",
          }))
        : typeof tc.steps === "string"
        ? tc.steps
            .split("\n")
            .map((line: string) => line.trim())
            .filter((line: string) => line)
            .map((line: string) => {
              const stepText = line.replace(/^\d+\.\s*/, "");
              return {
                stepDescription: stepText,
                stepStatus: "skipped",
              };
            })
        : [];

      const createdAt = new Date(Date.now() + testCaseCounter); // unique but ordered
      
      // Preserve exact values from Excel - no trimming or transformation
      const title = tc.title ? String(tc.title) : '';
      
      // Check all possible field name variations for preCondition (frontend sends as 'preconditions')
      const preCondition = tc.preconditions 
        ? String(tc.preconditions) 
        : (tc.preCondition 
          ? String(tc.preCondition) 
          : (tc['pre-condition'] 
            ? String(tc['pre-condition']) 
            : (tc['Pre-Condition'] 
              ? String(tc['Pre-Condition']) 
              : (tc['Pre-condition'] 
                ? String(tc['Pre-condition']) 
                : ''))));

      // Debug logging for first few test cases
      if (testCaseCounter < 3) {
        console.log(`[ImportV2] Test Case ${testCaseCounter + 1}:`);
        console.log(`  - Title: "${title}"`);
        console.log(`  - PreCondition: "${preCondition}"`);
        console.log(`  - Available keys:`, Object.keys(tc));
        console.log(`  - tc.preconditions:`, tc.preconditions);
        console.log(`  - tc.preCondition:`, tc.preCondition);
      }
      
      buffer.push({
        insertOne: {
          document: {
            testCaseId: testCaseIds[testCaseCounter],
            title: title, // Preserve exact title from Excel
            description: tc.description ? String(tc.description) : '',
            preCondition: preCondition, // Preserve exact preCondition from Excel
            steps,
            expectedResult: tc.expectedResult ? String(tc.expectedResult) : '',
            actualResult: tc.actualResult ? String(tc.actualResult) : '',
            typeOfTestCase: tc.typeOfTestCase,
            status: "ToDo",
            sourceType,
            isAiGenerated: false,
            priority: tc.priority?.toLowerCase(),
            createdBy: objectIdUser,
            projectId: objectIdProject,
            createdAt,
            updatedAt: createdAt,
          },
        },
      });

      testCaseCounter++;

      // If buffer is full, insert batch
      if (buffer.length >= batchSize) {
        await TestCaseModel.bulkWrite(buffer, { session });
        totalImported += buffer.length;
        buffer = [];
      }
    }

    // Insert any remaining docs
    if (buffer.length > 0) {
      await TestCaseModel.bulkWrite(buffer, { session });
      totalImported += buffer.length;
    }

    await session.commitTransaction();
    session.endSession();

    res.status(201).json({
      message: `${totalImported} test cases imported successfully in batches.`,
    });
  } catch (error: any) {
    await session.abortTransaction();
    session.endSession();

    console.error("Batch insert error:", error);
    res.status(500).json({
      message: "Failed to import test cases in batches.",
      error: error.message,
    });
  }
};

function chunkArray<T>(array: T[], size: number): T[][] {
  const result: T[][] = [];
  for (let i = 0; i < array.length; i += size) {
    result.push(array.slice(i, i + size));
  }
  return result;
}

export const importTestCasesWithStream = async (
  req: Request,
  res: Response
) => {
  const { jsonUrl, userId } = req.body;
  const projectId = req.headers["project-id"] as string;

  if (!jsonUrl || !userId) {
    return res
      .status(400)
      .json({ message: "jsonUrl and userId are required in body." });
  }

  if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
    return res
      .status(400)
      .json({ message: "Valid projectId is required in header." });
  }
  const BATCH_SIZE = 100;

  const session = await mongoose.startSession();
  try {
    const response = await axios.get(jsonUrl);
    const testCases = response.data.testCases;

    if (!Array.isArray(testCases) || testCases.length === 0) {
      return res
        .status(400)
        .json({ message: "Test case list is empty or invalid in JSON file." });
    }

    const testCaseIds = await generateNextTestCaseIds(
      projectId,
      testCases.length
    );

    // Helper function to sanitize actualResult - remove placeholder values
    const sanitizeActualResult = (value: string | undefined): string => {
      if (!value) return '';
      const placeholderPatterns = [
        /^same\s*as\s*expected$/i,
        /^to\s*be\s*filled/i,
        /^not\s*executed/i,
        /^pending/i,
        /^n\/a$/i,
        /^-$/,
        /^\.$/,
      ];
      const trimmedValue = String(value).trim();
      if (placeholderPatterns.some(pattern => pattern.test(trimmedValue))) {
        return '';
      }
      return trimmedValue;
    };

    const testCasesToInsert = testCases.map((tc, index) => {
      const steps = (tc.steps || []).map((step: any) => ({
        stepDescription: step.stepDescription,
      }));

      // Preserve exact values from Excel - no trimming or transformation
      const title = tc.title ? String(tc.title) : '';
      const preCondition = tc.preCondition 
        ? String(tc.preCondition) 
        : (tc.preconditions 
          ? String(tc.preconditions) 
          : (tc['pre-condition'] 
            ? String(tc['pre-condition']) 
            : (tc['Pre-Condition'] 
              ? String(tc['Pre-Condition']) 
              : '')));

      return {
        testCaseId: testCaseIds[index],
        title: title, // Preserve exact title from Excel
        description: tc.description ? String(tc.description) : '',
        preCondition: preCondition, // Preserve exact preCondition from Excel
        steps,
        expectedResult: tc.expectedResult ? String(tc.expectedResult) : '',
        actualResult: tc.actualResult ? String(tc.actualResult) : '',
        typeOfTestCase: tc.typeOfTestCase,
        status: tc.status,
        sourceType: tc.sourceType,
        isAiGenerated: tc.isAiGenerated,
        priority: tc.priority,
        createdBy: new mongoose.Types.ObjectId(userId),
        projectId: new mongoose.Types.ObjectId(projectId),
      };
    });

    const chunks = chunkArray(testCasesToInsert, BATCH_SIZE);

    await session.withTransaction(async () => {
      for (const chunk of chunks) {
        const ops = chunk.map((tc) => ({ insertOne: { document: tc } }));
        try {
          await TestCaseModel.bulkWrite(ops, { ordered: true, session });
        } catch (err: any) {
          console.error("❌ Batch insert failed. Rolling back...", err.message);
          throw err; // triggers rollback
        }
      }
    });

    await session.endSession();

    return res.status(201).json({
      message: "All test cases imported successfully.",
      totalInserted: testCasesToInsert.length,
    });
  } catch (error: any) {
    await session.abortTransaction();
    await session.endSession();

    console.error("❌ Transaction aborted:", error.message);

    return res.status(500).json({
      message: "Import failed. Transaction rolled back.",
      error: error.message,
    });
  }
};
