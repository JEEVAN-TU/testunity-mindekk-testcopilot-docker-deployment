import express from "express";
import {
    getTestCaseStatusSummary,
    getAutomationCoverageStats,
    getTestCaseSourceDistribution,
    getDefectLogsByTimeRange,
    getTestCaseGenerationGrowth,
    getDefectPercentageByProject,
    getCostSavingData,
    getTestCompletionImpact, //impact
    getTestSummaryStatus,
    getAutomationCoveragev2,
    debugListTestCases,
} from "../controllers/dashboard/dashboardController";

const dashboard = express.Router();

dashboard.get("/getTestCaseStatusSummary", getTestCaseStatusSummary); //overview  done
dashboard.get("/getAutomationCoveragev2", getAutomationCoveragev2);//automation done
dashboard.get("/getAutomationCoverageStats", getAutomationCoverageStats);//automation done
dashboard.get("/getTestCaseSourceDistribution", getTestCaseSourceDistribution); //generations by done
dashboard.get("/getDefectLogsByTimeRange", getDefectLogsByTimeRange);//defect logs
// dashboard.get("/getTestCaseGenerationGrowth", getTestCaseGenerationGrowth); //automation
dashboard.get("/getDefectPercentageByProject", getDefectPercentageByProject); // defect percentage
dashboard.get("/getCostSavingData", getCostSavingData); //cost saving   
dashboard.get("/getTestCompletionImpact", getTestCompletionImpact); //impact
dashboard.get("/getTestSummaryStatus", getTestSummaryStatus); // progress

// Debug endpoint to list test cases
dashboard.get("/debug/test-cases/:projectId", debugListTestCases);

export default dashboard;



// import { TestCaseModel } from '../models/TestCaseModel'; // Adjust the path
// import mongoose from 'mongoose';

// type DateWindow = {
//   start: Date;
//   end: Date;
// };

// /**
//  * Helper to get percentage of AUTOMATED test cases in a time window
//  */
// const getAutomatedPercentage = async (
//   projectId: string,
//   { start, end }: DateWindow
// ): Promise<number> => {
//   const totalCount = await TestCaseModel.countDocuments({
//     projectId: new mongoose.Types.ObjectId(projectId),
//     createdAt: { $gte: start, $lt: end },
//   });

//   if (totalCount === 0) return 0;

//   const automatedCount = await TestCaseModel.countDocuments({
//     projectId: new mongoose.Types.ObjectId(projectId),
//     automationStatus: 'AUTOMATED',
//     createdAt: { $gte: start, $lt: end },
//   });

//   return (automatedCount / totalCount) * 100;
// };

// /**
//  * Main function to get percentage difference
//  */
// export const getPercentDifference = async (
//   projectId: string,
//   now: Date,
//   window1Start: Date,
//   window2Start: Date
// ): Promise<number> => {
//   const window1 = { start: window1Start, end: now };
//   const window2 = { start: window2Start, end: window1Start };

//   const percent1 = await getAutomatedPercentage(projectId, window1);
//   const percent2 = await getAutomatedPercentage(projectId, window2);

//   if (percent2 === 0 && percent1 > 0) return 100; // Complete jump from 0 to X
//   if (percent2 === 0 && percent1 === 0) return 0; // No change at all

//   const percentChange = ((percent1 - percent2) / percent2) * 100;
//   return Number(percentChange.toFixed(2));
// };
// if (filter === '1day') {
//   const now = new Date();
//   const window1Start = new Date(now.getTime() - 24 * 60 * 60 * 1000);
//   const window2Start = new Date(now.getTime() - 48 * 60 * 60 * 1000);

//   const percent = await getPercentDifference(projectId, now, window1Start, window2Start);
//   console.log('Automation percent change:', percent);
// }
