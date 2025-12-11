import { Request, Response } from 'express';
import { TestCaseUnderTestRunSchemaModel, ITestCase } from '../../models/testCasesUnderTestRun.model';
import TestRunModel, { ITestRun } from '../../models/testRun.model';
import mongoose from 'mongoose';
import { TestCaseModel } from '../../models/testCases.model';
import { TestStepsDefectModel } from '../../models/testCaseStepsDefect.model';

export const getTestCasesUnderTestRunByGlobalTestCaseId = async (req: Request, res: Response) => {
  const startTime = Date.now();
  const requestId = Math.random().toString(36).substring(2, 9);
  
  const logWithTime = (message: string) => {
    const elapsed = Date.now() - startTime;
    console.log(`[${new Date().toISOString()}] [${requestId}] [${elapsed}ms] ${message}`);
  };

  try {
    logWithTime('Starting request processing');
    const { globalTestCaseId } = req.params;
    const { testRunModelId, projectId } = req.query;

    if (!globalTestCaseId || !testRunModelId) {
      logWithTime('Missing required parameters');
      res.status(400).json({ message: 'globalTestCaseId and testRunModelId are required' });
      return;
    }
    
    logWithTime(`Parameters - globalTestCaseId: ${globalTestCaseId}, testRunModelId: ${testRunModelId}`);

    // 1. Fetch test case under test run
    logWithTime('Fetching test case under test run...');
    const testCaseQueryStart = Date.now();
    const testCaseUnderRun = await TestCaseUnderTestRunSchemaModel.findOne({
      globalTestCaseId: globalTestCaseId,
      testRunModelId
    })
    .lean()
    .maxTimeMS(10000); // 10 seconds timeout for this query
    // Removed .hint() - let MongoDB choose the best index automatically
    // If index doesn't exist, hint will cause an error

    logWithTime(`Test case query completed in ${Date.now() - testCaseQueryStart}ms`);

    if (!testCaseUnderRun) {
      logWithTime('Test case not found in test run');
      res.status(404).json({ message: 'No matching test case found in test run.' });
      return;
    }

    const testCasId = testCaseUnderRun.globalTestCaseId;
    logWithTime(`Fetching global test case with ID: ${testCasId}`);
    
    // 2. Fetch original global test case
    const globalTestCaseStart = Date.now();
    const rawTestCase = await TestCaseModel.findById({ _id: testCasId })
      .populate('createdBy', '_id name')
      .lean()
      .maxTimeMS(10000); // 10 seconds timeout for this query
      
    logWithTime(`Global test case query completed in ${Date.now() - globalTestCaseStart}ms`);
    
    if (!rawTestCase) {
      logWithTime('Global test case not found');
      res.status(404).json({ message: 'Global test case not found.' });
      return;
    }

    // 3. Fetch defects related to this test case run
    // Use testCaseUnderRun._id (the test case under test run ID) not globalTestCaseId
    // because defects are saved with TestCaseIdUnderTestRunId = testCaseUnderRun._id
    logWithTime('Fetching defects...');
    const defectsStart = Date.now();
    const defects = await TestStepsDefectModel.find({ TestCaseIdUnderTestRunId: testCaseUnderRun._id })
      .lean()
      .maxTimeMS(10000); // 10 seconds timeout for this query
      
    logWithTime(`Fetched ${defects.length} defects in ${Date.now() - defectsStart}ms`);

    // Create a map from stepCaseId to defects array for quick lookup
const defectMap = new Map<string, any[]>();
defects.forEach(defect => {
  if (defect.stepCaseId) {
    const stepId = defect.stepCaseId.toString();
    if (!defectMap.has(stepId)) {
      defectMap.set(stepId, []);
    }
    defectMap.get(stepId)!.push(defect);
  }
});

    // 4. Create a map of stepId -> stepStatus from testCaseUnderRun.steps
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
      const stepDefects = defectMap.get(step._id.toString()) || [];
      const stepIdStr = step._id.toString();
      const stepStatus = stepStatusMap.get(stepIdStr) || null;
    
      return {
        _id: step._id,
        stepDescription: step.stepDescription,
        expectedResult: step.expectedResult || "",
        actualResult: step.actualResult || "",
        stepStatus,
        defects: stepDefects.map(defect => ({
          title: defect.title || null,
          actualResult: defect.actualResult || null,
          milestone: defect.milestone || null,
          severity: defect.severity || null,
          timeSpent: defect.timeSpent || null,
          assignee: defect.assignee || null,
          status: defect.status || null
        }))
      };
    });

    const responseObject = {
      _id: testCaseUnderRun._id,
      testCaseId: rawTestCase.testCaseId,
      globalTestCaseId: testCasId,
      testRunModelId: testCaseUnderRun.testRunModelId,
      testSuiteId: testCaseUnderRun.testSuiteId,
      title: rawTestCase.title,
      description: rawTestCase.description || "",
      expectedResult: rawTestCase.expectedResult || "",
      status: testCaseUnderRun.status,
      priority: testCaseUnderRun.priority,
      testAutomationStatus: testCaseUnderRun.testAutomationStatus,
      tags: rawTestCase?.tags || [],
      owner: rawTestCase?.createdBy,
      preConditions: rawTestCase.preCondition || "",
      steps: formattedSteps,
      attachedFiles: testCaseUnderRun.attachedFiles || [],
      __v: testCaseUnderRun.__v
    };

    // 5. Send response
    const totalTime = Date.now() - startTime;
    logWithTime(`Request completed successfully in ${totalTime}ms`);
    
    // Don't return the response, just send it
    res.status(200).json({
      success: true,
      testCases: [responseObject],
      meta: {
        requestId,
        executionTime: `${totalTime}ms`,
        defectCount: defects.length,
        stepCount: rawTestCase.steps?.length || 0
      }
    });

  } catch (error: any) {
    const errorTime = Date.now() - startTime;
    console.error(`[${requestId}] [${new Date().toISOString()}] [${errorTime}ms] Error in getTestCasesUnderTestRunByGlobalTestCaseId:`, error);
    
    // Log additional error details
    if (error.name === 'MongoError' || error.name === 'MongoServerError') {
      console.error(`[${requestId}] MongoDB Error Code:`, error.code);
      console.error(`[${requestId}] MongoDB Error Message:`, error.errmsg);
    }
    
    // Use return to ensure we don't continue execution
    res.status(500).json({ 
      success: false,
      message: 'Internal server error', 
      error: error.message,
      requestId,
      executionTime: `${errorTime}ms`,
      timestamp: new Date().toISOString()
    });
  }
};

// TO BE IMPLEMENTED GET MULTIPLE TEST DEFECTS FOR STEPS
// export const getTestCasesUnderTestRunByGlobalTestCaseId = async (req: Request, res: Response) => {
//   try {
//     const { globalTestCaseId } = req.params;
//     const { testRunModelId, projectId } = req.query;

//     if (!globalTestCaseId || !testRunModelId) {
//       return res.status(400).json({ message: 'globalTestCaseId and testRunModelId are required' })
//     }

//     // 1. Fetch test case under test run
//     const testCaseUnderRun = await TestCaseUnderTestRunSchemaModel.findOne({
//       _id: globalTestCaseId,
//       testRunModelId
//     }).lean();

//     if (!testCaseUnderRun) {
//       return res.status(404).json({ message: 'No matching test case found in test run.' })
//     }

//     const testCasId = testCaseUnderRun.globalTestCaseId;

//     // 2. Fetch original global test case
//     const rawTestCase = await TestCaseModel.findById({ _id: testCasId }).lean();
//     if (!rawTestCase) {
//       return res.status(404).json({ message: 'Global test case not found.' })
//     }

//     // 3. Fetch defects related to this test case run
//     const defects = await TestStepsDefectModel.find({ TestCaseIdUnderTestRunId: globalTestCaseId }).lean();

//     // Create a map from stepCaseId to array of defect objects for quick lookup
//     const defectMap = new Map<string, any[]>();
//     defects.forEach(defect => {
//       if (defect.stepCaseId) {
//         const key = defect.stepCaseId.toString();
//         if (!defectMap.has(key)) {
//           defectMap.set(key, []);
//         }
//         defectMap.get(key)!.push(defect);
//       }
//     });

//     // 4. Create a map of stepId -> stepStatus from testCaseUnderRun.steps
//     const stepStatusMap = new Map<string, string>();
//     if (Array.isArray(testCaseUnderRun.testStepsDetails)) {
//       testCaseUnderRun.testStepsDetails.forEach((step: any) => {
//         if (step.stepId && step.stepStatus) {
//           stepStatusMap.set(step.stepId.toString(), step.stepStatus);
//         }
//       });
//     }

//     // 4. Build response in required format with mapped defects
//     const formattedSteps = rawTestCase.steps.map((step: any) => {
//       const stepIdStr = step._id.toString();
//       const stepStatus = stepStatusMap.get(stepIdStr) || null;
//       const defectsForStep = defectMap.get(stepIdStr) || [];

//       return {
//         _id: step._id,
//         stepDescription: step.stepDescription,
//         expectedResult: step.expectedResult || "",
//         actualResult: step.actualResult || "",
//         stepStatus,
//         defects: defectsForStep.map(defect => ({
//           title: defect.title || null,
//           actualResult: defect.actualResult || null,
//           milestone: defect.milestone || null,
//           severity: defect.severity || null,
//           timeSpent: defect.timeSpent || null,
//           assignee: defect.assignee || null,
//           status: defect.status || null
//         }))
//       };
//     });

//     const responseObject = {
//       _id: testCaseUnderRun._id,
//       testCaseId: rawTestCase.testCaseId,
//       globalTestCaseId: testCasId,
//       testRunModelId: testCaseUnderRun.testRunModelId,
//       testSuiteId: testCaseUnderRun.testSuiteId,
//       title: rawTestCase.title,
//       status: testCaseUnderRun.status,
//       priority: testCaseUnderRun.priority,
//       testAutomationStatus: testCaseUnderRun.testAutomationStatus,
//       tags: testCaseUnderRun.tags || [],
//       owner: testCaseUnderRun.owner,
//       preConditions: rawTestCase.preCondition || "",
//       steps: formattedSteps,
//       attachedFiles: testCaseUnderRun.attachedFiles || [],
//       __v: testCaseUnderRun.__v
//     };

//     // 5. Send response
//     res.status(200).json({
//       success: true,
//       testCases: [responseObject]
//     });

//   } catch (error: any) {
//     console.error('Error fetching test case:', error);
//     res.status(500).json({ message: 'Internal server error', error: error.message });
//   }
// };

const generateNextDefectId = async () => {
  try {
    const defect = await TestCaseUnderTestRunSchemaModel
      .findOne({ defectId: { $regex: /^TD\d+$/ } })
      .sort({ createdAt: -1 })
      .lean();

    if (!defect || !defect.defectId) {
      return 'TR001'; // Start from TR001
    }

    const match = defect.defectId.match(/^TD(\d+)$/);
    const nextNumber = match ? parseInt(match[1], 10) + 1 : 1;
    const padded = nextNumber.toString().padStart(3, '0');

    return `TD${padded}`;
  } catch (error) {
    throw new Error(`Database Error: ${(error as Error).message}`);
  }
};

export const addDefectToStep = async (req: Request, res: Response) => {
  const { TestCaseIdUnderTestRunId } = req.params;
  const { defectData, stepId, status } = req.body;
  const projectId = req.headers['project-id'] as string;


  try {
    const testCase = await TestCaseUnderTestRunSchemaModel.findById(TestCaseIdUnderTestRunId);
    if (!testCase) {
      res.status(404).json({ message: 'Test case not found' }); return
    }
    const newDefect = await TestStepsDefectModel.create({
      defectId: await generateNextDefectId(),
      projectId,
      TestCaseIdUnderTestRunId,
      stepCaseId: stepId,
      actualResult: defectData.actualResult,
      timeSpent: defectData.timeSpent,
      title: defectData.title,
      milestone: defectData.milestone,
      status,
      severity: defectData.severity,
      assignee: defectData.assignee,
    });

    // 2. testStepsDetails is a Mongoose DocumentArray, no initialization needed

    // 3. Check if step already exists
    const existingStep = testCase.testStepsDetails.find((step: any) =>
      step.stepId?.toString() === stepId
    );

    if (existingStep) {
      // Update existing step's status
      existingStep.stepStatus = status;
    } else {
      // Add new step entry
      testCase.testStepsDetails.push({
        stepId,
        stepStatus: status
      });
    }

    // 4. Save updated testCase
    await testCase.save();

    res.status(201).json({
      message: 'Defect created and associated with the test step successfully',
      defect: newDefect,
    });

  } catch (error) {
    console.error('Error creating defect:', error);
    res.status(500).json({ message: 'Internal server error', error });
  }
};

export const getDefectsByTestCaseIdUnderTestRunId = async (req: Request, res: Response) => {
  try {
    const { TestCaseIdUnderTestRunId } = req.params;
    const { stepCaseId, projectId } = req.query;

    if (!TestCaseIdUnderTestRunId || !mongoose.Types.ObjectId.isValid(TestCaseIdUnderTestRunId as string)) {
      res.status(400).json({ message: 'Invalid or missing testCaseId' }); return;
    }

    const query: any = { TestCaseIdUnderTestRunId: TestCaseIdUnderTestRunId };

    if (stepCaseId && mongoose.Types.ObjectId.isValid(stepCaseId as string)) {
      query.stepCaseId = stepCaseId;
    }

    const defects = await TestStepsDefectModel.find(query)
      // .populate('TestCaseIdUnderTestRunId')
      // .populate('stepCaseId')
      .exec();

    res.status(200).json({ data: defects }); return;
  } catch (error) {
    console.error('Error fetching defects:', error);
    res.status(500).json({ message: 'Server Error', error }); return;
  }
};

export const getTestCaseUnderTestRunHistory = async (req: Request, res: Response) => {
  const { globalTestCaseId } = req.params;
  const { projectId } = req.query;

  try {
    const testCases = await TestCaseUnderTestRunSchemaModel.find({ globalTestCaseId })
      .select('title status testCaseId _id testRunModelId globalTestCaseId testRunModelId')
      .populate({
        path: 'testRunModelId',
        select: 'title testRunId updatedAt _id', // only these fields will be included
      })
      .lean();

    if (!testCases.length) {
      res.status(200).json({ success: true, message: 'No test cases found with the given testCaseId' }); return;
    }

    const formatted = testCases.map((tc) => {
      const testRun = tc.testRunModelId as unknown as ITestRun;

      return {
        testRunModelId: testRun?._id,
        testCaseUnderTestRunModelId: tc?._id,
        globalTestCaseId: tc?.globalTestCaseId,
        testRunId: testRun?.testRunId || null,
        testRunTitle: testRun?.title || null,
        testRunUpdatedAt: testRun?.updatedAt || null,
        testCaseId: tc?.testCaseId,
        status: tc?.status,
      };
    });

    res.status(200).json({ success: true, data: formatted });
  } catch (error) {
    console.error('Error fetching test cases:', error);
    res.status(500).json({ message: 'Server error', error });
  }
};

export const addTestStepStatusToTestCaseUnderTestRun = async (req: Request, res: Response) => {
  try {
    const { TestCaseUnderTestRunId } = req.params;
    const { stepStatus, stepId } = req.body;

    const allowedStatuses = ['passed', 'skipped', 'invalid'];

    if (!allowedStatuses.includes(stepStatus)) {
      res.status(400).json({ error: 'Invalid stepStatus. Must be one of: passed, skipped, invalid.' });
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(TestCaseUnderTestRunId)) {
      res.status(400).json({ error: 'Invalid testCaseId.' });
      return;
    }

    if (!mongoose.Types.ObjectId.isValid(stepId)) {
      res.status(400).json({ error: 'Invalid stepId.' });
      return;
    }

    // Try to update if stepId already exists
    const updateResult = await TestCaseUnderTestRunSchemaModel.findOneAndUpdate(
      {
        _id: TestCaseUnderTestRunId,
        'testStepsDetails.stepId': stepId,
      },
      {
        $set: {
          'testStepsDetails.$.stepStatus': stepStatus,
        },
      },
      { new: true }
    );

    if (updateResult) {
      res.status(200).json({
        message: 'Existing test step updated successfully.',
        data: updateResult,
      });
      return;
    }

    // If not found, push new step
    const pushResult = await TestCaseUnderTestRunSchemaModel.findByIdAndUpdate(
      TestCaseUnderTestRunId,
      {
        $push: {
          testStepsDetails: {
            stepId,
            stepStatus,
          },
        },
      },
      { new: true }
    );

    if (!pushResult) {
      res.status(404).json({ error: 'Test case not found.' });
      return;
    }

    res.status(201).json({
      message: 'New test step added successfully.',
      stepId,
      data: pushResult,
    });
  } catch (error) {
    console.error('Error adding/updating test step:', error);
    res.status(500).json({ error: 'Internal server error.' });
  }
};

export const updateTestStepStatus = async (req: Request, res: Response) => {
  try {
    const { stepId } = req.params;
    const { stepStatus, id } = req.body;

    const allowedStatuses = ['passed', 'skipped', 'invalid'];

    if (!allowedStatuses.includes(stepStatus)) {
      res.status(400).json({
        error: 'Invalid stepStatus. Allowed values: passed, skipped, invalid.',
      }); return;
    }

    if (!mongoose.Types.ObjectId.isValid(id) || !mongoose.Types.ObjectId.isValid(stepId)) {
      res.status(400).json({ error: 'Invalid testCaseId or stepId.' }); return;
    }

    const updatedTestCase = await TestCaseUnderTestRunSchemaModel.findOneAndUpdate(
      {
        _id: id,
        'testStepsDetails.stepId': stepId,
      },
      {
        $set: {
          'testStepsDetails.$.stepStatus': stepStatus,
        },
      },
      { new: true }
    );

    if (!updatedTestCase) {
      res.status(404).json({
        error: 'Test case or test step not found.',
      }); return;
    }

    res.status(200).json({
      message: 'Step status updated successfully.',
      data: updatedTestCase,
    }); return;
  } catch (error) {
    console.error('Error updating step status:', error);
    res.status(500).json({
      error: 'Internal server error.',
    }); return;
  }
};

export const TestCaseUnderTestRunUserAssignment = async (req: Request, res: Response) => {
  try {
    const { testCaseUnderTestRunId } = req.params;
    const { assignedTo } = req.body;
    const projectId = req.headers['project-id'] as string;

    // Validate input
    if (!assignedTo) {
      res.status(400).json({ error: 'assignedTo is required.' }); return;
    }

    if (!mongoose.Types.ObjectId.isValid(assignedTo)) {
      res.status(400).json({ error: 'Invalid assignedTo ID.' }); return;
    }

    if (!mongoose.Types.ObjectId.isValid(testCaseUnderTestRunId)) {
      res.status(400).json({ error: 'Invalid testCaseUnderTestRunId.' }); return;
    }

    // Perform update
    const updatedTestCase = await TestCaseUnderTestRunSchemaModel.findOneAndUpdate(
      {
        _id: testCaseUnderTestRunId,
        projectId: new mongoose.Types.ObjectId(projectId),
      },
      {
        $set: { assignedTo: new mongoose.Types.ObjectId(assignedTo) },
      },
      { new: true }
    );

    if (!updatedTestCase) {
      res.status(404).json({ error: 'Test case not found or project mismatch.' }); return;
    }

    res.status(200).json({
      success: true,
      message: 'Assigned user updated successfully.',
      // data: updatedTestCase
    });

  } catch (error) {
    res.status(500).json({
      error: 'Internal server error',
      details: (error as Error).message
    }); return;
  }
};
