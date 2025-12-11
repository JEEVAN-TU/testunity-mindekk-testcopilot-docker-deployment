import { Request, Response } from 'express';
import { TestSuiteModel } from '../../models/testSuits.model';
import TestRunModel from '../../models/testRun.model';
import { TestCaseModel } from '../../models/testCases.model';
import mongoose from 'mongoose';

export const createTestSuite = async (req: Request, res: Response) => {
  try {
    const { title, testRunId, totalCases, executedCases } = req.body;
    // const { projectId } = req.query;
    const projectId = req.headers['project-id'] as string;


    if (!title) {
      res.status(400).json({ success: false, message: 'Title is required' }); return;
    }

    const testSuite = new TestSuiteModel({
      projectId,
      title,
      testRunId,
      totalCases: totalCases || 0,
      executedCases: executedCases || 0
    });

    const savedTestSuite = await testSuite.save();
    res.status(200).json({
      success: true,
      data: savedTestSuite
    }); return;
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      res.status(400).json({ message: error.message }); return;
    }
    res.status(500).json({ message: 'Server error', error });
  }
};

export const getTestSuiteWithCaseSummaries = async (req: Request, res: Response) => {
  const { testSuiteId } = req.params;

  // Extract filters from query
  const {
    testCaseId,
    title,
    priority,
    status,
    typeOfTestCase,
    createdBy,
    assignedTo,
    createdWithin,
    search,
    page,
    limit,
    projectId
  } = req.query;

  if (!testSuiteId || !mongoose.Types.ObjectId.isValid(testSuiteId)) {
    res.status(400).json({ message: "Invalid or missing testSuiteId" }); return;
  }

  try {
    // Find test suite first, scoped to the project
    const testSuite = await TestSuiteModel.findOne({
      _id: testSuiteId,
      projectId: projectId || req.headers['project-id']
    }).lean();

    if (!testSuite) {
      res.status(404).json({ message: "Test Suite not found" }); return;
    }

    // Build query to filter test cases within the test suite
    const query: any = {
      _id: { $in: testSuite.testCases },
    };

    if (testCaseId && typeof testCaseId === 'string') {
      query.testCaseId = { $regex: new RegExp(testCaseId, 'i') };
    }

    if (title && typeof title === 'string') {
      query.title = { $regex: new RegExp(title, 'i') };
    }

    if (priority) query.priority = priority;
    if (status) {
      if (Array.isArray(status)) {
        query.status = { $in: status.map(s => new RegExp(`^${s}$`, 'i')) };
      } else {
        query.status = new RegExp(`^${status}$`, 'i');
      }
    }
    if (typeOfTestCase) {
      if (Array.isArray(typeOfTestCase)) {
        query.typeOfTestCase = { $in: typeOfTestCase.map(type => new RegExp(`^${type}$`, 'i')) };
      } else {
        query.typeOfTestCase = { $regex: new RegExp(`^${typeOfTestCase}$`, 'i') };
      }
    }
    if (createdBy && mongoose.Types.ObjectId.isValid(createdBy.toString())) {
      query.createdBy = createdBy;
    }
    if (assignedTo && mongoose.Types.ObjectId.isValid(assignedTo.toString())) {
      query.assignedTo = assignedTo;
    }

    // Created within time filter
    if (createdWithin) {
      const now = new Date();
      let dateThreshold: Date | null = null;

      switch (createdWithin) {
        case '24h':
          dateThreshold = new Date(now.getTime() - 24 * 60 * 60 * 1000); // 24 hours
          break;
        case '1w':
          dateThreshold = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000); // 1 week
          break;
        case '1m':
          dateThreshold = new Date(now.setMonth(now.getMonth() - 1)); // 1 month
          break;
        case '3m':
          dateThreshold = new Date(now.setMonth(now.getMonth() - 3)); // 3 months
          break;
        case '6m':
          dateThreshold = new Date(now.setMonth(now.getMonth() - 6)); // 6 months
          break;
        case '1y':
          dateThreshold = new Date(now.setFullYear(now.getFullYear() - 1)); // 1 year
          break;
        default:
          dateThreshold = null;
      }

      if (dateThreshold) {
        query.createdAt = { $gte: dateThreshold };
      }
    }

    // Text search across title or testCaseId
    if (search && typeof search === 'string') {
      const searchQuery = search.trim();
      if (searchQuery) {
        query.$or = [
          { title: { $regex: searchQuery, $options: "i" } },
          { testCaseId: { $regex: searchQuery, $options: "i" } },
        ];
      }
    }

    const pageNumber = parseInt(page as string, 10) || 1;
    const limitNumber = parseInt(limit as string, 10) || 10;
    const skip = (pageNumber - 1) * limitNumber;

    // Fetch test cases with filters
    const [filteredTestCases, totalCount] = await Promise.all([
      TestCaseModel.find(query)
        .select('testCaseId title status priority typeOfTestCase createdAt preCondition')
        .skip(skip)
        .limit(limitNumber)
        .lean(),
      TestCaseModel.countDocuments(query)
    ]);

    const totalPages = Math.ceil(totalCount / limitNumber);

    // Get the actual count of test cases from the database
    const actualTotalCases = await TestCaseModel.countDocuments({
      _id: { $in: testSuite.testCases },
      isDeleted: { $ne: true }
    });
    
    // Always update the test suite's totalCases to ensure it's accurate
    await TestSuiteModel.findByIdAndUpdate(
      testSuite._id,
      { $set: { totalCases: actualTotalCases } },
      { new: true }
    );

    res.status(200).json({
      success: true,
      data: {
        testSuiteId: testSuite._id,
        title: testSuite.title,
        totalCases: actualTotalCases, // Use the actual count from the testCases array
        executedCases: testSuite.executedCases,
        testCases: filteredTestCases,
        pagination: {
          totalCount,
          totalPages,
          currentPage: pageNumber,
          pageSize: limitNumber
        }
      }
    }); return;
  } catch (error: any) {
    console.error("Error fetching test suite with filters:", error);
    res.status(500).json({ message: "Server Error", error: error.message }); return;
  }
};

export const getTestSuitewithtestcases = async (req: Request, res: Response) => {
  try {
    // const { projectId } = req.query;
    const projectId = req.headers['project-id'] as string;
    if (!projectId) {
      res.status(400).json({
        success: false,
        message: 'select project before viewing test suites',
      }); return;
    }
    // const testSuites = await TestSuiteModel.find().lean();
    // const testCases = await TestCaseModel.find().lean();
    const testSuites = await TestSuiteModel.find({ projectId }).lean();
    const testCases = await TestCaseModel.find({ projectId }).lean();

    // Group test cases by testSuiteId
    const testCasesBySuite: Record<string, any[]> = {};
    testCases.forEach(testCase => {
      const suiteId = testCase.testSuiteId?.toString();
      if (!testCasesBySuite[suiteId]) {
        testCasesBySuite[suiteId] = [];
      }
      testCasesBySuite[suiteId].push(testCase);
    });

    // Attach testCases to their respective testSuites
    const enrichedSuites = testSuites.map(suite => ({
      ...suite,
      testCases: testCasesBySuite[suite._id.toString()] || [],
    }));

    res.status(200).json({
      success: true,
      data: enrichedSuites
    }); return;
  } catch (error) {
    console.error("Error fetching test suites:", error);
    res.status(500).json({
      success: false,
      message: 'Failed to fetch test suites',
      error: error instanceof Error ? error.message : error,
    }); return;
  }
};

export const updateTestSuite = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const updateData = req.body;
    const projectId = req.query.projectId || req.headers['project-id'];

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid ID format' }); return;
    }
    
    if (!projectId) {
      res.status(400).json({ message: 'Project ID is required' }); return;
    }

    // Prevent changing testRunId if it's provided in the update
    if (updateData.testRunId) {
      res.status(400).json({ message: 'Cannot change testRunId' }); return;
    }

    const updatedTestSuite = await TestSuiteModel.findOneAndUpdate(
      { _id: id, projectId },
      updateData,
      { new: true, runValidators: true }
    );

    if (!updatedTestSuite) {
      res.status(404).json({ message: 'Test suite not found' }); return;
    }

    res.status(200).json({ data: updatedTestSuite });
  } catch (error) {
    if (error instanceof mongoose.Error.ValidationError) {
      res.status(400).json({ message: error.message }); return;
    }
    res.status(500).json({ message: 'Server error', error });
  }
};

export const deleteTestSuite = async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const projectId = req.query.projectId || req.headers['project-id'];

    if (!mongoose.Types.ObjectId.isValid(id)) {
      res.status(400).json({ message: 'Invalid ID format' }); return;
    }
    
    if (!projectId) {
      res.status(400).json({ message: 'Project ID is required' }); return;
    }

    await TestCaseModel.updateMany(
      { testSuiteId: id },
      { $set: { isAssignedToSuites: false, testSuiteId: null } }
    );

    const deletedTestSuite = await TestSuiteModel.findOneAndDelete({
      _id: id,
      projectId
    });

    if (!deletedTestSuite) {
      res.status(404).json({ 
        message: 'Test suite not found or does not belong to this project' 
      }); return;
    }

    res.status(200).json({ message: 'Test suite deleted successfully' });
  } catch (error) {
    res.status(500).json({ message: 'Server error', error });
  }
};

export const assignTestSuitesToTestRun = async (req: Request, res: Response) => {
  try {
    const { testRunId } = req.params;
    const { testSuiteIds } = req.body;
    const projectId = req.query.projectId || req.headers['project-id'];
    
    if (!projectId) {
      res.status(400).json({
        success: false,
        message: "Project ID is required"
      }); return;
    }
    // Validate inputs
    if (!mongoose.isValidObjectId(testRunId)) {
      res.status(400).json({
        success: false,
        message: "Invalid Test Run ID format"
      }); return;
    }

    if (!Array.isArray(testSuiteIds) || testSuiteIds.length === 0) {
      res.status(400).json({
        success: false,
        message: "testSuiteIds must be a non-empty array"
      }); return;
    }

    // Validate all testSuiteIds
    const invalidIds = testSuiteIds.filter(id => !mongoose.isValidObjectId(id));
    if (invalidIds.length > 0) {
      res.status(400).json({
        success: false,
        message: "Contains invalid Test Suite IDs",
        invalidIds
      }); return;
    }

    // Verify test run exists and belongs to the project
    const testRun = await TestRunModel.findOne({ _id: testRunId, projectId });
    if (!testRun) {
      res.status(404).json({
        success: false,
        message: "Test Run not found or doesn't belong to this project"
      }); return;
    }

    // Verify all test suites belong to the same project before updating
    const testSuitesInProject = await TestSuiteModel.countDocuments({
      _id: { $in: testSuiteIds },
      projectId
    });

    if (testSuitesInProject !== testSuiteIds.length) {
      res.status(400).json({
        success: false,
        message: "One or more test suites don't belong to this project"
      }); return;
    }

    // Update test suites with the new testRunId
    const updateResult = await TestSuiteModel.updateMany(
      { _id: { $in: testSuiteIds }, projectId },
      { $set: { testRunId: new mongoose.Types.ObjectId(testRunId) } }
    );

    if (updateResult.matchedCount === 0) {
      res.status(404).json({
        success: false,
        message: "No matching test suites found to update"
      }); return;
    }

    res.status(200).json({
      success: true,
      message: `Updated ${updateResult.modifiedCount} test suites with Test Run ID ${testRunId}`,
        details: {
          matchedCount: updateResult.matchedCount,
          modifiedCount: updateResult.modifiedCount
        }
      }); return;

  } catch (error) {
    console.error('Error assigning test suites:', error);
    res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error instanceof Error ? error.message : 'Unknown error'
    }); return;
  }
};

export const searchTestCasesInTestSuite = async (req: Request, res: Response) => {
  try {
    const { testSuiteId } = req.params;

    const {
      testCaseId,
      title,
      projectId,
      createdById,
      assignedToId,
      priority,
      status,
      typeOfTestCase,
      search,
      createdWithin,
    } = req.query;

    // Validate testSuiteId
    if (!mongoose.isValidObjectId(testSuiteId)) {
      res.status(400).json({
        success: false,
        message: 'Invalid testSuiteId',
      }); return;
    }

    // Fetch the test suite
    const testSuite = await TestSuiteModel.findById(testSuiteId).lean();
    if (!testSuite) {
      res.status(404).json({
        success: false,
        message: 'Test suite not found',
      }); return;
    }

    // Build query
    const query: any = {
      _id: { $in: testSuite.testCases },
    };

    // Filters from query
    if (testCaseId && mongoose.isValidObjectId(testCaseId.toString())) {
      query._id = new mongoose.Types.ObjectId(testCaseId.toString());
    }

    if (title && typeof title === 'string') {
      query.title = { $regex: new RegExp(title, 'i') };
    }

    if (projectId && mongoose.Types.ObjectId.isValid(projectId.toString())) {
      query.projectId = new mongoose.Types.ObjectId(projectId.toString());
    }

    if (createdById && mongoose.Types.ObjectId.isValid(createdById.toString())) {
      query.createdBy = new mongoose.Types.ObjectId(createdById.toString());
    }

    if (assignedToId && mongoose.Types.ObjectId.isValid(assignedToId.toString())) {
      query.assignedTo = new mongoose.Types.ObjectId(assignedToId.toString());
    }

    if (priority && typeof priority === 'string') {
      query.priority = priority;
    }

    if (status && typeof status === 'string') {
      query.status = status;
    }

    if (typeOfTestCase && typeof typeOfTestCase === 'string') {
      query.typeOfTestCase = typeOfTestCase;
    }

    // Search on title or testCaseId
    if (search && typeof search === 'string') {
      const trimmedSearch = search.trim();
      if (trimmedSearch) {
        query.$or = [
          { title: { $regex: trimmedSearch, $options: 'i' } },
          { testCaseId: { $regex: trimmedSearch, $options: 'i' } }
        ];
      }
    }

    // Filter by creation date range
    if (createdWithin && typeof createdWithin === 'string') {
      const now = new Date();
      let fromDate = new Date(now);

      switch (createdWithin) {
        case '24h':
          fromDate.setHours(now.getHours() - 24);
          break;
        case '7d':
          fromDate.setDate(now.getDate() - 7);
          break;
        case '14d':
          fromDate.setDate(now.getDate() - 14);
          break;
        case '30d':
          fromDate.setDate(now.getDate() - 30);
          break;
      }

      query.createdAt = { $gte: fromDate };
    }

    const matchedCases = await TestCaseModel.find(query);

    res.status(200).json({
      success: true,
      message: 'Test cases retrieved successfully',
      count: matchedCases.length,
      data: matchedCases,
    }); return;
  } catch (error) {
    console.error('Error in searchTestCasesInTestSuite:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
      error: error instanceof Error ? error.message : 'Unknown error',
    }); return;
  }
};

export const removeTestCasesFromTestSuite = async (req: Request, res: Response) => {
  try {
    const { testSuiteId } = req.params;
    let { testCaseIds } = req.body;
    const projectId = req.query.projectId || req.headers['project-id'];

    console.log('🗑️ Remove test cases request:', { testSuiteId, testCaseIds, projectId });

    // Validate inputs
    if (!projectId) {
      console.error('❌ Project ID is missing');
      res.status(400).json({ success: false, message: 'Project ID is required' }); return;
    }

    if (!mongoose.Types.ObjectId.isValid(testSuiteId)) {
      res.status(400).json({ success: false, message: 'Invalid Test Suite ID.' }); return;
    }

    // Normalize testCaseIds to an array
    if (!Array.isArray(testCaseIds)) {
      testCaseIds = [testCaseIds];
    }

    // Filter only valid ObjectIds and convert them to ObjectId instances
    const validTestCaseIds = testCaseIds
      .filter((id: string) => mongoose.Types.ObjectId.isValid(id))
      .map((id: string) => new mongoose.Types.ObjectId(id));

    console.log('✅ Valid test case IDs:', validTestCaseIds);

    if (validTestCaseIds.length === 0) {
      console.error('❌ No valid test case IDs provided');
      res.status(400).json({ success: false, message: 'No valid testCaseIds provided.' }); return;
    }

    // First, get the current test suite to know how many test cases will be removed
    const testSuite = await TestSuiteModel.findById(testSuiteId);

    if (!testSuite) {
      console.error('❌ Test suite not found:', testSuiteId);
      res.status(404).json({ success: false, message: 'Test suite not found.' }); return;
    }

    console.log('📦 Current test suite:', { 
      id: testSuite._id, 
      title: testSuite.title, 
      totalCases: testSuite.totalCases,
      testCasesCount: testSuite.testCases.length 
    });

    // Count how many test cases will actually be removed (those that exist in the suite)
    const testCasesToRemove = testSuite.testCases.filter((id: mongoose.Types.ObjectId) =>
      validTestCaseIds.some((validId: mongoose.Types.ObjectId) => validId.equals(id))
    );

    const countToRemove = testCasesToRemove.length;
    console.log(`🔍 Found ${countToRemove} test case(s) to remove from suite`);

    // Update the test suite: remove testCaseIds from testCases array and decrement totalCases
    const updatedSuite = await TestSuiteModel.findByIdAndUpdate(
      testSuiteId,
      {
        $pullAll: { testCases: validTestCaseIds },
        $inc: { totalCases: -countToRemove } // Decrement totalCases by the number of removed test cases
      },
      { new: true }
    );

    if (!updatedSuite) {
      res.status(404).json({ success: false, message: 'Test suite not found.' }); return;
    }

    const updateResult = await TestCaseModel.updateMany(
      { _id: { $in: validTestCaseIds } },
      { $set: { isAssignedToSuites: false, testSuiteId: null } }
    );

    console.log('📝 Updated test cases:', updateResult);
    console.log('✅ Successfully removed test case(s) from suite');

    res.status(200).json({
      success: true,
      message: 'Test case(s) removed successfully from the test suite.',
      data: updatedSuite,
    });
  } catch (error) {
    console.error('❌ Error removing test cases:', error);
    res.status(500).json({ success: false, message: 'Internal server error.' }); return;
  }
};

export const getTestSuiteById = async (req: Request, res: Response) => {
  try {
    const id = req.params.id;
    const projectId = req.query.projectId || req.headers['project-id'];

    if (!projectId) {
      res.status(400).json({
        success: false,
        message: 'Project ID is required',
      }); return;
    }

    // First, get the test suite and populate the testCases array, scoped to the project
    const testsuite = await TestSuiteModel.findOne({
      _id: id,
      projectId
    })
      .select('_id title totalCases testCases createdAt')
      .populate('testCases');

    if (testsuite === null) {
      res.status(404).json({
        success: false,
        message: "No test suite found",
      }); return;
    }

    // Get the actual count of test cases from the database
    const actualTestCasesCount = await TestCaseModel.countDocuments({
      testSuiteId: id,
      isDeleted: { $ne: true }
    });
    
    // If there's a discrepancy between totalCases and actual test cases count, update it
    if (testsuite.totalCases !== actualTestCasesCount) {
      // Update the totalCases to match the actual count
      const updatedSuite = await TestSuiteModel.findByIdAndUpdate(
        id,
        { $set: { totalCases: actualTestCasesCount } },
        { new: true, select: '_id title totalCases createdAt' }
      );
      
      if (updatedSuite) {
        return res.status(200).json({
          success: true,
          data: {
            id: updatedSuite._id,
            title: updatedSuite.title,
            totalCases: actualTestCasesCount,
            createdAt: updatedSuite.createdAt
          },
        });
      }
    }

    res.status(200).json({
      success: true,
      data: {
        id: testsuite._id,
        title: testsuite.title,
        totalCases: actualTestCasesCount,
        createdAt: testsuite.createdAt
      },
    }); return;
  } catch (error: any) {
    res.status(500).json({ success: false, message: error.message }); return;
  }
};

export const getAllTestSuites = async (req: Request, res: Response) => {
  try {
    const projectId = req.headers['project-id'] as string;
    if (!projectId) {
      res.status(400).json({
        success: false,
        message: 'select project before viewing test suites',
      }); return;
    }
    const testSuites = await TestSuiteModel.find({ projectId })
      .lean();

    const formattedResponse = testSuites.map(suite => ({
      id: suite._id,
      title: suite.title
    }));

    res.status(200).json({
      success: true,
      data: formattedResponse
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Failed to fetch test suites.',
      error
    });
  }
};

export const getAllTestSuitesForProject = async (req: Request, res: Response) => {
  try {
    const projectId = req.headers['project-id'] as string;
    if (!projectId) {
      res.status(400).json({
        success: false,
        message: 'select project before viewing test suites',
      }); return;
    }

    if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
      res.status(400).json({
        success: false,
        message: "Valid project ID is required",
      }); return;
    }

    const testSuites = await TestSuiteModel.find({ projectId })
      .select('_id title projectId')
      .lean();

    if (!testSuites || testSuites.length === 0) {
      res.status(200).json({
        success: true,
        message: "No test suites found for this project",
        data: []
      }); return;
    }

    // Format the response to include only the required fields
    const formattedTestSuites = testSuites.map(suite => ({
      testSuiteId: suite._id,
      projectId: suite.projectId,
      name: suite.title
    }));

    res.status(200).json({
      success: true,
      data: formattedTestSuites
    }); return;
  } catch (error: any) {
    console.error("Error fetching test suites for project:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch test suites",
      error: error.message
    }); return;
  }
};
