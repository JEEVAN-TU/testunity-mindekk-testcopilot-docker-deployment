import { Request, Response } from 'express';
import TestRunModel from '../../models/testRun.model';
import {TestSuiteModel} from '../../models/testSuits.model';
import {TestCaseModel} from '../../models/testCases.model';
import {TestCaseUnderTestRunSchemaModel} from '../../models/testCasesUnderTestRun.model';
import {TestStepsDefectModel} from '../../models/testCaseStepsDefect.model';
import TestPlanModel from '../../models/testPlan.model';
import mongoose, { Types } from 'mongoose';

const generateNextTestRunId = async (projectId: string) => {
  try {
  const latestTestRun = await TestRunModel.findOne({
      projectId,
      testRunId: { $regex: /^TR\d+$/ }
    })
      .sort({ createdAt: -1 })
      .lean();

    if (!latestTestRun || !latestTestRun.testRunId) {
      return 'TR001'; // Start from TR001 if none exists
    }

    const match = latestTestRun.testRunId.match(/^TR(\d+)$/);
    const nextNumber = match ? parseInt(match[1], 10) + 1 : 1;
    const padded = nextNumber.toString().padStart(3, '0');

    return `TR${padded}`;
  } catch (error) {
    throw new Error(`Database Error: ${(error as Error).message}`);
  }
};

export const createTestRun = async (req: Request, res: Response) => {
   try {
    const {
      title,
      createdBy,
      assignedTo,
      assignToTestPlanId ,
      description,
      configurations,
      typeOfRun,
      state,
      status,
      tag,
      bugTrackingTool,
      testSuites = []
    } = req.body;
      const projectId = req.headers['project-id'] as string;
      if (!projectId) {
      res.status(400).json({
        message: 'Project ID is missing in headers.',
        error: 'Missing project-id header.'
      }); return;
      }

     // Transform testSuites from request format to schema format
    const mappedSuites = testSuites.map((suite: any) => ({
      suiteId: suite.testSuiteId,
      testCases: suite.selectedTestCaseIds.map((id: any) => ({
        testCaseId: id,
        status: 'new'
      }))
    }));
    // Step 1: Create the test run document
    const testRun = await TestRunModel.create({
      projectId: new Types.ObjectId(projectId as string),
      title,
      testRunId: await generateNextTestRunId(projectId),
      createdBy,
      assignedTo,
      testPlanId: assignToTestPlanId,
      description,
      configurations,
      typeOfRun,
      state,
      status,
      tags: tag,
      bugTrackingTool,
      testSuites: mappedSuites
    });
    // Step 2: For each test suite, fetch and copy test cases
    for (const suite of testSuites) {
      const { testSuiteId, selectedTestCaseIds } = suite;

      const testCases = await TestCaseModel.find({
        _id: { $in: selectedTestCaseIds },
      });

      const testCasesToInsert = testCases.map((testCase) => {
        const structuredSteps = (testCase.steps || []).map((step) => ({
          stepDescription: step,
          // expectedResult: "", // Optional: Map from testCase.expectedResult
          // actualResult: "",
          // status: "notExecuted",
        }));

         // Create testStepsDetails from each step
        const testStepsDetails = (testCase.steps || []).map((step) => ({
          stepId: step._id,
          stepStatus: step.stepStatus,
          // defectId: step?.defect?._id || null, // fallback if no defect
        }));

        return {
          testCaseId: testCase.testCaseId,
          globalTestCaseId: testCase._id,
          testSuiteId,
          testRunModelId: testRun._id,
          projectId,
          testPlanId: assignToTestPlanId  ,
          // title: testCase.title,
          // description: testCase.description,
          // status: testCase.status,
          priority: testCase.priority,
          // typeOfTestCase: testCase.typeOfTestCase,
          // preConditions: testCase.preCondition,
          // steps: structuredSteps,
          // testStepsDetails,
          // expectedResult: (testCase.expectedResult || []).join('\n'),
          // actualResultSummary: "",
          tags: [],
          owner: createdBy,
          attachedFiles: [],
          defectDetails: {},
        };
      });
      // 4. Insert into TestCasesUnderTestRun collection
      await TestCaseUnderTestRunSchemaModel.insertMany(testCasesToInsert);
    }
    res.status(200).json({
      success: true,
      message: 'Test run created and test cases assigned successfully.',
      testRunId: testRun._id
    });
  } catch (error: any) {
    console.error('Error creating test run:', error);
    res.status(500).json({
      message: 'Failed to create test run.',
      error: error.message
    });
  }
};

export const getTestRun = async (req: Request, res: Response) => {
  try {
    const {
      id,
      createdById,
      assignedToId,
      status,
      state,
      typeOfRun,
      search,
      createdWithin,
      page = 1,
      limit = 10,
    } = req.query;
    const projectId = req.headers['project-id'] as string;

    if(!projectId || projectId === undefined){
      res.status(200).json({
      message: 'no project selected'
    }); return;
    }

    const query: any = {};

    if (id && mongoose.Types.ObjectId.isValid(id.toString())) query._id = id;
    if (projectId && mongoose.Types.ObjectId.isValid(projectId.toString())) query.projectId = projectId;
    if (createdById && mongoose.Types.ObjectId.isValid(createdById.toString())) query.createdBy = createdById;
    if (assignedToId && mongoose.Types.ObjectId.isValid(assignedToId.toString())) query.assignedTo = assignedToId;
    // Handle multiple status values
    if (status) {
  query.status = Array.isArray(status) 
    ? { $in: status } 
    : status;
}
if (state) {
  // Handle "active" as a special case - show all runs that are not closed
  if (state === 'active') {
    query.state = { $ne: 'closed' };
  } else {
    query.state = state;
  }
}
// Handle multiple typeOfRun values
if (typeOfRun) {
  query.typeOfRun = Array.isArray(typeOfRun)
    ? { $in: typeOfRun }
    : typeOfRun;
}
    if (search) {
      const searchQuery = search.toString().trim();
      if (searchQuery) {
        query.$or = [ 
              { title: { $regex: searchQuery, $options: "i" } }, // Case-insensitive
              { testRunId: { $regex: searchQuery, $options: "i" } },
          ];
      }
    }

    if (createdWithin) {
      const now = new Date();
      let fromDate = new Date(now);

      if (createdWithin === '24h') {
        fromDate.setHours(now.getHours() - 24);
      } else if (createdWithin === '7d') {
        fromDate.setDate(now.getDate() - 7);
      } else if (createdWithin === '14d') {
        fromDate.setDate(now.getDate() - 14);
      } else if (createdWithin === '30d') {
        fromDate.setDate(now.getDate() - 30);
      }

      query.createdAt = { $gte: fromDate };
    }

    const pageNumber = parseInt(page as string) || 1;
    const pageSize = parseInt(limit as string) || 10;
    const skip = (pageNumber - 1) * pageSize;

    const testRuns = await TestRunModel.find(query)
      .populate({
        path: 'testSuites.suiteId',
        model: 'TestSuite',
        select: '_id title' 
      })
      .populate({
        path: 'testSuites.testCases.testCaseId',
        model: 'TestCases',
        select: '_id, title testCaseId'
      })
      // .populate('assignedTo') // optional: populate user info
      .populate({
        path: 'assignedTo',
        model: 'User',
        select: 'name'
      })
      .populate({
        path: 'createdBy',
        model: 'User',
        select: 'name'
      })
      .populate({
        path: 'testPlanId',
        model: 'TestPlan',
        select: 'testPlanId title'
      })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(pageSize)
      .lean();
    const total = await TestRunModel.countDocuments(query);

    // Add test case count to each test run
    // const enrichedTestRuns = testRuns.map((testRun) => {
    //   const testCaseCount = testRun.testSuites?.reduce((suiteAcc: number, suite: any) => {
    //     return suiteAcc + (suite.testCases?.length || 0);
    //   }, 0) || 0;
      
    //   return {
    //     ...testRun,
    //     testCaseCount
    //   };
    // });
      // Fetch test case counts grouped by testRunModelId
    const testCaseStats = await TestCaseUnderTestRunSchemaModel.aggregate([
      {
        $match: {
          testRunModelId: { $in: testRuns.map(run => run._id) }
        }
      },
      {
        $group: {
          _id: '$testRunModelId',
          total: { $sum: 1 },
          tested: {
            $sum: {
              $cond: [{ $ne: ['$status', 'untested'] }, 1, 0]
            }
          }
        }
      }
    ]);

    const testRunStatsMap = new Map<string, { total: number; tested: number }>();
    testCaseStats.forEach(stat => {
      testRunStatsMap.set(stat._id.toString(), {
        total: stat.total,
        tested: stat.tested
      });
    });

    const enrichedTestRuns = testRuns.map(testRun => {
      const stats = testRunStatsMap.get(testRun._id.toString()) || { total: 0, tested: 0 };
      const progress = stats.total > 0 ? stats.tested / stats.total : 0;
      return {
        ...testRun,
        testCaseCount: stats.total,
        testCaseTestedCount: stats.tested,
        progress: Math.round(progress * 100)
      };
    });

    // Calculate total number of test cases across all test runs
    const totalTestCases = enrichedTestRuns.reduce((acc: number, testRun) => {
      return acc + testRun.testCaseCount;
    }, 0);

    res.status(200).json({
      total,
      currentPage: pageNumber,
      totalPages: Math.ceil(total / pageSize),
      totalTestCases,
      data: enrichedTestRuns,
    }); return;
  } catch (error) {
    console.error('Error fetching test runs:', error);
    res.status(500).json({ message: 'Internal Server Error' }); return;
  }
};

export const updateTestRun = async (req: Request, res: Response) => {
  try {
    const { testRunId } = req.params; // TestRun ID
    const {
      title,
      createdBy,
      assignedTo,
      description,
      configurations = [],
      typeOfRun = [],
      tag,
      bugTrackingTool = '',
      state = 'new',
      status = 'new',
      assignToTestPlanId,
      testSuites = [],
      progress = 0
    } = req.body;

    const projectId = req.headers['project-id'] as any;

    console.log('[updateTestRun] Request received:', {
      testRunId,
      projectId,
      testSuitesCount: testSuites?.length,
      testSuites: testSuites?.map((s: any) => ({
        testSuiteId: s.testSuiteId,
        selectedTestCaseIdsCount: s.selectedTestCaseIds?.length,
        hasSelectedTestCaseIds: !!s.selectedTestCaseIds
      }))
    });

    const existing = await TestRunModel.findById(testRunId);
    if (!existing) {
      res.status(404).json({ message: 'Test run not found' }); return
    }

    // Map testSuites into schema-compatible structure with validation
    // Only process testSuites if they are provided and not empty
    // If testSuites is empty or not provided, preserve existing test suites
    let mappedSuites: any[] | undefined = undefined;
    if (testSuites && Array.isArray(testSuites) && testSuites.length > 0) {
      mappedSuites = testSuites
        .filter((suite: any) => {
          // Only process suites that have a valid testSuiteId
          return suite && suite.testSuiteId && mongoose.Types.ObjectId.isValid(suite.testSuiteId);
        })
        .map((suite: any) => {
          // Handle selectedTestCaseIds - it might be undefined or not an array
          const selectedIds = Array.isArray(suite.selectedTestCaseIds) 
            ? suite.selectedTestCaseIds.filter((id: any) => id && mongoose.Types.ObjectId.isValid(id))
            : [];
          
          return {
            suiteId: suite.testSuiteId,
            testCases: selectedIds.map((id: any) => ({
              testCaseId: id,
              status: 'new'
            }))
          };
        });
      
      // Only update if we have valid mapped suites
      if (mappedSuites.length === 0) {
        mappedSuites = undefined; // Don't update if all suites were filtered out
      }
    }

    // Update TestRun fields - only update fields that are provided and valid
    if (title !== undefined && title !== null) existing.title = title;
    if (createdBy !== undefined && createdBy !== null && mongoose.Types.ObjectId.isValid(createdBy)) {
      existing.createdBy = createdBy;
    }
    if (assignedTo !== undefined && assignedTo !== null && mongoose.Types.ObjectId.isValid(assignedTo)) {
      existing.assignedTo = assignedTo;
    }
    if (description !== undefined) existing.description = description;
    if (configurations !== undefined) existing.configurations = configurations;
    if (typeOfRun !== undefined) existing.typeOfRun = typeOfRun;
    if (tag !== undefined) existing.tags = tag;
    if (bugTrackingTool !== undefined) existing.bugTrackingTool = bugTrackingTool;
    if (state !== undefined) {
      // Validate state enum value
      const validStates = ['active', 'new', 'closed', 'completed'];
      if (validStates.includes(state)) {
        existing.state = state;
      } else {
        console.warn('[updateTestRun] Invalid state value:', state, 'keeping existing:', existing.state);
      }
    }
    if (status !== undefined && status !== null) {
      // Validate status enum value - note: schema expects specific enum values
      const validStatuses = ['passed', 'failed', 'blocked', 'retest', 'skipped', 'reOpened', 'untested', 'new'];
      // Handle both 'New' (capital N - schema default) and 'new' (lowercase)
      const normalizedStatus = (status === 'New' || status === 'new') ? 'new' : status;
      if (validStatuses.includes(normalizedStatus)) {
        existing.status = normalizedStatus;
      } else {
        console.warn('[updateTestRun] Invalid status value:', status, 'valid values:', validStatuses, 'keeping existing:', existing.status);
        // Don't update if invalid - keep existing value to avoid validation error
      }
    }
    // Handle testPlanId update
    // Note: Mongoose schema has async validator that checks if test plan exists
    if (assignToTestPlanId !== undefined) {
      // If explicitly set to null/empty string, clear the test plan assignment
      if (assignToTestPlanId === null || assignToTestPlanId === '' || assignToTestPlanId === 'null') {
        // Schema validator will run, but we can try to set to undefined
        // However, if validator doesn't allow null, we'll get an error
        // For now, keep existing value if user tries to clear
        console.log('[updateTestRun] Attempting to clear testPlanId, keeping existing:', existing.testPlanId);
        // Don't update - keep existing value to avoid validation issues
      } else if (mongoose.Types.ObjectId.isValid(assignToTestPlanId)) {
        // Check if test plan exists before setting (to avoid validation error)
        const testPlanExists = await TestPlanModel.exists({ _id: assignToTestPlanId });
        if (testPlanExists) {
          existing.testPlanId = assignToTestPlanId;
          console.log('[updateTestRun] Test plan validated and set:', assignToTestPlanId);
        } else {
          console.warn('[updateTestRun] Test plan does not exist:', assignToTestPlanId);
          // Return error to user
          res.status(400).json({
            success: false,
            message: `The selected test plan does not exist. Please select a valid test plan.`,
            error: 'Invalid test plan id',
            testPlanId: assignToTestPlanId
          });
          return;
        }
      } else {
        console.warn('[updateTestRun] Invalid testPlanId format:', assignToTestPlanId);
        res.status(400).json({
          success: false,
          message: `Invalid test plan ID format.`,
          error: 'Invalid test plan id format'
        });
        return;
      }
    }
    // If assignToTestPlanId is undefined, we don't update it (keep existing value)
    // However, we should validate the existing testPlanId to ensure it's still valid
    if (assignToTestPlanId === undefined && existing.testPlanId) {
      const existingTestPlanValid = await TestPlanModel.exists({ _id: existing.testPlanId });
      if (!existingTestPlanValid) {
        console.warn('[updateTestRun] Existing testPlanId is invalid, clearing it:', existing.testPlanId);
        // Clear invalid test plan ID to avoid validation error
        existing.testPlanId = null;
      }
    }
    
    if (progress !== undefined) existing.progress = progress;
    // Only update testSuites if explicitly provided and not empty
    // This preserves existing test suites when only other fields (like state) are being updated
    if (mappedSuites !== undefined && mappedSuites.length > 0) {
      console.log('[updateTestRun] Updating testSuites:', {
        existingCount: existing.testSuites?.length || 0,
        newCount: mappedSuites.length
      });
      existing.testSuites = mappedSuites;
    } else if (testSuites !== undefined) {
      // If testSuites was explicitly provided but is empty, log it but don't update
      console.log('[updateTestRun] testSuites provided but empty, preserving existing test suites');
    }
    // Only update projectId if valid, otherwise keep existing
    if (projectId !== undefined && projectId !== null && mongoose.Types.ObjectId.isValid(projectId)) {
      existing.projectId = projectId;
    }

    console.log('[updateTestRun] About to save test run with data:', {
      title: existing.title,
      state: existing.state,
      status: existing.status,
      testPlanId: existing.testPlanId,
      testSuitesCount: existing.testSuites?.length,
      projectId: existing.projectId,
      assignedTo: existing.assignedTo,
      createdBy: existing.createdBy,
      typeOfRun: existing.typeOfRun,
      tags: existing.tags
    });

    let updated;
    try {
      updated = await existing.save();
      console.log('[updateTestRun] Test run saved successfully:', updated._id);
    } catch (saveError: any) {
      console.error('[updateTestRun] Error during save:', saveError);
      console.error('[updateTestRun] Save error details:', {
        name: saveError.name,
        message: saveError.message,
        errors: saveError.errors,
        stack: saveError.stack
      });
      throw saveError; // Re-throw to be caught by outer catch
    }

    // 🔁 Loop through all test cases from the payload
    for (const suite of testSuites) {
      const { testSuiteId, selectedTestCaseIds } = suite;

      // Skip if no test cases selected for this suite
      if (!Array.isArray(selectedTestCaseIds) || selectedTestCaseIds.length === 0) {
        continue;
      }

      for (const testCaseId of selectedTestCaseIds) {
        const existingTestCase = await TestCaseModel.findOne({ _id: testCaseId });

        if (!existingTestCase) continue;

        const alreadyExists = await TestCaseUnderTestRunSchemaModel.findOne({
          globalTestCaseId: existingTestCase._id,
          testRunModelId: testRunId
        });

        if (alreadyExists) continue;

        const newTestCaseUnderRun = new TestCaseUnderTestRunSchemaModel({
          testCaseId: existingTestCase.testCaseId,
          globalTestCaseId: existingTestCase._id,
          testRunModelId: testRunId,
          testSuiteId,
          projectId: existingTestCase.projectId,
          title: existingTestCase.title,
          description: existingTestCase.description,
          status: 'untested',
          priority: existingTestCase.priority,
          typeOfTestCase: existingTestCase.typeOfTestCase,
          testAutomationStatus: existingTestCase.automationStatus === 'AUTOMATED',
          tags: existingTestCase.tags,
          owner: existingTestCase.createdBy,
          assignedTo: existingTestCase.assignedTo,
          preConditions: existingTestCase.preCondition,
          // testStepsDetails: existingTestCase.steps?.map((step: any) => ({
          //   stepDescription: step.stepDescription,
          //   expectedResult: step.expectedResult,
          //   actualResult: '',
          //   stepStatus: 'skipped',
          //   defect: null
          // })) || [],
          expectedResult: existingTestCase.expectedResult?.join(', ') || '',
          actualResultSummary: '',
          attachedFiles: [] // If you want to migrate attachments, do it here
        });

        await newTestCaseUnderRun.save();
      }
    }
    // Step 1: Collect all allowed globalTestCaseIds
    const allowedGlobalIds = testSuites
      .filter((suite: any) => Array.isArray(suite.selectedTestCaseIds) && suite.selectedTestCaseIds.length > 0)
      .flatMap((suite: any) =>
        suite.selectedTestCaseIds.map((testCaseId: string) => testCaseId)
      );

    // Step 2: Delete entries NOT in the allowed list for the current test run
    await TestCaseUnderTestRunSchemaModel.deleteMany({
    testRunModelId: testRunId,
    globalTestCaseId: { $nin: allowedGlobalIds }
    });

    res.status(200).json({
      success: true,
      message: 'Test run updated and test cases mapped under run',
      data: updated
    });
  } catch (error: any) {
    console.error('[updateTestRun] Error updating test run:', error);
    console.error('[updateTestRun] Error details:', {
      name: error.name,
      message: error.message,
      stack: error.stack,
      errors: error.errors
    });
    
    // Handle Mongoose validation errors
    if (error.name === 'ValidationError') {
      const validationErrors = Object.entries(error.errors || {}).map(([field, err]: [string, any]) => ({
        field,
        message: err.message,
        value: err.value
      }));
      console.error('[updateTestRun] Validation errors:', validationErrors);
      res.status(400).json({ 
        success: false,
        message: "Validation error",
        errors: validationErrors.map(e => e.message),
        details: validationErrors
      });
      return;
    }

    // Handle duplicate key errors
    if (error.code === 11000) {
      res.status(400).json({ 
        success: false,
        message: "Duplicate entry",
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

// Delete test run by ID
export const deleteTestRun = async (req: Request, res: Response) => {
    try {
        const { projectId } = req.query;
        const { testRunId } = req.params;
        // Check if any TestPlan references this testRun
        const isAssigned = await TestPlanModel.exists({ testRuns: testRunId });

        if (isAssigned) {
        res.status(400).json({
        message: 'Cannot delete: Test Run is assigned to a Test Plan',
        }); return
        }
    
        const deletedTestRun = await TestRunModel.findByIdAndDelete(testRunId);
        if (!deletedTestRun) {
            res.status(404).json({ message: 'Test Run not found' }); return;
        }
        res.status(200).json({ message: 'Test Run deleted successfully' });
    } catch (error) {
        res.status(500).json({ message: (error as Error).message });
    }
};

// export const getTestRunsByTestPlanId = async (req: Request, res: Response) => {
//     try {
//       const { testPlanId } = req.params;
//       const { page = 1, limit = 10, projectId } = req.query;
      
//       const skip = (Number(page) - 1) * Number(limit);
  
//       const testRuns = await TestRunModel.find({ testPlanId })
//         .populate({ path: 'createdBy', select: '_id name' })
//         // .populate({ path: 'testPlanId', select: '_id testPlanId' })
//         .skip(skip)
//         // .sort(createdAt -1);
//         .limit(Number(limit));
  
//       const total = await TestRunModel.countDocuments({ testPlanId });
  
//       res.status(200).json({
//         total,
//         page: Number(page),
//         limit: Number(limit),
//         totalPages: Math.ceil(total / Number(limit)),
//         data: testRuns,
//       });
//     } catch (error) {
//       res.status(500).json({ message: (error as Error).message });
//     }
//   };

export const getTestRunsByTestPlanId = async (req: Request, res: Response) => {
  try {
    const { testPlanId } = req.params;
    const { page = 1, limit = 10 } = req.query;

    const skip = (Number(page) - 1) * Number(limit);

    const testRuns = await TestRunModel.find({ testPlanId })
      .populate({ path: 'createdBy', select: '_id name' })
      .skip(skip)
      .limit(Number(limit));

    const total = await TestRunModel.countDocuments({ testPlanId });

    // Fetch progress for each test run
    const testRunsWithProgress = await Promise.all(
      testRuns.map(async (testRun) => {
        const testRunModelId = testRun._id;

        const totalTestCases = await TestCaseUnderTestRunSchemaModel.countDocuments({
          testRunModelId,
        });

        let progress = 0;
        let testedCount = 0;

        if (totalTestCases > 0) {
          testedCount = await TestCaseUnderTestRunSchemaModel.countDocuments({
            testRunModelId,
            status: { $ne: 'untested' },
          });

          progress = parseFloat(((testedCount / totalTestCases) * 100).toFixed(2));
        }

        return {
          ...testRun.toObject(),
          progress,
          testedCount,
          totalTestCases,
        };
      })
    );

    res.status(200).json({
      total,
      page: Number(page),
      limit: Number(limit),
      totalPages: Math.ceil(total / Number(limit)),
      data: testRunsWithProgress,
    });
  } catch (error) {
    console.error('Error fetching test runs with progress:', error);
    res.status(500).json({ message: (error as Error).message });
  }
};


  export const startAndEndTestRun = async (req: Request, res: Response) => {
    try {
      const {id} = req.params
      const { state } = req.body;
      const { projectId } = req.query;
      if(!state || !id){
        res.status(400).json({
          success: false,
          message: "state and test run id is required",
        }); return;
      }
      let query: { state?: string } = {}; // Match the query type

      if(state === 'active'){
        const updatedTestRun = await TestRunModel.findByIdAndUpdate(req.params.id, query, {
          new: true,
          runValidators: true,
      });
      if (!updatedTestRun) {
          res.status(404).json({ message: 'Test Run not found' }); return;
      }
      res.status(200).json({
        success: true,
        message: "test run started",
      }); return;
      }

      if(state === 'completed'){
        query.state = state;
        const updatedTestRun = await TestRunModel.findByIdAndUpdate(req.params.id, query, {
          new: true,
          runValidators: true,
      });
      if (!updatedTestRun) {
          res.status(404).json({ message: 'Test Run not found' }); return;
      }
      res.status(200).json({
        success: true,
        message: "test run ended",
      });
      }

       if(state === 'closed'){
        query.state = 'closed';
        const updatedTestRun = await TestRunModel.findByIdAndUpdate(req.params.id, query, {
          new: true,
          runValidators: true,
      });
      if (!updatedTestRun) {
          res.status(404).json({ message: 'Test Run not found' }); return;
      }
      res.status(200).json({
        success: true,
        message: "test run closed",
      }); return;
      }

    } catch (error) {
      res.status(400).json({succes: false, message: (error as Error).message });
    }
};

export const closeTestRun = async (req: Request, res: Response) => {
  try {
    const {id} = req.params
    const { state } = req.body;
    if(!state || !id){
      res.status(400).json({
        success: false,
        message: "state and test run id is required",
      }); return;
    }
    let query: { state?: string } = {}; // Match the query type

    if(state === 'active'){
      const updatedTestRun = await TestRunModel.findByIdAndUpdate(req.params.id, query, {
        new: true,
        runValidators: true,
    });
    if (!updatedTestRun) {
        res.status(404).json({ message: 'Test Run not found' }); return;
    }
    res.status(200).json({
      success: true,
      message: "test run started",
    }); return;
    }

    if(state === 'completed'){
      query.state = state;
      const updatedTestRun = await TestRunModel.findByIdAndUpdate(req.params.id, query, {
        new: true,
        runValidators: true,
    });
    if (!updatedTestRun) {
        res.status(404).json({ message: 'Test Run not found' }); return;
    }
    res.status(200).json({
      success: true,
      message: "test run ended",
    });
    }
    
  } catch (error) {
      res.status(400).json({ message: (error as Error).message });
  }
};

export const updateTestCaseStatusforTestRun = async (req: Request, res: Response) => {
  try {
    const { testRunId } = req.params;
    const { suiteId, testCaseId, status } = req.body;
    const projectId = req.headers['project-id'] as string;

    if (!suiteId || !testCaseId || !status) {
      res.status(400).json({ error: 'suiteId, testCaseId, and status are required.' });
      return;
    }

    const testRunSettingCheck = await TestRunModel.findById(testRunId);
    if (!testRunSettingCheck) {
      res.status(404).json({ error: 'Test run not found.' }); return;
    }
    //SETTING LOGIC
    if (testRunSettingCheck.state === 'closed' && !testRunSettingCheck.allowUpdatesInClosedRun) {
      res.status(200).json({
        error: 'This test run is closed and updates are not allowed based on its settings.'
      }); return;
    }

    // Get test step defects for the given test case under test run
    const testStepStatuses = await TestStepsDefectModel.find({ TestCaseIdUnderTestRunId :testCaseId });
    const hasBlockedOrFailed = testStepStatuses.some(step =>
         ['failed', 'blocked', 'untested'].includes(step.status?.toLowerCase())
    );
    if(status === 'passed'){
      if (hasBlockedOrFailed) {
        res.status(400).json({
         success: false,
         message: 'Cannot update test case status because one or more test steps are marked as failed or blocked.'
      });
      return;
     }
    }
    const istested = testStepStatuses.some(step =>
      ['failed', 'blocked', 'passed', 'skipped', 'invalid'].includes(step.status?.toLowerCase())
    );
    if(status === 'untested'){
      if (hasBlockedOrFailed) {
        res.status(400).json({
         success: false,
         message: 'Cannot update to un tested as test steps has been executed'
      });
      return;
     }
    }

    // Update in TestCasesUnderTestRun
    const updatedTestCase = await TestCaseUnderTestRunSchemaModel.findOneAndUpdate(
      {
        _id: testCaseId,
        testRunModelId: testRunId,
        testSuiteId: suiteId,
        projectId
      },
      {
        $set: { status: status }
      },
      {
        new: true
      }
    );

    if (!updatedTestCase) {
      res.status(404).json({ error: 'Failed to update test case under test run.' });
      return;
    }

    const globalTestCaseId = updatedTestCase.globalTestCaseId;

    // Update status in global TestCaseModel
    const updatedGlobalTestCase = await TestCaseModel.findOneAndUpdate(
      { _id: globalTestCaseId },
      { $set: { status: status } },
      { new: true }
    );

    if (!updatedGlobalTestCase) {
      res.status(404).json({ error: 'Failed to update global test case.' });
      return;
    }
    //SETTING LOGIC FOR AUTO COMPLETE
    const testRun = await TestRunModel.findById(testRunId);
    if (testRun?.autoComplete) {
      const remainingUntested = await TestCaseUnderTestRunSchemaModel.find({
        testRunModelId: testRunId,
        status: 'untested'
      });
    
      if (remainingUntested.length === 0) {
        await TestRunModel.findByIdAndUpdate(
          testRunId,
          { $set: { state: 'closed' } }
        );
      }
    }
    res.status(200).json({
      message: 'Test case status updated successfully in both models.',
      data: {
        testCaseUnderTestRun: updatedTestCase,
        globalTestCase: updatedGlobalTestCase
      }
    });
    return;
  } catch (error) {
    res.status(500).json({ error: 'Server error', details: (error as Error).message });
    return;
  }
};


// export const getTestRunDetails = async (req: Request, res: Response) => {
//   try {
//     const projectId = req.headers['project-id'] as string;
//     // Fetch all test runs with assignedTo populated
//     const testRuns = await TestRunModel.find( { projectId } )
//       .populate('assignedTo', 'name') // only get name from User
//       .lean();

//     const result = testRuns.map((run) => {
//       const totalTestCases = run.testSuites.reduce((count: number, suite: any) => {
//         return count + (suite.testCases?.length || 0);
//       }, 0);

//       return {
//         id: run._id,
//         testRunId: run.testRunId,
//         title: run.title,
//         typeOfRun: run.typeOfRun,
//         numberOfTests: totalTestCases,
//         assignedTo: run.assignedTo || 'Unassigned',
//       };
//     });

//     res.status(200).json(result); return;

//   } catch (error: any) {
//     res.status(500).json({ message: 'Error fetching test runs', error: error.message }); return;
//   }
// };
export const getTestRunDetails = async (req: Request, res: Response) => {
  try {
    const projectId = req.headers['project-id'] as string;
    const onlyUnassignedToTestPlan = req.query.onlyUnassignedToTestPlan === 'true';

    const page = parseInt(req.query.page as string) || 1;
    const limit = parseInt(req.query.limit as string) || 10;
    const skip = (page - 1) * limit;

    const query: any = { projectId };

    if (onlyUnassignedToTestPlan) {
      query.testPlanId = { $exists: false }; // or { $eq: null };
    }

    const [testRuns, totalCount] = await Promise.all([
      TestRunModel.find(query)
        .populate('assignedTo', 'name')
        .sort({ createdAt: -1 }) // optional: newest first
        .skip(skip)
        .limit(limit)
        .lean(),
      TestRunModel.countDocuments(query)
    ]);

    const result = testRuns.map((run) => {
      const totalTestCases = run.testSuites?.reduce((count: number, suite: any) => {
        return count + (suite.testCases?.length || 0);
      }, 0);

      return {
        id: run._id,
        testRunId: run.testRunId,
        title: run.title,
        typeOfRun: run.typeOfRun,
        numberOfTests: totalTestCases,
        assignedTo: run.assignedTo || 'Unassigned',
      };
    });

    res.status(200).json({
      success: true,
      total: totalCount,
      currentPage: page,
      totalPages: Math.ceil(totalCount / limit),
      result
    }); return;

  } catch (error: any) {
    res.status(500).json({ message: 'Error fetching test runs', error: error.message }); return;
  }
};


export const removeTestCasesFromTestRun = async (req: Request, res: Response) => {
  const { testRunId } = req.params;
  const { testCaseIds, suiteId } = req.body;
  const projectId = req.headers['project-id'] as string;

  if (!Array.isArray(testCaseIds) || testCaseIds.length === 0) {
    res.status(400).json({ success: false, message: 'No testCaseIds provided' }); return
  }

  try {
    const testRun = await TestRunModel.findById(testRunId);

    if (!testRun) {
      res.status(404).json({ success: false, message: 'Test Run not found' }); return;
    }

    // Find the target suite
    const suite = testRun.testSuites.find((s: any) =>
      s.suiteId.toString() === suiteId
    );

    if (!suite) {
      res.status(404).json({ success: false, message: 'Test Suite not found in Test Run' }); return;
    }

    // Remove test cases from the suite
    suite.testCases = suite.testCases.filter(
      (tc: any) => !testCaseIds.includes(tc.testCaseId.toString())
    );

    await testRun.save();

    // Delete from TestCaseUnderTestRunModel as well
    await TestCaseUnderTestRunSchemaModel.deleteMany({
      globalTestCaseId: { $in: testCaseIds },
      testRunModelId: testRunId,
      testSuiteId: suiteId,
      ...(projectId && { projectId })
    });

    res.status(200).json({ success: true, message: 'Test cases removed successfully', testRun }); return;
  } catch (err) {
    console.error('Error removing test cases:', err);
    res.status(500).json({ message: 'Server error' }); return;
  }
};

export const searchTestCasesunderSuiteInRun = async (req: Request, res: Response) => {
    try {
        const { testRunId  } = req.params;
        const { searchTerm, suiteId, projectId } = req.query;

        if (!mongoose.isValidObjectId(testRunId) || !mongoose.isValidObjectId(suiteId)) {
            res.status(400).json({ success: false, message: "Invalid IDs provided." }); return;
        }

        // Step 1: Fetch the TestRun and get matching suite
        const testRun = await TestRunModel.findById(testRunId).lean();
        if (!testRun) {
            res.status(404).json({ success: false, message: "Test Run not found." }); return;
        }

        const matchedSuite = testRun.testSuites?.find((suite: any) => suite.suiteId?.toString() === suiteId);
        if (!matchedSuite) {
            res.status(404).json({ success: false, message: "Suite not found in Test Run." }); return;
        }

        const testCaseIds = matchedSuite.testCases.map((tc: any) => tc.testCaseId);

        if (!testCaseIds.length) {
            res.status(200).json({ success: true, message: "No test cases in this suite.", data: [] }); return;
        }

        // Step 2: Build search query
        const query: any = { _id: { $in: testCaseIds } };

        if (projectId) {
            query.projectId = projectId;
        }

        if (searchTerm) {
        const orConditions = [];

         // If the search term is a valid ObjectId, add _id condition
          if (mongoose.isValidObjectId(searchTerm)) {
           orConditions.push({ _id: searchTerm });
          }

          // Add title regex condition
           orConditions.push({ title: new RegExp(searchTerm.toString(), 'i') });
           query.$or = orConditions;
        }

        const testCases = await TestCaseModel.find(query);

        res.status(200).json({
            success: true,
            data: testCases
        }); return;

    } catch (error) {
        console.error('Error searching test cases:', error);
        res.status(500).json({ success: false, message: "Internal Server Error" }); return;
    }
};

export const getTestRunProgress = async (req: Request, res: Response) => {
  const { testRunModelId } = req.params;

  if (!mongoose.Types.ObjectId.isValid(testRunModelId)) {
    res.status(400).json({ error: 'Invalid testRunModelId' }); return;
  }

  try {
    const totalTestCases = await TestCaseUnderTestRunSchemaModel.countDocuments({
      testRunModelId,
    });

    if (totalTestCases === 0) {
      res.status(200).json({ progress: 0, message: 'No test cases found for the given testRunModelId.' }); return;
    }

    const testedCount = await TestCaseUnderTestRunSchemaModel.countDocuments({
      testRunModelId,
      status: { $ne: 'untested' },
    });

    const progress = parseFloat(((testedCount / totalTestCases) * 100).toFixed(2));

    res.status(200).json({ progress, testedCount, totalTestCases }); return;
  } catch (error) {
    console.error('Error calculating test run progress:', error);
    res.status(500).json({ error: 'Internal Server Error' });  return;
  }
};

// export const updateTestRun = async (req: Request, res: Response) => {
//   try {
//     const { id } = req.params; // Pass TestRun ID in URL: /api/testrun/:id
//     const {
//       // projectId,
//       title,
//       createdBy,
//       assignedTo,
//       description,
//       configurations = [],
//       typeOfRun = [],
//       tags = [],
//       bugTrackingTool = '',
//       state = 'new',
//       status = 'new',
//       testPlanId,
//       testSuites = [],
//       progress = 0
//     } = req.body;
//     const projectId = req.headers['project-id'] as any;
//     const existing = await TestRunModel.findById(id);
//     if (!existing) {
//       res.status(404).json({ message: 'Test run not found' }); return;
//     }

//     // Convert the simplified payload into schema-compatible structure
//     const mappedSuites = testSuites.map((suite: any) => ({
//       suiteId: suite.testSuiteId,
//       testCases: suite.selectedTestCaseIds.map((id: any) => ({
//         testCaseId: id,
//         status: 'new'
//       }))
//     }));

//     // Update fields
//     existing.title = title ?? existing.title;
//     existing.createdBy = createdBy ?? existing.createdBy;
//     existing.assignedTo = assignedTo ?? existing.assignedTo;
//     existing.description = description ?? existing.description;
//     existing.configurations = configurations;
//     existing.typeOfRun = typeOfRun;
//     existing.tags = tags;
//     existing.bugTrackingTool = bugTrackingTool;
//     existing.state = state;
//     existing.status = status;
//     existing.testPlanId = testPlanId ?? existing.testPlanId;
//     existing.progress = progress;
//     existing.testSuites = mappedSuites;
//     existing.projectId = projectId;

//     const updated = await existing.save();
//     res.status(200).json({ success: true, message: 'Test run updated', data: updated }); return;
//   } catch (error) {
//     console.error('Error updating test run:', error);
//     res.status(500).json({ message: 'Internal server error' }); return;
//   }
// };

// export const getTestRun = async (req: Request, res: Response) => {
//   try {
//     const {
//       id,
//       createdById,
//       assignedToId,
//       status,
//       state,
//       typeOfRun,
//       search,
//       createdWithin,
//       page = 1,
//       limit = 10,
//     } = req.query;
//     const projectId = req.headers['project-id'] as string;

//     const query: any = {};

//     if (id && mongoose.Types.ObjectId.isValid(id.toString())) query._id = id;
//     if (projectId && mongoose.Types.ObjectId.isValid(projectId.toString())) query.projectId = projectId;
//     if (createdById && mongoose.Types.ObjectId.isValid(createdById.toString())) query.createdBy = createdById;
//     if (assignedToId && mongoose.Types.ObjectId.isValid(assignedToId.toString())) query.assignedTo = assignedToId;
//     if (status) query.status = status;
//     if (state) query.state = state;
//     if (typeOfRun) query.typeOfRun = typeOfRun;
//     if (search) {
//       const searchQuery = search.toString().trim();
//       if (searchQuery) {
//         query.$or = [ 
//               { title: { $regex: searchQuery, $options: "i" } }, // Case-insensitive
//               { testRunId: { $regex: searchQuery, $options: "i" } },
//           ];
//       }
//     }

//     if (createdWithin) {
//       const now = new Date();
//       let fromDate = new Date(now);

//       if (createdWithin === '24h') {
//         fromDate.setHours(now.getHours() - 24);
//       } else if (createdWithin === '7d') {
//         fromDate.setDate(now.getDate() - 7);
//       } else if (createdWithin === '14d') {
//         fromDate.setDate(now.getDate() - 14);
//       } else if (createdWithin === '30d') {
//         fromDate.setDate(now.getDate() - 30);
//       }

//       query.createdAt = { $gte: fromDate };
//     }

//     const pageNumber = parseInt(page as string) || 1;
//     const pageSize = parseInt(limit as string) || 10;
//     const skip = (pageNumber - 1) * pageSize;

//     const testRuns = await TestRunModel.find(query)
//       .populate({
//         path: 'testSuites.suiteId',
//         model: 'TestSuite',
//         select: '_id title' 
//       })
//       .populate({
//         path: 'testSuites.testCases.testCaseId',
//         model: 'TestCases',
//         select: '_id, title testCaseId'
//       })
//       // .populate('assignedTo') // optional: populate user info
//       .populate({
//         path: 'assignedTo',
//         model: 'User',
//         select: 'name'
//       })
//       .populate({
//         path: 'createdBy',
//         model: 'User',
//         select: 'name'
//       }) 
//       .sort({ createdAt: -1 })
//       .skip(skip)
//       .limit(pageSize)
//       .lean();
//     const total = await TestRunModel.countDocuments(query);

//     res.status(200).json({
//       total,
//       currentPage: pageNumber,
//       totalPages: Math.ceil(total / pageSize),
//       data: testRuns,
//       // data: enrichedTestRuns,
//     }); return;
//   } catch (error) {
//     console.error('Error fetching test runs:', error);
//     res.status(500).json({ message: 'Internal Server Error' }); return;
//   }
// };


// export const createTestRun = async (req: Request, res: Response) => {
//   try {
//     const {
//       title,
//       createdBy,
//       assignedTo,
//       description,
//       configurations = [],
//       typeOfRun = [],
//       tags = [],
//       bugTrackingTool = '',
//       state = 'new',
//       status = 'new',
//       testPlanId,
//       testSuites = []
//     } = req.body;

//     // Transform testSuites from request format to schema format
//     const mappedSuites = testSuites.map((suite: any) => ({
//       suiteId: suite.testSuiteId,
//       testCases: suite.selectedTestCaseIds.map((id: any) => ({
//         testCaseId: id,
//         status: 'new'
//       }))
//     }));

//     const testRunId = await generateNextTestRunId();

//     const newTestRun = new TestRunModel({
//       testRunId,
//       title,
//       testPlanId,
//       configurations,
//       description,
//       assignedTo,
//       createdBy,
//       typeOfRun,
//       state,
//       status,
//       tags,
//       bugTrackingTool,
//       progress: 0,
//       testSuites: mappedSuites
//     });

//     const saved = await newTestRun.save();
//     res.status(201).json({ success: true, message: 'Test run created', data: saved });
//   } catch (error) {
//     console.error('Error creating test run:', error);
//     res.status(500).json({ message: 'Internal server error' });
//   }
// };

// export const updateTestCaseStatusforTestRun = async (req: Request, res: Response) => {
//   try {
//     const { testRunId } = req.params;
//     const { suiteId, testCaseId, status } = req.body;

//     if (!suiteId || !testCaseId || !status) {
//       res.status(400).json({ error: 'suiteId, testCaseId, and status are required.' }); return;
//     }

//      const updatedTestCase = await TestCaseUnderTestRunSchemaModel.findOneAndUpdate(
//       {
//          _id: testCaseId,
//          testRunModelId: testRunId,
//          testSuiteId: suiteId
//       },
//       {
//          $set: { status: status } // Replace newStatus with your desired status value
//       },
//       {
//          new: true // Return the updated document
//       }
//       );
//       if (!updatedTestCase) {
//           res.status(404).json({ error: 'Failed to update test case' }); return;
//       }
//   // Update status in global TestCaseModel
//     const globalTestCaseId = updatedTestCase.globalTestCaseId;
//     const updatedGlobalTestCase = await TestCaseModel.findOneAndUpdate(
//       { _id: globalTestCaseId },
//       { $set: { status: status } },
//       { new: true }
//     );
//     res.status(200).json({ message: 'Test case status updated successfully' }); return;
//   } catch (error) {
//     res.status(500).json({ error: 'Server error', details: (error as Error).message }); return;
//   }
// };


// export const createTestRun = async (req: Request, res: Response) => {
//   try {
//     const {
//       title,
//       createdBy,
//       assignedTo,
//       description,
//       configurations = [],
//       typeOfRun = [],
//       tags = [],
//       bugTrackingTool = '',
//       state = 'new',
//       status = 'new',
//       testPlanId,
//       testSuites = []
//     } = req.body;
//     const mappedSuites = [];
//     for (const suite of testSuites) {
//     mappedSuites.push({
//       suiteId: suite.testSuiteId,
//       testCases: suite.testCases.map((id: any) => ({
//         testCaseId: id.testCaseId,
//         status: id.status || 'new' // default status
//       }))
//     });
//     }
//     const testRunId = await generateNextTestRunId(); // implement a simple counter or UUID if not existing
//     const newTestRun = new TestRunModel({
//       testRunId,
//       title,
//       testPlanId,
//       configurations,
//       description,
//       assignedTo,
//       createdBy,
//       typeOfRun,
//       state,
//       status,
//       tags,
//       bugTrackingTool,
//       progress: 0,
//       testSuites: mappedSuites
//     });
//     const saved = await newTestRun.save();
//     res.status(201).json({success: true, message: 'Test run created', data: saved });
//   } catch (error) {
//     console.error('Error creating test run:', error);
//     res.status(500).json({ message: 'Internal server error' });
//   }
// };


// export const updateTestRun = async (req: Request, res: Response) => {
//     try {
//         const updatedTestRun = await TestRunModel.findByIdAndUpdate(req.params.id, req.body, {
//             new: true,
//             runValidators: true,
//         });
//         if (!updatedTestRun) {
//             res.status(404).json({ message: 'Test Run not found' }); return;
//         }
//         res.status(200).json(updatedTestRun);
//     } catch (error) {
//         res.status(400).json({ message: (error as Error).message });
//     }
// };

// export const searchTestRun = async (req: Request, res: Response) => {
//   try {
//       const { search } = req.query;

//       if (!search || typeof search !== 'string') {
//           res.status(400).json({ message: 'Search query is required.' }); return;
//       }

//       const regex = new RegExp(search, 'i'); // case-insensitive regex

//       const results = await TestRunModel.find({
//           $or: [
//               { testRunId: { $regex: regex } },
//               { title: { $regex: regex } },
//           ],
//       });

//       res.status(200).json(results);
//   } catch (error) {
//       res.status(500).json({ message: (error as Error).message });
//   }
// };

// export const getFilteredTestRuns = async (req: Request, res: Response) => {
//   try {
//     const { createdWithin, status, assignedTo, typeOfRun, state, tags, search, page = 1, limit = 10 } = req.query;
//     const {testPlanId} = req.params;

//     const filter: any = {};

//     // Created time filter
//     if (createdWithin) {
//       const now = new Date();
//       let fromDate = new Date(now);

//       if (createdWithin === '24h') {
//         fromDate.setHours(now.getHours() - 24);
//       } else if (createdWithin === '7d') {
//         fromDate.setDate(now.getDate() - 7);
//       } else if (createdWithin === '14d') {
//         fromDate.setDate(now.getDate() - 14);
//       } else if (createdWithin === '30d') {
//         fromDate.setDate(now.getDate() - 30);
//       }

//       filter.createdAt = { $gte: fromDate };
//     }

//     if (assignedTo && mongoose.Types.ObjectId.isValid(assignedTo as string)) {
//       filter.assignedTo = assignedTo;
//     }

//     if (typeOfRun) {
//       filter.typeOfRun = typeOfRun;
//     }

//     if (status) {
//       filter.status = status;
//     }
//     if (state) {
//       filter.state = state;
//     }
//     if (testPlanId && mongoose.Types.ObjectId.isValid(testPlanId as string)) {
//       filter.testPlanId = testPlanId;
//     }

//     if (tags) {
//       const tagsArray = (typeof tags === 'string') ? tags.split(',') : tags;
//       filter.tags = { $in: tagsArray };
//     }

//     if (search) {
//       const searchQuery = search.toString().trim();
//       if (searchQuery) {
//         filter.$or = [ // Search in multiple fields
//               { title: { $regex: searchQuery, $options: "i" } }, // Case-insensitive
//               { testRunId: { $regex: searchQuery, $options: "i" } },
//               // Add more fields if needed (e.g., `tags`, `createdBy`)
//           ];
//       }
//     }

//     const skip = (Number(page) - 1) * Number(limit);

//     const testRuns = await TestRunModel.find(filter)
//       .populate({ path: 'assignedTo', select: '_id name' })
//       .populate({ path: 'testPlanId', select: '_id testPlanId' })
//       .skip(skip)
//       .limit(Number(limit));

//     const total = await TestRunModel.countDocuments(filter);

//     res.status(200).json({
//       total,
//       page: Number(page),
//       limit: Number(limit),
//       totalPages: Math.ceil(total / Number(limit)),
//       data: testRuns,
//     });
//   } catch (error) {
//     res.status(500).json({ message: (error as Error).message });
//   }
// };

// export const getTestRun = async (req: Request, res: Response) => {
//   try {
//     const {
//       projectId,
//       createdById,
//       assignedToId,
//       id,
//       status,
//       page = '1',
//       limit = '10',
//       sortBy = 'createdAt',
//       order = 'desc',
//     } = req.query;

//     const query: any = {};
//     if (id) query._id = id;
//     if (projectId) query.projectId = projectId;
//     if (createdById) query.createdBy = createdById;
//     if (assignedToId) query.assignedTo = assignedToId;
//     if (status) query.status = status;

//     const pageNumber = parseInt(page as string, 10);
//     const limitNumber = parseInt(limit as string, 10);
//     const sortOrder = order === 'asc' ? 1 : -1;

//     const totalCount = await TestRunModel.countDocuments(query);
//     const totalPages = Math.ceil(totalCount / limitNumber);

//     const testRuns = await TestRunModel.find(query)
//       .sort({ [sortBy as string]: sortOrder })
//       .skip((pageNumber - 1) * limitNumber)
//       .limit(limitNumber)
//       .populate({
//         path: 'testSuites',
//         populate: {
//           path: 'testCase',
//           model: 'TestCases',
//           populate: {
//             path: 'createdBy',
//             model: 'User',
//             select: '-password',
//           },
//         },
//       })
//       .populate('createdBy assignedTo');

//     if (!testRuns || testRuns.length === 0) {
//       res.status(404).json({ message: 'TestRun not found' }); return;
//     }

//     res.status(200).json({
//       total: totalCount,
//       totalPages,
//       page: pageNumber,
//       pageSize: testRuns.length,
//       hasNextPage: pageNumber < totalPages,
//       hasPrevPage: pageNumber > 1,
//       testRuns,
//     });
//   } catch (error) {
//     console.error('Error fetching TestRun with nested population:', error);
//     res.status(500).json({ message: 'Internal server error' });
//   }
// };

// Get single test run by ID
// export const getTestRunById = async (req: Request, res: Response) => {
//     try {
//         const testRun = await TestRunModel.findById(req.params.id).populate('assignedTo').populate('testPlan');
//         if (!testRun) {
//             res.status(404).json({ message: 'Test Run not found' }); return;
//         }
//         res.status(200).json(testRun);
//     } catch (error) {
//         res.status(500).json({ message: (error as Error).message });
//     }
// };

// Update test run by ID
// export const updateTestRun = async (req: Request, res: Response) => {
//   try {
//     const { id } = req.params;
//     const {
//       title,
//       configurations,
//       description,
//       assignedTo,
//       state,
//       tags,
//       bugTrackingTool,
//       status,
//       typeOfRun,
//       testSuites
//     } = req.body;

//     const updateData: any = {
//       ...(title && { title }),
//       ...(configurations && { configurations }),
//       ...(description && { description }),
//       ...(assignedTo && { assignedTo }),
//       ...(state && { state }),
//       ...(tags && { tags }),
//       ...(bugTrackingTool && { bugTrackingTool }),
//       ...(status && { status }),
//       ...(typeOfRun && { typeOfRun })
//     };

//     if (testSuites) {
//       const processedSuites = testSuites.map((suite: any) => ({
//         suiteId: suite.testSuiteId,
//         testCases: suite.selectedTestCaseIds
//       }));
//       updateData.testSuites = processedSuites;
//     }

//     const updated = await TestRunModel.findByIdAndUpdate(id, updateData, { new: true });

//     if (!updated){  res.status(404).json({ message: 'Test run not found' }); return;}

//     res.status(200).json({ message: 'Test run updated', data: updated }); return;
//   } catch (error) {
//     console.error(error);
//     res.status(500).json({ message: 'Failed to update test run', error }); return;
//   }
// };

// export const createTestRun = async (req: Request, res: Response) => {
//     const session = await mongoose.startSession();
    
//     try {
//         await session.withTransaction(async () => {
//             const { 
//                 title,
//                 createdBy,
//                 assignedTo,
//                 testPlanId,
//                 description = '',
//                 typeOfRun = [],
//                 state = 'new',
//                 status = 'new',
//                 tags = [],
//                 bugTrackingTool = '',
//                 testSuites = []
//             } = req.body;

//             // 1. Validate required fields
//             if (!title || !createdBy || !assignedTo) {
//                 throw new Error('Title, createdBy, and assignedTo are required fields');
//             }

//             // 2. Verify all TestSuites exist
//             const testSuiteIds = testSuites.map((ts: any) => ts.testSuiteId);
//             const existingTestSuites = await TestSuiteModel.find({
//                 _id: { $in: testSuiteIds }
//             }).session(session);

//             if (existingTestSuites.length !== testSuiteIds.length) {
//                 const missingIds = testSuiteIds.filter((id: string) => 
//                     !existingTestSuites.some((s: any) => s._id.toString() === id)
//                 );
//                 throw new Error(`TestSuites not found: ${missingIds.join(', ')}`);
//             }

//             // 3. Verify all TestCases exist and belong to correct TestSuites
//             const allTestCaseIds = testSuites.flatMap((ts: any) => ts.selectedTestCaseIds);
//             const existingTestCases = await TestCaseModel.find({
//                 _id: { $in: allTestCaseIds }
//             }).session(session);

//             // Check for missing TestCases
//             const missingTestCaseIds = allTestCaseIds.filter((id: string) => 
//                 !existingTestCases.some((tc: any) => tc._id.toString() === id)
//             );
//             if (missingTestCaseIds.length > 0) {
//                 throw new Error(`TestCases not found: ${missingTestCaseIds.join(', ')}`);
//             }

//             // Verify TestCase-TestSuite relationships
//             const invalidAssignments = testSuites.some((ts: any) => {
//                 return ts.selectedTestCaseIds.some((testCaseId: string) => {
//                     const testCase = existingTestCases.find((tc: any) => tc._id.toString() === testCaseId);
//                     return !testCase || testCase.testSuiteId.toString() !== ts.testSuiteId;
//                 });
//             });

//             if (invalidAssignments) {
//                 throw new Error('One or more TestCases do not belong to their specified TestSuites');
//             }

//             // 4. Create the TestRun
//             const testRunId = await generateNextTestRunId(); // Implement this function
//             const newTestRun = new TestRunModel({
//                 testRunId,
//                 title,
//                 createdBy: new mongoose.Types.ObjectId(createdBy),
//                 assignedTo: new mongoose.Types.ObjectId(assignedTo),
//                 testPlanId: testPlanId ? new mongoose.Types.ObjectId(testPlanId) : undefined,
//                 description,
//                 typeOfRun,
//                 state,
//                 status,
//                 tags,
//                 bugTrackingTool,
//                 testSuites: testSuiteIds,
//                 includedTestCases: allTestCaseIds,
//                 progress: 0
//             });

//             const savedTestRun = await newTestRun.save({ session });

//             // 5. Fetch test suites with their selected test cases
//             const testSuitesWithCases = await Promise.all(
//                 testSuites.map(async (ts: any) => {
//                     const suite = await TestSuiteModel.findById(ts.testSuiteId)
//                         .select('title description')
//                         .session(session)
//                         .lean();
                    
//                     const cases = await TestCaseModel.find({
//                         _id: { $in: ts.selectedTestCaseIds }
//                     })
//                     .select('title status priority typeOfTestCase')
//                     .session(session)
//                     .lean();

//                     return {
//                         ...suite,
//                         testCases: cases
//                     };
//                 })
//             );

//             // 6. Structure the final response
//             const response = {
//                 ...savedTestRun.toObject(),
//                 testSuites: testSuitesWithCases
//             };

//             res.status(201).json({
//                 success: true,
//                 data: response
//             });
//         });
//     } catch (error: any) {
//         console.error('Error creating test run:', error);
//         res.status(400).json({
//             success: false,
//             error: error.message || 'Failed to create test run'
//         });
//     } finally {
//         session.endSession();
//     }
// };

// export const getTestRunById2 = async (req: Request, res: Response) => {
//   try {
//     const testRunId = req.params.id;

//     const testRun = await TestRunModel.findById(testRunId)
//       .populate({
//         path: 'testSuites',
//         populate: {
//           path: 'testCase', //vityual field
//           model: 'TestCases',
//           populate: {
//             path: 'createdBy',
//             model: 'User',
//             select: '-password', 
//           }
//         }
//       })
//       .populate('createdBy') // optional, remove if you only want testSuites > testCases
//       .populate('createdBy assignedTo');

//     if (!testRun) {
//       res.status(404).json({ message: 'TestRun not found' }); return;
//     }

//     res.status(200).json({ testRun }); // Wrap in { testRun: {...} }
//   } catch (error) {
//     console.error('Error fetching TestRun with nested population:', error);
//     res.status(500).json({ message: 'Internal server error' });
//   }
// };
// export const createTestRun = async (req: Request, res: Response) => {
//   const session = await mongoose.startSession();
  
//   try {
//       await session.withTransaction(async () => {
//           const { 
//               title,
//               createdBy,
//               assignedTo,
//               testPlanId,
//               description = '',
//               typeOfRun = [],
//               state = 'new',
//               status = 'new',
//               tags = [],
//               bugTrackingTool = '',
//               testSuites = []
//           } = req.body;

//           // 1. Validate required fields
//           if (!title || !createdBy || !assignedTo) {
//               throw new Error('Title, createdBy, and assignedTo are required fields');
//           }

//           // 2. Verify all TestSuites exist
//           const testSuiteIds = testSuites.map((ts: any) => ts.testSuiteId);
//           const existingTestSuites = await TestSuiteModel.find({
//               _id: { $in: testSuiteIds }
//           }).session(session);

//           if (existingTestSuites.length !== testSuiteIds.length) {
//               const missingIds = testSuiteIds.filter((id: string) => 
//                   !existingTestSuites.some((s: any) => s._id.toString() === id)
//               );
//               throw new Error(`TestSuites not found: ${missingIds.join(', ')}`);
//           }

//           // 3. Verify all TestCases exist and belong to correct TestSuites
//           const allTestCaseIds = testSuites.flatMap((ts: any) => ts.selectedTestCaseIds);
//           const existingTestCases = await TestCaseModel.find({
//               _id: { $in: allTestCaseIds }
//           }).session(session);

//           // Check for missing TestCases
//           const missingTestCaseIds = allTestCaseIds.filter((id: string) => 
//               !existingTestCases.some((tc: any) => tc._id.toString() === id)
//           );
//           if (missingTestCaseIds.length > 0) {
//               throw new Error(`TestCases not found: ${missingTestCaseIds.join(', ')}`);
//           }

//           // Verify TestCase-TestSuite relationships
//           const invalidAssignments = testSuites.some((ts: any) => {
//               return ts.selectedTestCaseIds.some((testCaseId: string) => {
//                   const testCase = existingTestCases.find((tc: any) => tc._id.toString() === testCaseId);
//                   return !testCase || testCase.testSuiteId.toString() !== ts.testSuiteId;
//               });
//           });

//           if (invalidAssignments) {
//               throw new Error('One or more TestCases do not belong to their specified TestSuites');
//           }

//           const testRunId = await generateNextTestRunId();
          
//           // 4. Create the TestRun
//           const newTestRun = new TestRunModel({
//               testRunId,
//               title,
//               createdBy: new mongoose.Types.ObjectId(createdBy),
//               assignedTo: new mongoose.Types.ObjectId(assignedTo),
//               testPlanId: testPlanId ? new mongoose.Types.ObjectId(testPlanId) : undefined,
//               description,
//               typeOfRun,
//               state,
//               status,
//               tags,
//               bugTrackingTool,
//               testSuites: testSuiteIds,
//               includedTestCases: allTestCaseIds,
//               progress: 0
//           });

//           const savedTestRun = await newTestRun.save({ session });
//           const exists = await TestRunModel.exists({ _id: savedTestRun._id }).session(session);
//           // 5. Update TestSuites with this TestRun reference
//           await TestSuiteModel.updateMany(
//               { _id: { $in: testSuiteIds } },
//               { $addToSet: { testRunId: savedTestRun._id } },
//               { session }
//           );

//           // 6. Return populated response
//           const populatedTestRun = await TestRunModel.findById(savedTestRun._id)
//               .populate({
//                 path: 'testSuites',
//                 select: 'title', // Only get the title field
//                 model: 'TestSuite' // Explicitly specify the model
//               })
//               .populate({
//                   path: 'includedTestCases',
//                   select: 'title status priority',
//                   populate: {
//                       path: 'testSuiteId',
//                       select: 'title'
//                   }
//               })
//               .session(session)
//               .lean();
  

//           res.status(201).json({
//               success: true,
//               data: populatedTestRun
//           }); return;
//       });
//   } catch (error: any) {
//       console.error('Error creating test run:', error);
//       res.status(400).json({
//           success: false,
//           error: error.message || 'Failed to create test run'
//       }); return;
//   } finally {
//       session.endSession();
//   }
// };

// Create a new test run
// export const createTestRun = async (req: Request, res: Response) => {
//     try {
//       const { title, testPlanId, configurations, description, assignedTo, state, tags, bugTrackingTool, status, typeOfRun, createdBy,
//          startDate, endDate, attachments } = req.body;
//       const testRunId = await generateNextTestRunId();

//       if (!title) {
//           res.status(400).json({ message: "title is required" });
//           return;
//       }
//       let dataToSave = {
//         title, testPlanId, configurations, description, assignedTo, state, tags, bugTrackingTool, status, typeOfRun, createdBy, testRunId
//       }
//       const testPlan = await TestRunModel.create(dataToSave);
//       res.status(201).json({ success: true, data: testPlan });
//     } catch (error) {
//         res.status(400).json({ message: (error as Error).message });
//     }
// };

// interface QueryParams {
//     page?: string;
//     limit?: string;
//     sort?: string;
//     assignedTo?: string;
//     status?: string;
// }

// export const getFilteredTestRuns = async (req: Request, res: Response) => {
//   try {
//     const { createdWithin, testCaseStatus, assignedTo, typeOfRun } = req.query;

//     const filter: any = {};

//     // Created time filter
//     if (createdWithin) {
//       const now = new Date();
//       let fromDate = new Date(now);
      
//       if (createdWithin === '24h') {
//         fromDate.setHours(now.getHours() - 24);
//       } else if (createdWithin === '7d') {
//         fromDate.setDate(now.getDate() - 7);
//       }
//       else if (createdWithin === '14d') {
//         fromDate.setDate(now.getDate() - 14);
//       }
//       else if (createdWithin === '30d') {
//         fromDate.setDate(now.getDate() - 30);
//       }

//       filter.createdAt = { $gte: fromDate };
//     }

//     if (assignedTo && mongoose.Types.ObjectId.isValid(assignedTo as string)) {
//       filter.assignedTo = assignedTo;
//     }

//     if (typeOfRun) {
//       filter.typeOfRun = typeOfRun;
//     }

//     if (testCaseStatus) {
//       filter['testCases.status'] = testCaseStatus;
//     }

//     const testRuns = await TestRunModel.find(filter)
//     .populate({path: 'assignedTo',
//         select: '_id name'
//     })
//     .populate({
//         path: 'testPlan',
//         select: '_id testPlanId'
//     });

//     res.status(200).json(testRuns);
//   } catch (error) {
//     res.status(500).json({ message: (error as Error).message });
//   }
// };


// Get test runs by Test Plan ID
// export const getTestRunsByTestPlanId = async (req: Request, res: Response) => {
//     try {
//         const { testPlanId } = req.params;
//         const testRuns = await TestRunModel.find({ testPlanId })
//             .populate({path: 'assignedTo',
//                 select: '_id name'
//             })
//             .populate({
//                 path: 'testPlan',
//                 select: '_id testPlanId'
//             });

//         res.status(200).json(testRuns);
//     } catch (error) {
//         res.status(500).json({ message: (error as Error).message });
//     }
// };


// Get all test runs
// export const getAllTestRuns = async (_req: Request, res: Response) => {
//   try {
//     const testRuns = await TestRunModel.find().populate('assignedTo').populate('testCases');
//     res.status(200).json(testRuns);
//   } catch (error) {
//     res.status(500).json({ message: (error as Error).message });
//   }
// };