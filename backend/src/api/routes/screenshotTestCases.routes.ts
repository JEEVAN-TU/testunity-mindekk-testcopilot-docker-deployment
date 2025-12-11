import express from "express";
import {
     generateTestCasesForScreenshot, 
     updateScreenshotTestCases, 
     deleteScreenshotTestCases,
     generateTestCasesFromFlow
} from "../controllers/screenshotTestCases/screenshotTestCases.controller";
import { authenticateToken, authorizeProjectRole } from '../middleware/auth'

const screenshotRouter = express.Router();

screenshotRouter.post('/generateTestCasesForScreenshot', generateTestCasesForScreenshot);
screenshotRouter.post('/generateTestCasesFromFlow', generateTestCasesFromFlow);
screenshotRouter.patch('/updateScreenshotTestCases/:testCaseId', updateScreenshotTestCases);
screenshotRouter.delete('/DeleteScreenshotTestCases/:testCaseId', deleteScreenshotTestCases);

export default screenshotRouter;