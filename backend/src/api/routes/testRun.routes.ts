import express from "express";
import {
    createTestRun,
    getTestRun,
    updateTestRun,
    deleteTestRun,
    getTestRunsByTestPlanId,
    getTestRunDetails,
    startAndEndTestRun,
    updateTestCaseStatusforTestRun,
    removeTestCasesFromTestRun,
    searchTestCasesunderSuiteInRun,
    getTestRunProgress,
} from "../controllers/testRun/testRun.Controller";
import { authenticateToken, authorizeProjectRole } from '../middleware/auth'

const testRunRouter = express.Router();

testRunRouter.post("/createTestRun", authenticateToken, authenticateToken, authorizeProjectRole(["admin"]), createTestRun);//imp //pid

testRunRouter.get("/getTestRun", authenticateToken,  authorizeProjectRole(['admin', 'member']), getTestRun);  //pid
testRunRouter.get("/searchTestCasesunderSuiteInRun/:testRunId", authenticateToken,  authorizeProjectRole(['admin', 'member']), searchTestCasesunderSuiteInRun); //pid

testRunRouter.patch("/updateTestRun/:testRunId", authenticateToken, authorizeProjectRole(['admin', 'member']), updateTestRun); //pid
testRunRouter.patch("/updateTestCaseStatusforTestRun/:testRunId", authenticateToken, updateTestCaseStatusforTestRun);//pi

testRunRouter.delete("/deleteTestRun/:testRunId", authenticateToken, authorizeProjectRole(["admin"]), deleteTestRun); //pi
testRunRouter.delete("/removeTestCasesFromTestRun/:testRunId", authenticateToken,authorizeProjectRole(["admin"]), removeTestCasesFromTestRun); //pi

testRunRouter.get("/getTestRunsByTestPlanId/:testPlanId", authenticateToken,  authorizeProjectRole(['admin', 'member']), getTestRunsByTestPlanId); //pi
testRunRouter.get("/getTestRunDetails",authenticateToken,  authorizeProjectRole(['admin', 'member']),  getTestRunDetails); //pi

testRunRouter.post("/startAndEndTestRun/:id", authenticateToken, startAndEndTestRun); //pi

testRunRouter.get("/getTestRunProgress/:testRunModelId", authenticateToken,  authorizeProjectRole(['admin', 'member']),  getTestRunProgress); //pi

export default testRunRouter;