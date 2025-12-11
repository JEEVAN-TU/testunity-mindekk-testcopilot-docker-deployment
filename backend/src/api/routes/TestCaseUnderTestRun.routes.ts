import express from "express";
import {
    getTestCasesUnderTestRunByGlobalTestCaseId,
    addDefectToStep,
    getTestCaseUnderTestRunHistory,
    getDefectsByTestCaseIdUnderTestRunId,
    updateTestStepStatus,
    addTestStepStatusToTestCaseUnderTestRun,
    TestCaseUnderTestRunUserAssignment,
} from "../controllers/testCaseUnderTestRun/testCaseUnderTestRun.controller";
import { authenticateToken, authorizeProjectRole } from '../middleware/auth'

const testCaseUnderTestRunRouter = express.Router();

testCaseUnderTestRunRouter.get("/getTestCasesUnderTestRunByGlobalTestCaseId/:globalTestCaseId", authenticateToken, getTestCasesUnderTestRunByGlobalTestCaseId); //pi
testCaseUnderTestRunRouter.patch("/TestCaseUnderTestRunUserAssignment/:testCaseUnderTestRunId", TestCaseUnderTestRunUserAssignment); //pi

//defects routes
testCaseUnderTestRunRouter.post("/addDefectToStep/:TestCaseIdUnderTestRunId", authenticateToken, addDefectToStep);//pi
testCaseUnderTestRunRouter.get("/getTestCaseUnderTestRunHistory/:globalTestCaseId", authenticateToken, getTestCaseUnderTestRunHistory); //pi
testCaseUnderTestRunRouter.get("/getDefectsByTestCaseIdUnderTestRunId/:TestCaseIdUnderTestRunId", authenticateToken, getDefectsByTestCaseIdUnderTestRunId); //pi

testCaseUnderTestRunRouter.patch("/addTestStepStatusToTestCaseUnderTestRun/:TestCaseUnderTestRunId",  addTestStepStatusToTestCaseUnderTestRun);//pi
testCaseUnderTestRunRouter.patch("/updateTestStepStatus/:stepId",  updateTestStepStatus);//pi

export default testCaseUnderTestRunRouter;