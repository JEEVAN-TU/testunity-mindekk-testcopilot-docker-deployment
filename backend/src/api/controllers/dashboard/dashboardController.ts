import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { TestCaseUnderTestRunSchemaModel } from '../../models/testCasesUnderTestRun.model';
import { TestCaseModel } from '../../models/testCases.model';
import { TestStepsDefectModel } from '../../models/testCaseStepsDefect.model';

// Debug endpoint to list all test cases
export const listAllTestCases = async (req: Request, res: Response) => {
  try {
    const projectId = req.params.projectId;
    
    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid projectId' 
      });
    }

    // Get raw test cases with all fields
    const testCases = await TestCaseModel.find({
      projectId: new mongoose.Types.ObjectId(projectId)
    }).lean();

    // Type assertion to handle the Mongoose document type
    type TestCaseType = {
      _id: any;
      title?: string;
      automationStatus?: string;
      projectId: any;
      createdAt?: Date;
      updatedAt?: Date;
      [key: string]: any;
    };

    console.log('First test case (raw):', testCases[0]); // Debug log

    return res.status(200).json({
      success: true,
      count: testCases.length,
      testCases: (testCases as unknown as TestCaseType[]).map(tc => {
        // Log each test case to see its structure
        console.log('Test case fields:', Object.keys(tc));
        
        // Get the title or use a default
        const nameField = tc.title || 'Unnamed';
        
        // Check if the test case is automated based on automationStatus
        const isAutomated = tc.automationStatus === 'AUTOMATED';
        
        return {
          _id: tc._id,
          name: nameField,
          isAutomated: isAutomated,
          automationStatus: tc.automationStatus || 'NOT_AUTOMATED',
          projectId: tc.projectId,
          createdAt: tc.createdAt,
          updatedAt: tc.updatedAt,
          // Include all fields for debugging
          _raw: tc
        };
      })
    });
  } catch (error: any) {
    console.error('Error listing test cases:', error);
    return res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch test cases',
      details: error.message 
    });
  }
};

export const getTestCaseStatusSummary = async (req: Request, res: Response) => {
  const projectId = req.headers['project-id'] as string;
  const filter = req.query.filter as string; // 12months, 30days, 7days, 1day

  if (!mongoose.Types.ObjectId.isValid(projectId)) {
    res.status(400).json({ error: 'Invalid projectId' }); return;
  }

  // Determine startDate based on filter
  let startDate: Date | null = null;
  const now = new Date();

  switch (filter) {
    case '12months':
      startDate = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
      break;
    case '30days':
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      break;
    case '7days':
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      break;
    case '1day':
      startDate = new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000);
      break;
  }
  let percent
  if (filter === '1day') {
    const window1Start = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const window2Start = new Date(now.getTime() - 48 * 60 * 60 * 1000);
    percent = await getExecutedTestCasesPercentDifference(projectId, now, window1Start, window2Start);
  }
  if (filter === '7days') {
    const MS_IN_DAY = 24 * 60 * 60 * 1000;
    const window1Start = new Date(now.getTime() - 7 * MS_IN_DAY); // 7 days ago
    const window2Start = new Date(now.getTime() - 14 * MS_IN_DAY); // 14 days ago
    percent = await getExecutedTestCasesPercentDifference(projectId, now, window1Start, window2Start);
  }

  if (filter === '30days') {
    const window1Start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);  // 30 days ago
    const window2Start = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);  // 60 days ago
    percent = await getExecutedTestCasesPercentDifference(projectId, now, window1Start, window2Start);
  }

  if (filter === '12months') {
    const window1Start = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());   // 12 months ago
    const window2Start = new Date(now.getFullYear() - 2, now.getMonth(), now.getDate());   // 24 months ago
    percent = await getExecutedTestCasesPercentDifference(projectId, now, window1Start, window2Start);
  }
  try {
    const matchConditions: any = {
      projectId: new mongoose.Types.ObjectId(projectId)
    };

    if (startDate) {
      matchConditions.createdAt = { $gte: startDate };
    }

    const totalTestCases = await TestCaseUnderTestRunSchemaModel.countDocuments(matchConditions);
    const summary = await TestCaseUnderTestRunSchemaModel.aggregate([
      { $match: matchConditions },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);

    const result = {
      passed: 0,
      failed: 0,
      blocked: 0,
      totalTestCases,
      percent,
    };

    for (const item of summary) {
      const status = item._id;
      if (['passed', 'failed', 'blocked'].includes(status)) {
        result[status as 'passed' | 'failed' | 'blocked'] = item.count;
      }
    }

    res.status(200).json(result);
  } catch (error) {
    console.error('Error fetching test case status summary:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

const getExecutedTestCasesPercentDifference = async (projectId: string, now: Date, window1Start: Date, window2Start: Date) => {
  // const window1Start = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  // const window2Start = new Date(now.getTime() - 48 * 60 * 60 * 1000);

  const [window1Data, window2Data] = await Promise.all([
    TestCaseUnderTestRunSchemaModel.aggregate([
      {
        $match: {
          projectId: new mongoose.Types.ObjectId(projectId),
          createdAt: { $gte: window1Start }
        }
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]),
    TestCaseUnderTestRunSchemaModel.aggregate([
      {
        $match: {
          projectId: new mongoose.Types.ObjectId(projectId),
          createdAt: {
            $gte: window2Start,
            $lt: window1Start
          }
        }
      },
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ])
  ]);

  const sumCounts = (data: any[]) =>
    data.reduce((sum, item) => {
      if (['passed', 'failed', 'blocked'].includes(item._id)) {
        return sum + item.count;
      }
      return sum;
    }, 0);

  const total1 = sumCounts(window1Data);
  const total2 = sumCounts(window2Data);
  const percentDifference = calcPercentDiff(total2, total1);

  return { percentDifference };
};

const calcPercentDiff = (oldVal: number, newVal: number): number => {
  if (oldVal === 0) return newVal === 0 ? 0 : 100;
  return ((newVal - oldVal) / oldVal) * 100;
};

function formatHoursToReadableTime(hours: number): string {
  const totalMinutes = Math.round(hours * 60);
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  return `${h}h ${m}m`;
}

// export const getAutomationCoveragev2 = async (req: Request, res: Response) => {
//   try {
//     const projectId = req.headers['project-id'] as string;

//     if (!projectId) {
//       res.status(400).json({ error: 'Project ID is required in headers.' }); return;
//     }

//     const filter = { projectId };

//     const totalTestCases = await TestCaseModel.countDocuments(filter);

//     const automatedCount = await TestCaseModel.countDocuments({
//       ...filter,
//       automationStatus: 'AUTOMATED',
//     });

//     const notAutomatedCount = totalTestCases - automatedCount;

//     const percentAutomated =
//       totalTestCases > 0
//         ? parseFloat(((automatedCount / totalTestCases) * 100).toFixed(2))
//         : 0;

//     res.status(200).json({
//       totalTestCases,
//       automatedCount,
//       notAutomatedCount,
//       percentAutomated,
//     });
//     return;
//   } catch (error) {
//     console.error('Error fetching automation coverage:', error);
//     res.status(500).json({ error: 'Internal server error' });
//     return;
//   }
// };




export const getAutomationCoveragev2 = async (req: Request, res: Response) => {
  try {
    const projectId = req.headers['project-id'] as string;
    const timeRange = req.query.filter as string | undefined;

    if (!projectId) {
      return res.status(400).json({ error: 'Project ID is required in headers.' });
    }

    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      return res.status(400).json({ error: 'Invalid project ID format.' });
    }

    // Build the base query
    const matchQuery: any = { 
      projectId: new mongoose.Types.ObjectId(projectId) 
    };

    // Handle time-based filtering
    let startDate: Date | null = null;
    const now = new Date();
    let percent = 0;

    // Calculate percent difference if time range is specified
    if (timeRange) {
      switch (timeRange) {
        case '1day': {
          const window1Start = new Date(now.getTime() - 24 * 60 * 60 * 1000);
          const window2Start = new Date(now.getTime() - 48 * 60 * 60 * 1000);
          percent = await getPercentDifference(projectId, now, window1Start, window2Start);
          startDate = window1Start;
          break;
        }
        case '7days': {
          const MS_IN_DAY = 24 * 60 * 60 * 1000;
          const window1Start = new Date(now.getTime() - 7 * MS_IN_DAY);
          const window2Start = new Date(now.getTime() - 14 * MS_IN_DAY);
          percent = await getPercentDifference(projectId, now, window1Start, window2Start);
          startDate = window1Start;
          break;
        }
        case '30days': {
          const window1Start = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
          const window2Start = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000);
          percent = await getPercentDifference(projectId, now, window1Start, window2Start);
          startDate = window1Start;
          break;
        }
        case '12months': {
          const window1Start = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
          const window2Start = new Date(now.getFullYear() - 2, now.getMonth(), now.getDate());
          percent = await getPercentDifference(projectId, now, window1Start, window2Start);
          startDate = window1Start;
          break;
        }
      }
    }

    // Add date filter to query if startDate is set
    if (startDate) {
      matchQuery.createdAt = { $gte: startDate };
    }

    // Get all test cases that match the query
    const testCases = await TestCaseModel.find(matchQuery).lean();
    
    // Calculate counts
    const totalTestCases = testCases.length;
    const automatedCount = testCases.filter(tc => tc.automationStatus === 'AUTOMATED').length;
    const notAutomatedCount = totalTestCases - automatedCount;
    const percentAutomated = totalTestCases > 0 
      ? parseFloat(((automatedCount / totalTestCases) * 100).toFixed(2))
      : 0;

    return res.status(200).json({
      success: true,
      totalTestCases,
      automatedCount,
      notAutomatedCount,
      percentAutomated,
      percentChange: percent,
    });
  } catch (error) {
    console.error('Error in getAutomationCoveragev2:', error);
    return res.status(500).json({ 
      success: false,
      error: 'Internal server error',
      details: error instanceof Error ? error.message : 'Unknown error'
    });
  }
};
type DateWindow = {
  start: Date;
  end: Date;
};

/**
 * Get count of AUTOMATED test cases in a given window
 */
const getAutomatedCount = async (
  projectId: string,
  { start, end }: DateWindow
): Promise<number> => {
  return await TestCaseModel.countDocuments({
    projectId: new mongoose.Types.ObjectId(projectId),
    automationStatus: 'AUTOMATED',
    createdAt: { $gte: start, $lt: end },
  });
};

/**
 * Calculate percent change in AUTOMATED test cases count between two windows
 */
export const getPercentDifference = async (
  projectId: string,
  now: Date,
  window1Start: Date,
  window2Start: Date
): Promise<number> => {
  const window1 = { start: window1Start, end: now };
  const window2 = { start: window2Start, end: window1Start };

  const count1 = await getAutomatedCount(projectId, window1);
  const count2 = await getAutomatedCount(projectId, window2);

  if (count2 === 0) {
    if (count1 === 0) return 0;
    return 100; // or optionally: `return Infinity` to indicate jump from 0
  }

  const percentChange = ((count1 - count2) / count2) * 100;
  return Number(percentChange.toFixed(2));
};





// Debug endpoint to list all test cases
export const debugListTestCases = async (req: Request, res: Response) => {
  try {
    const projectId = req.params.projectId;
    
    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      return res.status(400).json({ 
        success: false, 
        error: 'Invalid projectId' 
      });
    }

    // Use type assertion to specify the shape of the returned documents
    const testCases = await TestCaseModel.find({
      projectId: new mongoose.Types.ObjectId(projectId)
    }).lean() as Array<{
      _id: any;
      name?: string;
      isAutomated?: boolean;
      projectId: any;
      createdAt?: Date;
      updatedAt?: Date;
      [key: string]: any;
    }>;

    return res.status(200).json({
      success: true,
      count: testCases.length,
      testCases: testCases.map(tc => ({
        _id: tc._id,
        name: tc.name || 'Unnamed',
        isAutomated: tc.isAutomated || false,
        projectId: tc.projectId,
        createdAt: tc.createdAt,
        updatedAt: tc.updatedAt
      }))
    });
  } catch (error: any) { // Add type annotation for error
    console.error('Error in debugListTestCases:', error);
    return res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch test cases',
      details: error?.message || 'Unknown error'
    });
  }
};

export const getAutomationCoverageStats = async (req: Request, res: Response) => {
  try {
    const projectId = req.headers['project-id'] as string;
    const filter = req.query.filter as string; // 12months, 30days, 7days, 1day


    if (!mongoose.Types.ObjectId.isValid(projectId)) {
      const errorMsg = `Invalid projectId: ${projectId}`;
      return res.status(400).json({ 
        success: false, 
        error: errorMsg 
      });
    }

    // Determine startDate based on filter
    let startDate: Date | null = null;
    const now = new Date();

    switch (filter) {
      case '12months':
        startDate = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
        break;
      case '30days':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '7days':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '1day':
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        break;
      default:
    }

    // Build the base query
    const matchQuery: any = { 
      projectId: new mongoose.Types.ObjectId(projectId) 
    };
    
    if (startDate) {
      matchQuery.createdAt = { $gte: startDate };
    }


    // Get all test cases that match the query
    const testCases = await TestCaseModel.find(matchQuery).lean();
    
    // Count automated and manual test cases
    const automatedCount = testCases.filter(tc => tc.automationStatus === 'AUTOMATED').length;
    const manualCount = testCases.filter(tc => tc.automationStatus !== 'AUTOMATED').length;
    
    const totalTestCases = automatedCount + manualCount;
    
    // Calculate automation coverage percentage
    const automationCoveragePercent = totalTestCases > 0
      ? parseFloat(((automatedCount / totalTestCases) * 100).toFixed(2))
      : 0;

    // Calculate growth percentage
    let growthPercent = 0;
    if (filter && filter !== 'all') {
      const previousData = await getAutomationCoverageForPreviousPeriod(projectId, filter);
      if (previousData.totalTestCases > 0) {
        const previousCoverage = (previousData.automatedCount / previousData.totalTestCases) * 100;
        growthPercent = parseFloat((automationCoveragePercent - previousCoverage).toFixed(2));
      }
    }

    // Calculate time metrics (keeping existing time calculations if needed)
    const aiTimePerTestCase = 0.0167;     // ~1 min
    const manualTimePerTestCase = 0.0833; // ~5 min
    const totalAiTime = automatedCount * aiTimePerTestCase;
    const totalManualTime = manualCount * manualTimePerTestCase;
    const combinedManualTimeEquivalent = totalTestCases * manualTimePerTestCase;
    const actualTimeSpent = totalAiTime + totalManualTime;
    const timeSaved = combinedManualTimeEquivalent - actualTimeSpent;
    const timeSavedPercent = totalTestCases > 0
      ? parseFloat(((timeSaved / combinedManualTimeEquivalent) * 100).toFixed(2))
      : 0;

    return res.status(200).json({
      success: true,
      data: {
        totalTestCases,
        automatedCount,
        manualCount,
        automationCoveragePercent,
        growthPercent,
        timeMetrics: {
          timeSaved: {
            hours: parseFloat(timeSaved.toFixed(2)),
            readable: formatHoursToReadableTime(timeSaved)
          },
          timeSavedPercent,
          totalTimeSpent: {
            hours: parseFloat(actualTimeSpent.toFixed(2)),
            readable: formatHoursToReadableTime(actualTimeSpent)
          }
        },
        lastUpdated: new Date()
      }
    });
  } catch (error) {
    console.error('Error in getAutomationCoverageStats:', error instanceof Error ? error.message : 'Unknown error');
    return res.status(500).json({ 
      success: false, 
      error: 'Failed to fetch automation coverage stats' 
    });
  }
};

// Helper function to get automation coverage data for the previous period
async function getAutomationCoverageForPreviousPeriod(projectId: string, currentFilter: string) {
  const now = new Date();
  let startDate: Date;
  let endDate: Date = now;

  // Calculate the date range for the previous period
  switch (currentFilter) {
    case '1day':
      startDate = new Date(now);
      startDate.setDate(now.getDate() - 2); // Previous day's data
      endDate = new Date(now);
      endDate.setDate(now.getDate() - 1);
      break;
    case '7days':
      startDate = new Date(now);
      startDate.setDate(now.getDate() - 14); // 7 days before the current 7-day period
      endDate = new Date(now);
      endDate.setDate(now.getDate() - 7);
      break;
    case '30days':
      startDate = new Date(now);
      startDate.setDate(now.getDate() - 60); // 30 days before the current 30-day period
      endDate = new Date(now);
      endDate.setDate(now.getDate() - 30);
      break;
    case '12months':
      startDate = new Date(now.getFullYear() - 2, now.getMonth(), now.getDate());
      endDate = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
      break;
    default:
      startDate = new Date(0); // Beginning of time
  }

  const [automatedCount, manualCount] = await Promise.all([
    TestCaseModel.countDocuments({
      projectId: new mongoose.Types.ObjectId(projectId),
      isAutomated: true,
      createdAt: { $gte: startDate, $lt: endDate }
    }),
    TestCaseModel.countDocuments({
      projectId: new mongoose.Types.ObjectId(projectId),
      isAutomated: false,
      createdAt: { $gte: startDate, $lt: endDate }
    })
  ]);

  return {
    automatedCount,
    manualCount,
    totalTestCases: automatedCount + manualCount,
    startDate,
    endDate
  };
}

type GrowthFilter = '1day' | '7days' | '30days' | '12months';

interface TestCaseGrowthResult {
  currentCount: number;
  previousCount: number;
  growthPercent: number;
}

export const getTestCaseGenerationGrowthForProject = async (
  projectId: string,
  // filter: GrowthFilter
  filter: any
): Promise<TestCaseGrowthResult> => {
  if (!mongoose.Types.ObjectId.isValid(projectId)) {
    throw new Error('Invalid projectId');
  }

  const now = new Date();
  let currentStart: Date;
  let previousStart: Date;
  let previousEnd: Date;

  switch (filter) {
    case '1day':
      currentStart = new Date(now);
      currentStart.setHours(0, 0, 0, 0);
      previousStart = new Date(currentStart);
      previousStart.setDate(previousStart.getDate() - 1);
      previousEnd = new Date(currentStart);
      break;

    case '7days':
      currentStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      previousStart = new Date(currentStart.getTime() - 7 * 24 * 60 * 60 * 1000);
      previousEnd = new Date(currentStart);
      break;

    case '30days':
      currentStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      previousStart = new Date(currentStart.getTime() - 30 * 24 * 60 * 60 * 1000);
      previousEnd = new Date(currentStart);
      break;

    case '12months':
      currentStart = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
      previousStart = new Date(currentStart);
      previousStart.setFullYear(previousStart.getFullYear() - 1);
      previousEnd = new Date(currentStart);
      break;

    default:
      throw new Error('Invalid filter. Use 1day, 7days, 30days, or 12months');
  }

  const [currentCount, previousCount] = await Promise.all([
    TestCaseModel.countDocuments({
      projectId,
      createdAt: { $gte: currentStart }
    }),
    TestCaseModel.countDocuments({
      projectId,
      createdAt: { $gte: previousStart, $lt: previousEnd }
    })
  ]);

  let growthPercent = 0;

  if (previousCount === 0 && currentCount > 0) {
    growthPercent = 100;
  } else if (previousCount > 0) {
    growthPercent = ((currentCount - previousCount) / previousCount) * 100;
  }

  return {
    currentCount,
    previousCount,
    growthPercent: parseFloat(growthPercent.toFixed(2))
  };
};









export const getTestCaseGenerationGrowth = async (req: Request, res: Response) => {
  const projectId = req.headers['project-id'] as string;
  const filter = req.query.filter as string; // '1day', '7days', '30days', '12months'

  if (!mongoose.Types.ObjectId.isValid(projectId)) {
    res.status(400).json({ error: 'Invalid projectId' }); return;
  }

  const now = new Date();
  let currentStart: Date;
  let previousStart: Date;
  let previousEnd: Date;

  switch (filter) {
    case '1day':
      currentStart = new Date(now);
      currentStart.setHours(0, 0, 0, 0);
      previousStart = new Date(currentStart);
      previousStart.setDate(previousStart.getDate() - 1);
      previousEnd = new Date(currentStart);
      break;

    case '7days':
      currentStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      previousStart = new Date(currentStart.getTime() - 7 * 24 * 60 * 60 * 1000);
      previousEnd = new Date(currentStart);
      break;

    case '30days':
      currentStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      previousStart = new Date(currentStart.getTime() - 30 * 24 * 60 * 60 * 1000);
      previousEnd = new Date(currentStart);
      break;

    case '12months':
      currentStart = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
      previousStart = new Date(currentStart);
      previousStart.setFullYear(previousStart.getFullYear() - 1);
      previousEnd = new Date(currentStart);
      break;

    default:
      res.status(400).json({ error: 'Invalid filter. Use 1day, 7days, 30days, or 12months' }); return;
  }

  try {
    const [currentCount, previousCount] = await Promise.all([
      TestCaseModel.countDocuments({
        projectId,
        createdAt: { $gte: currentStart }
      }),
      TestCaseModel.countDocuments({
        projectId,
        createdAt: { $gte: previousStart, $lt: previousEnd }
      })
    ]);

    let growthPercent = 0;

    if (previousCount === 0 && currentCount > 0) {
      growthPercent = 100;
    } else if (previousCount > 0) {
      growthPercent = ((currentCount - previousCount) / previousCount) * 100;
    }

    res.status(200).json({
      currentCount,
      previousCount,
      growthPercent: parseFloat(growthPercent.toFixed(2))
    });
  } catch (err) {
    console.error('Error in getTestCaseGenerationGrowth:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getTestCaseSourceDistribution = async (req: Request, res: Response) => {
  const projectId = req.headers['project-id'] as string;
  const filter = req.query.filter as '12months' | '30days' | '7days' | '1day';

  if (!mongoose.Types.ObjectId.isValid(projectId)) {
    res.status(400).json({ error: 'Invalid projectId' });
    return;
  }

  // Determine date filter
  let startDate: Date | null = null;
  const now = new Date();

  switch (filter) {
    case '12months':
      startDate = new Date(now.setFullYear(now.getFullYear() - 1));
      break;
    case '30days':
      startDate = new Date(now.setDate(now.getDate() - 30));
      break;
    case '7days':
      startDate = new Date(now.setDate(now.getDate() - 7));
      break;
    case '1day':
      startDate = new Date(now.setDate(now.getDate() - 1));
      break;
  }

  try {
    const matchQuery: any = {
      projectId: new mongoose.Types.ObjectId(projectId),
      isAiGenerated: true
    };

    if (startDate) {
      matchQuery.createdAt = { $gte: startDate };
    }

    const aggregationResult = await TestCaseModel.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: '$sourceType',
          count: { $sum: 1 }
        }
      },
      {
        $sort: { count: -1 }
      }
    ]);

    const total = aggregationResult.reduce((acc, item) => acc + item.count, 0);

    const response = aggregationResult.map(item => ({
      source: item._id,
      count: item.count,
      percentage: total > 0 ? parseFloat(((item.count / total) * 100).toFixed(2)) : 0
    }));

    res.status(200).json({ success: true, message: 'Data retrived succesfully', response });
  } catch (error) {
    console.error('Error fetching source distribution:', error);
    res.status(500).json({ error: 'Internal Server Error' });
  }
};

export const getDefectLogsByTimeRange = async (req: Request, res: Response) => {
  try {
    const { filter } = req.query;
    const projectId = req.headers['project-id'] as string;

    if (!projectId || !mongoose.Types.ObjectId.isValid(projectId as string)) {
      res.status(400).json({ error: 'Invalid or missing projectId' }); return;
    }

    const now = new Date();
    let startDate: Date;
    let groupBy: any;
    let dateFormat: any;

    switch (filter) {
      case '12months':
        startDate = new Date(now.getFullYear(), now.getMonth() - 11, 1);
        groupBy = {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
        };
        dateFormat = {
          $dateToString: { format: '%Y-%m', date: '$createdAt' },
        };
        break;

      case '30days':
      case '7days':
        startDate = new Date(now);
        startDate.setDate(now.getDate() - (filter === '30days' ? 29 : 6));
        groupBy = {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
          day: { $dayOfMonth: '$createdAt' },
        };
        dateFormat = {
          $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
        };
        break;

      case '1day':
        startDate = new Date(now.getTime() - 24 * 60 * 60 * 1000);
        groupBy = {
          year: { $year: '$createdAt' },
          month: { $month: '$createdAt' },
          day: { $dayOfMonth: '$createdAt' },
          hour: { $hour: '$createdAt' },
        };
        dateFormat = {
          $dateToString: { format: '%Y-%m-%d %H:00', date: '$createdAt' },
        };
        break;

      default:
        res.status(400).json({ error: 'Invalid filter. Use one of: 12months, 30days, 7days, 1day' }); return;
    }

    const results = await TestStepsDefectModel.aggregate([
      {
        $match: {
          projectId: new mongoose.Types.ObjectId(projectId as string),
          createdAt: { $gte: startDate },
        },
      },
      {
        $group: {
          _id: groupBy,
          date: { $first: dateFormat },
          count: { $sum: 1 },
        },
      },
      {
        $sort: { date: 1 },
      },
      {
        $project: {
          _id: 0,
          date: 1,
          count: 1,
        },
      },
    ]);

    res.status(200).json({ projectId, filter, results });
  } catch (err) {
    console.error('Error in defect count aggregation:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getDefectPercentageByProject = async (req: Request, res: Response) => {
  try {
    const projectId = req.headers['project-id'] as string;
    const filter = req.query.filter as string;

    if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
      res.status(400).json({ error: 'Invalid or missing projectId' }); return;
    }

    const projectObjectId = new mongoose.Types.ObjectId(projectId);
    const now = new Date();
    let defectCount = 0;
    let percentChange = 0;

    // Always get total test case count
    const totalTestCaseCount = await TestCaseUnderTestRunSchemaModel.countDocuments({ projectId: projectObjectId });

    if (['30days', '7days', '1day', '12months'].includes(filter)) {
      let recentStart!: Date;
      let recentEnd!: Date;
      let previousStart!: Date;
      let previousEnd!: Date;

      if (filter === '30days') {
        recentEnd = new Date(now);
        recentStart = new Date(now);
        recentStart.setDate(now.getDate() - 29);

        previousEnd = new Date(now);
        previousEnd.setDate(now.getDate() - 30);
        previousStart = new Date(now);
        previousStart.setDate(now.getDate() - 59);

      } else if (filter === '7days') {
        recentEnd = new Date(now);
        recentStart = new Date(now);
        recentStart.setDate(now.getDate() - 6);

        previousEnd = new Date(now);
        previousEnd.setDate(now.getDate() - 7);
        previousStart = new Date(now);
        previousStart.setDate(now.getDate() - 13);

      } else if (filter === '1day') {
        recentEnd = new Date(now);
        recentStart = new Date(now);
        recentStart.setDate(now.getDate() - 1);

        previousEnd = new Date(now);
        previousEnd.setDate(now.getDate() - 1);
        previousStart = new Date(now);
        previousStart.setDate(now.getDate() - 2);

      } else if (filter === '12months') {
        recentEnd = new Date(now);
        recentStart = new Date(now);
        recentStart.setMonth(now.getMonth() - 11); // Last 12 months

        previousEnd = new Date(recentStart);
        previousEnd.setDate(previousEnd.getDate() - 1);

        previousStart = new Date(previousEnd);
        previousStart.setMonth(previousStart.getMonth() - 11);
        previousStart.setDate(1); // Ensure full month start
      }

      const [recentDefects, previousDefects] = await Promise.all([
        TestStepsDefectModel.countDocuments({
          projectId: projectObjectId,
          createdAt: { $gte: recentStart, $lte: recentEnd },
        }),
        TestStepsDefectModel.countDocuments({
          projectId: projectObjectId,
          createdAt: { $gte: previousStart, $lte: previousEnd },
        }),
      ]);

      defectCount = recentDefects;

      const recentDefectPercentage = totalTestCaseCount === 0
        ? 0
        : (recentDefects / totalTestCaseCount) * 100;

      const previousDefectPercentage = totalTestCaseCount === 0
        ? 0
        : (previousDefects / totalTestCaseCount) * 100;

      percentChange = parseFloat((recentDefectPercentage - previousDefectPercentage).toFixed(2));
    } else {
      // No filter: count all defects
      defectCount = await TestStepsDefectModel.countDocuments({ projectId: projectObjectId });
    }

    const defectPercentage = totalTestCaseCount === 0
      ? 0
      : parseFloat(((defectCount / totalTestCaseCount) * 100).toFixed(2));

    res.status(200).json({
      projectId,
      testCaseCount: totalTestCaseCount,
      defectCount,
      defectPercentage,
      percentChange,
    });
  } catch (err) {
    console.error('Error in calculating defect percentage:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};


// export const getDefectPercentageByProject = async (req: Request, res: Response) => {
//   try {
//     const projectId = req.headers['project-id'] as string;
//     const filter = req.query.filter as string;

//     if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
//       res.status(400).json({ error: 'Invalid or missing projectId' }); return;
//     }

//     const projectObjectId = new mongoose.Types.ObjectId(projectId);
//     const now = new Date();
//     let defectCount = 0;
//     let percentChange = 0;

//     // Always get total test case count
//     const totalTestCaseCount = await TestCaseUnderTestRunSchemaModel.countDocuments({ projectId: projectObjectId });

//     if (['30days', '7days', '1day'].includes(filter)) {
//       let recentStart: Date, recentEnd: Date, previousStart: Date, previousEnd: Date;

//       if (filter === '30days') {
//         recentEnd = new Date(now);
//         recentStart = new Date(now);
//         recentStart.setDate(now.getDate() - 29);

//         previousEnd = new Date(now);
//         previousEnd.setDate(now.getDate() - 30);
//         previousStart = new Date(now);
//         previousStart.setDate(now.getDate() - 59);
//       } else if (filter === '7days') {
//         recentEnd = new Date(now);
//         recentStart = new Date(now);
//         recentStart.setDate(now.getDate() - 6);

//         previousEnd = new Date(now);
//         previousEnd.setDate(now.getDate() - 7);
//         previousStart = new Date(now);
//         previousStart.setDate(now.getDate() - 13);
//       } else {
//         // '1day'
//         recentEnd = new Date(now);
//         recentStart = new Date(now);
//         recentStart.setDate(now.getDate() - 1);

//         previousEnd = new Date(now);
//         previousEnd.setDate(now.getDate() - 1);
//         previousStart = new Date(now);
//         previousStart.setDate(now.getDate() - 2);
//       }

//       const [recentDefects, previousDefects] = await Promise.all([
//         TestStepsDefectModel.countDocuments({
//           projectId: projectObjectId,
//           createdAt: { $gte: recentStart, $lte: recentEnd },
//         }),
//         TestStepsDefectModel.countDocuments({
//           projectId: projectObjectId,
//           createdAt: { $gte: previousStart, $lte: previousEnd },
//         }),
//       ]);

//       defectCount = recentDefects;

//       const recentDefectPercentage = totalTestCaseCount === 0
//         ? 0
//         : (recentDefects / totalTestCaseCount) * 100;

//       const previousDefectPercentage = totalTestCaseCount === 0
//         ? 0
//         : (previousDefects / totalTestCaseCount) * 100;

//       percentChange = parseFloat((recentDefectPercentage - previousDefectPercentage).toFixed(2));
//     } else {
//       // No filter: count all defects
//       defectCount = await TestStepsDefectModel.countDocuments({ projectId: projectObjectId });
//     }

//     const defectPercentage = totalTestCaseCount === 0
//       ? 0
//       : parseFloat(((defectCount / totalTestCaseCount) * 100).toFixed(2));

//     res.status(200).json({
//       projectId,
//       testCaseCount: totalTestCaseCount,
//       defectCount,
//       defectPercentage,
//       percentChange,
//     });
//   } catch (err) {
//     console.error('Error in calculating defect percentage:', err);
//     res.status(500).json({ error: 'Internal server error' });
//   }
// };


// export const getDefectPercentageByProject = async (req: Request, res: Response) => {
//   try {
//     const projectId = req.headers['project-id'] as string;
//     const filter = req.query.filter as string;

//     if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
//       res.status(400).json({ error: 'Invalid or missing projectId' }); return;
//     }

//     const projectObjectId = new mongoose.Types.ObjectId(projectId);
//     const now = new Date();
//     let defectCount = 0;
//     let percentChange = 0;

//     // Always get total test case count
//     const totalTestCaseCount = await TestCaseUnderTestRunSchemaModel.countDocuments({ projectId: projectObjectId });

//     if (filter === '30days') {
//       // Define recent and previous date ranges
//       const recentStart = new Date();
//       recentStart.setDate(now.getDate() - 29); // Last 30 days

//       const previousStart = new Date();
//       previousStart.setDate(now.getDate() - 59); // 60 days ago
//       const previousEnd = new Date();
//       previousEnd.setDate(now.getDate() - 30);   // 31 days ago

//       // Count defects for both periods
//       const [recentDefects, previousDefects] = await Promise.all([
//         TestStepsDefectModel.countDocuments({
//           projectId: projectObjectId,
//           createdAt: { $gte: recentStart, $lte: now },
//         }),
//         TestStepsDefectModel.countDocuments({
//           projectId: projectObjectId,
//           createdAt: { $gte: previousStart, $lte: previousEnd },
//         }),
//       ]);

//       defectCount = recentDefects;

//       const recentDefectPercentage = totalTestCaseCount === 0
//         ? 0
//         : (recentDefects / totalTestCaseCount) * 100;

//       const previousDefectPercentage = totalTestCaseCount === 0
//         ? 0
//         : (previousDefects / totalTestCaseCount) * 100;

//       percentChange = parseFloat((recentDefectPercentage - previousDefectPercentage).toFixed(2));
//     } else {
//       // No filter: count all defects
//       defectCount = await TestStepsDefectModel.countDocuments({ projectId: projectObjectId });
//     }

//     const defectPercentage = totalTestCaseCount === 0
//       ? 0
//       : parseFloat(((defectCount / totalTestCaseCount) * 100).toFixed(2));

//     res.status(200).json({
//       projectId,
//       testCaseCount: totalTestCaseCount,
//       defectCount,
//       defectPercentage,
//       percentChange,
//     });
//   } catch (err) {
//     console.error('Error in calculating defect percentage:', err);
//     res.status(500).json({ error: 'Internal server error' });
//   }
// };


// function formatHoursToReadableTime(hours: number): string {
//     const totalMinutes = Math.round(hours * 60);
//     const h = Math.floor(totalMinutes / 60);
//     const m = totalMinutes % 60;
//     return `${h}h ${m}m`;
// }

// export const getDefectPercentageByProject = async (req: Request, res: Response) => {
//     try {
//         const projectId = req.headers['project-id'] as string;
//         if (!projectId || !mongoose.Types.ObjectId.isValid(projectId as string)) {
//             res.status(400).json({ error: 'Invalid or missing projectId' }); return;
//         }

//         const projectObjectId = new mongoose.Types.ObjectId(projectId as string);

//         const [testCaseCount, defectCount] = await Promise.all([
//             TestCaseUnderTestRunSchemaModel.countDocuments({ projectId: projectObjectId }),
//             TestStepsDefectModel.countDocuments({ projectId: projectObjectId }),
//         ]);

//         const defectPercentage =
//             testCaseCount === 0 ? 0 : parseFloat(((defectCount / testCaseCount) * 100).toFixed(2));

//         res.status(200).json({
//             projectId,
//             testCaseCount,
//             defectCount,
//             defectPercentage,
//         });
//     } catch (err) {
//         console.error('Error in calculating defect percentage:', err);
//         res.status(500).json({ error: 'Internal server error' });
//     }
// };
export const getCostSavingData = async (req: Request, res: Response) => {
  try {
    const projectId = req.headers['project-id'] as string;
    const filter = req.query.filter as string || '12months';

    if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
      res.status(400).json({ error: 'Invalid or missing projectId' }); return;
    }

    const projectObjectId = new mongoose.Types.ObjectId(projectId);
    const currentDate = new Date();
    const costPerTestCase = 100;

    let matchStartDate: Date;
    let groupFormat: string; // $dateToString format for aggregation

    switch (filter) {
      case '30days':
        matchStartDate = new Date(currentDate);
        matchStartDate.setDate(currentDate.getDate() - 29);
        groupFormat = '%Y-%m-%d';
        break;
      case '7days':
        matchStartDate = new Date(currentDate);
        matchStartDate.setDate(currentDate.getDate() - 6);
        groupFormat = '%Y-%m-%d';
        break;
      case '1day':
        matchStartDate = new Date(currentDate);
        matchStartDate.setHours(currentDate.getHours() - 23);
        groupFormat = '%Y-%m-%d %H:00';
        break;
      case '12months':
      default:
        matchStartDate = new Date(currentDate.getFullYear(), 0, 1); // Jan 1st
        groupFormat = '%m'; // month number
        break;
    }

    const testCases = await TestCaseModel.aggregate([
      {
        $match: {
          projectId: projectObjectId,
          createdAt: { $gte: matchStartDate }
        }
      },
      {
        $project: {
          period: {
            $dateToString: { format: groupFormat, date: "$createdAt" }
          },
          isAiGenerated: 1
        }
      },
      {
        $group: {
          _id: { period: "$period", isAiGenerated: "$isAiGenerated" },
          count: { $sum: 1 }
        }
      }
    ]);

    // Prepare data map
    const dataMap: Record<string, { ai: number; manual: number }> = {};

    for (const entry of testCases) {
      const period = entry._id.period;
      const isAI = entry._id.isAiGenerated;
      if (!dataMap[period]) {
        dataMap[period] = { ai: 0, manual: 0 };
      }
      if (isAI) {
        dataMap[period].ai += entry.count;
      } else {
        dataMap[period].manual += entry.count;
      }
    }

    let responseData;

    if (filter === '12months') {
      responseData = Array.from({ length: 12 }, (_, i) => {
        const key = (i + 1).toString().padStart(2, '0'); // "01" to "12"
        const { ai, manual } = dataMap[key] || { ai: 0, manual: 0 };
        return {
          month: new Date(0, i).toLocaleString('default', { month: 'short' }),
          aiGeneratedTestCases: ai,
          manualTestCases: manual,
          savings: ai * costPerTestCase,
          manualCost: manual * costPerTestCase
        };
      });
    } else if (filter === '1day') {
      responseData = Array.from({ length: 24 }, (_, i) => {
        const date = new Date(currentDate);
        date.setHours(date.getHours() - (23 - i));
        const hourStr = date.toISOString().slice(0, 13); // "YYYY-MM-DDTHH"
        const formattedHour = `${hourStr.replace('T', ' ')}:00`;
        const { ai, manual } = dataMap[formattedHour] || { ai: 0, manual: 0 };
        return {
          hour: formattedHour,
          aiGeneratedTestCases: ai,
          manualTestCases: manual,
          savings: ai * costPerTestCase,
          manualCost: manual * costPerTestCase
        };
      });
    } else {
      // For 7days and 30days
      const days = filter === '30days' ? 30 : 7;
      responseData = Array.from({ length: days }, (_, i) => {
        const d = new Date();
        d.setDate(currentDate.getDate() - (days - 1 - i));
        const dateStr = d.toISOString().slice(0, 10);
        const { ai, manual } = dataMap[dateStr] || { ai: 0, manual: 0 };
        return {
          date: dateStr,
          aiGeneratedTestCases: ai,
          manualTestCases: manual,
          savings: ai * costPerTestCase,
          manualCost: manual * costPerTestCase
        };
      });
    }

    res.status(200).json({
      projectId,
      currency: 'INR',
      costPerTestCase,
      filter,
      data: responseData
    });
  } catch (error) {
    console.error("Error generating cost savings:", error);
    res.status(500).json({ error: 'Internal server error' });
  }
};











































































// export const getMonthlyCostSaving2 = async (req: Request, res: Response) => {
//   try {
//     const projectId = req.headers['project-id'] as string;

//     // if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
//     //   return res.status(400).json({ error: 'Invalid or missing projectId' });
//     // }

//     const projectObjectId = new mongoose.Types.ObjectId(projectId);
//     const currentDate = new Date();
//     const costPerTestCase = 100; // Assume 100 INR per manual test case

//     const startOfYear = new Date(currentDate.getFullYear(), 0, 1);

//     const testCases = await TestCaseModel.aggregate([
//       {
//         $match: {
//           projectId: projectObjectId,
//           createdAt: { $gte: startOfYear }
//         }
//       },
//       {
//         $project: {
//           month: { $month: "$createdAt" },
//           isAiGenerated: 1
//         }
//       },
//       {
//         $group: {
//           _id: { month: "$month", isAiGenerated: "$isAiGenerated" },
//           count: { $sum: 1 }
//         }
//       }
//     ]);

//     // Initialize monthly buckets
//     const monthlyMap: Record<number, { ai: number; manual: number }> = {};
//     for (let i = 1; i <= 12; i++) {
//       monthlyMap[i] = { ai: 0, manual: 0 };
//     }

//     // Fill in actual data
//     for (const entry of testCases) {
//       const month = entry._id.month;
//       const isAI = entry._id.isAiGenerated;
//       if (isAI) {
//         monthlyMap[month].ai += entry.count;
//       } else {
//         monthlyMap[month].manual += entry.count;
//       }
//     }

//     const savingsByMonth = Array.from({ length: 12 }, (_, i) => {
//       const monthNumber = i + 1;
//       const { ai, manual } = monthlyMap[monthNumber];
//       return {
//         month: new Date(0, i).toLocaleString('default', { month: 'short' }),
//         aiGeneratedTestCases: ai,
//         manualTestCases: manual,
//         savings: ai * costPerTestCase,
//         manualCost: manual * costPerTestCase
//       };
//     });

//     res.status(200).json({
//       projectId,
//       currency: 'INR',
//       costPerTestCase,
//       savingsByMonth
//     });
//   } catch (error) {
//     console.error("Error generating cost savings:", error);
//     res.status(500).json({ error: 'Internal server error' });
//   }
// };

// export const getMonthlyCostSaving = async (req: Request, res: Response) => {
//   try {
//     const projectId = req.headers['project-id'] as string;

//     if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
//       res.status(400).json({ error: 'Invalid or missing projectId' }); return;
//     }

//     const projectObjectId = new mongoose.Types.ObjectId(projectId);
//     const currentDate = new Date();
//     const manualTestCaseCost = 100; // INR

//     const startOfYear = new Date(currentDate.getFullYear(), 0, 1);

//     // Fetch AI-generated test cases for this year
//     const aiTestCases = await TestCaseModel.aggregate([
//       {
//         $match: {
//           projectId: projectObjectId,
//           isAiGenerated: true,
//           createdAt: { $gte: startOfYear }
//         }
//       },
//       {
//         $group: {
//           _id: { month: { $month: "$createdAt" } },
//           count: { $sum: 1 }
//         }
//       },
//       {
//         $sort: { "_id.month": 1 }
//       }
//     ]);

//     // Build response for all months (Jan to Dec)
//     const savingsByMonth = Array.from({ length: 12 }, (_, i) => {
//       const monthData = aiTestCases.find(item => item._id.month === i + 1);
//       const testCount = monthData ? monthData.count : 0;
//       const saving = testCount * manualTestCaseCost;
//       return {
//         month: new Date(0, i).toLocaleString('default', { month: 'short' }),
//         aiGeneratedTestCases: testCount,
//         savings: saving
//       };
//     });

//     res.status(200).json({
//       projectId,
//       savingsByMonth,
//       manualTestCaseCost,
//       currency: "INR"
//     });
//   } catch (error) {
//     console.error("Error generating cost savings chart:", error);
//     res.status(500).json({ error: 'Internal server error' });
//   }
// };

export const getTestCompletionImpact = async (req: Request, res: Response) => {
  try {
    const projectId = req.headers['project-id'] as string;
    const filter = req.query.filter as string || '12months';

    // if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
    //   return res.status(400).json({ error: 'Invalid or missing projectId' });
    // }

    const projectObjectId = new mongoose.Types.ObjectId(projectId);
    const now = new Date();
    let startDate: Date;
    let groupBy: 'month' | 'day';

    switch (filter) {
      case '30days':
        startDate = new Date(now);
        startDate.setDate(startDate.getDate() - 29);
        groupBy = 'day';
        break;

      case '7days':
        startDate = new Date(now);
        startDate.setDate(startDate.getDate() - 6);
        groupBy = 'day';
        break;

      case '1day':
        startDate = new Date(now);
        startDate.setHours(0, 0, 0, 0);
        groupBy = 'day';
        break;

      case '12months':
      default:
        startDate = new Date(now.getFullYear(), 0, 1); // Jan 1st of current year
        groupBy = 'month';
        break;
    }

    // Mongo pipeline
    const results = await TestCaseUnderTestRunSchemaModel.aggregate([
      {
        $match: {
          projectId: projectObjectId,
          createdAt: { $gte: startDate }
        }
      },
      {
        $project: {
          group: groupBy === 'month'
            ? { $month: '$createdAt' }
            : {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$createdAt'
              }
            },
          status: 1
        }
      },
      {
        $group: {
          _id: '$group',
          total: { $sum: 1 },
          untested: {
            $sum: {
              $cond: [{ $eq: ['$status', 'untested'] }, 1, 0]
            }
          }
        }
      },
      {
        $sort: { _id: 1 }
      }
    ]);

    // Format output
    const data = results.map(r => {
      const total = r.total;
      const untested = r.untested;
      const completed = total - untested;

      return {
        [groupBy === 'month' ? 'month' : 'date']:
          groupBy === 'month'
            ? new Date(0, r._id - 1).toLocaleString('default', { month: 'short' })
            : r._id,
        total,
        untested,
        completionPercent: total === 0 ? 0 : parseFloat(((completed / total) * 100).toFixed(2))
      };
    });

    res.status(200).json({
      projectId,
      filter,
      data
    });

  } catch (error) {
    console.error('Error calculating test completion impact:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getMonthlyTestCompletion2 = async (req: Request, res: Response) => { //impact
  try {
    const projectId = req.headers['project-id'] as string;

    const projectObjectId = new mongoose.Types.ObjectId(projectId);
    const currentYear = new Date().getFullYear();
    const startOfYear = new Date(currentYear, 0, 1);

    // Aggregate to get count of total and untested test cases grouped by month
    const results = await TestCaseUnderTestRunSchemaModel.aggregate([
      {
        $match: {
          projectId: projectObjectId,
          createdAt: { $gte: startOfYear }
        }
      },
      {
        $project: {
          month: { $month: "$createdAt" },
          status: 1
        }
      },
      {
        $group: {
          _id: "$month",
          total: { $sum: 1 },
          untested: {
            $sum: {
              $cond: [{ $eq: ["$status", "untested"] }, 1, 0]
            }
          }
        }
      }
    ]);

    // Map results to month-wise structure
    const monthlyData: {
      month: string;
      total: number;
      untested: number;
      completionPercent: number;
    }[] = [];

    for (let i = 1; i <= 12; i++) {
      const monthResult = results.find(r => r._id === i);
      const total = monthResult?.total || 0;
      const untested = monthResult?.untested || 0;
      const completed = total - untested;

      monthlyData.push({
        month: new Date(0, i - 1).toLocaleString('default', { month: 'short' }),
        total,
        untested,
        completionPercent: total === 0 ? 0 : parseFloat(((completed / total) * 100).toFixed(2))
      });
    }

    res.status(200).json({
      projectId,
      year: currentYear,
      data: monthlyData
    });

  } catch (error) {
    console.error("Error calculating monthly test completion:", error);
    res.status(500).json({ error: 'Internal server error' });
  }
};

export const getTestSummaryStatus = async (req: Request, res: Response) => { //progress
  try {
    const projectId = req.headers['project-id'] as string;
    const filter = req.query.filter as string || '12months';

    // if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
    //   return res.status(400).json({ error: 'Invalid or missing projectId' });
    // }

    const projectObjectId = new mongoose.Types.ObjectId(projectId);
    const now = new Date();
    let startDate: Date;
    let groupBy: 'month' | 'day';

    switch (filter) {
      case '30days':
        startDate = new Date(now);
        startDate.setDate(startDate.getDate() - 29);
        groupBy = 'day';
        break;
      case '7days':
        startDate = new Date(now);
        startDate.setDate(startDate.getDate() - 6);
        groupBy = 'day';
        break;
      case '1day':
        startDate = new Date(now);
        startDate.setHours(0, 0, 0, 0);
        groupBy = 'day';
        break;
      case '12months':
      default:
        startDate = new Date(now.getFullYear(), 0, 1); // Jan 1st of current year
        groupBy = 'month';
        break;
    }

    const results = await TestCaseUnderTestRunSchemaModel.aggregate([
      {
        $match: {
          projectId: projectObjectId,
          createdAt: { $gte: startDate }
        }
      },
      {
        $project: {
          group: groupBy === 'month'
            ? { $month: '$createdAt' }
            : {
              $dateToString: {
                format: '%Y-%m-%d',
                date: '$createdAt'
              }
            },
          isUntested: { $eq: ['$status', 'untested'] }
        }
      },
      {
        $group: {
          _id: '$group',
          finished: {
            $sum: {
              $cond: [{ $eq: ['$isUntested', false] }, 1, 0]
            }
          },
          unfinished: {
            $sum: {
              $cond: [{ $eq: ['$isUntested', true] }, 1, 0]
            }
          }
        }
      },
      {
        $sort: { _id: 1 }
      }
    ]);

    // Normalize response
    let response: {
      month?: string;
      date?: string;
      finished: number;
      unfinished: number;
    }[] = [];

    if (groupBy === 'month') {
      const monthMap = new Map<number, { finished: number; unfinished: number }>();
      results.forEach(r => {
        monthMap.set(r._id, {
          finished: r.finished,
          unfinished: r.unfinished
        });
      });

      for (let i = 1; i <= 12; i++) {
        const monthName = new Date(0, i - 1).toLocaleString('default', { month: 'short' });
        const data = monthMap.get(i) || { finished: 0, unfinished: 0 };
        response.push({
          month: monthName,
          ...data
        });
      }

    } else {
      response = results.map(r => ({
        date: r._id,
        finished: r.finished,
        unfinished: r.unfinished
      }));
    }

    res.status(200).json({
      projectId,
      filter,
      data: response
    });

  } catch (error) {
    console.error('Error fetching test case progress:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};


export const getTestSummaryStatus2 = async (req: Request, res: Response) => { //progress
  try {
    const projectId = req.headers['project-id'] as string;
    const filter = req.query.filter as string || '12months';

    if (!projectId || !mongoose.Types.ObjectId.isValid(projectId)) {
      res.status(400).json({ error: 'Invalid or missing projectId' }); return;
    }

    const projectObjectId = new mongoose.Types.ObjectId(projectId);
    const now = new Date();
    let startDate: Date;

    switch (filter) {
      case '30days':
        startDate = new Date(now);
        startDate.setDate(startDate.getDate() - 29);
        break;

      case '7days':
        startDate = new Date(now);
        startDate.setDate(startDate.getDate() - 6);
        break;

      case '1day':
        startDate = new Date(now);
        startDate.setHours(0, 0, 0, 0);
        break;

      case '12months':
      default:
        startDate = new Date(now.getFullYear(), 0, 1); // Jan 1st of current year
        break;
    }

    const results = await TestCaseUnderTestRunSchemaModel.aggregate([
      {
        $match: {
          projectId: projectObjectId,
          createdAt: { $gte: startDate }
        }
      },
      {
        $group: {
          _id: null,
          total: { $sum: 1 },
          untested: {
            $sum: {
              $cond: [{ $eq: ['$status', 'untested'] }, 1, 0]
            }
          }
        }
      }
    ]);

    const total = results[0]?.total || 0;
    const untested = results[0]?.untested || 0;
    const completed = total - untested;
    const completionPercent = total === 0 ? 0 : parseFloat(((completed / total) * 100).toFixed(2));

    res.status(200).json({
      projectId,
      filter,
      total,
      untested,
      completed,
      completionPercent
    });

  } catch (error) {
    console.error('Error fetching test summary status:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
};
