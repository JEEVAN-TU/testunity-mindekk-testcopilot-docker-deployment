import express from "express";
import {
    // createTestCase,
    getTestCase,
    updateTestCase,
    deleteTestCase,
    assignTestCasesToTestSuite,
    getTestCasesBySuiteInTestRun,
    getRawTestCase,
    getTestCasesUnderTestRunByGlobalTestCaseIdForTestCases,
    getTestStepDefectsByTestRunAndGlobalTestCase,
    createManualTestCase,
    importTestCases,
    // importTestCasesQueueApi,
    importTestCasesV2,
} from "../controllers/testCases/testCases.controller";
import { authenticateToken, authorizeProjectRole } from '../middleware/auth'

const testCasesRouter = express.Router();

// testCasesRouter.post("/createTestCase", authenticateToken, createTestCase);
testCasesRouter.post("/assignTestCasesToTestSuite/:testSuiteId", authenticateToken, assignTestCasesToTestSuite); 

testCasesRouter.get("/getTestCase", authenticateToken, authorizeProjectRole(['admin', 'member']), getTestCase); //pid
testCasesRouter.get("/getRawTestCase/:testCaseId", authenticateToken, authorizeProjectRole(['admin', 'member']), getRawTestCase); //pi
testCasesRouter.get("/getTestCasesOfTestSuiteInRun/:testRunId/testSuiteId/:testSuiteId",authenticateToken,  authorizeProjectRole(['admin', 'member']), getTestCasesBySuiteInTestRun); //pid
// testCasesRouter.get("/getTestSuitesByTestRun/:testRunId", getTestSuitesByTestRun);

testCasesRouter.patch("/updateTestCase/:id", updateTestCase); //pi

testCasesRouter.delete("/deleteTestCase/:id",  deleteTestCase); //pi
testCasesRouter.get("/getTestCasesUnderTestRunByGlobalTestCaseIdForTestCases/:globalTestCaseId", authenticateToken,  authorizeProjectRole(['admin', 'member']), getTestCasesUnderTestRunByGlobalTestCaseIdForTestCases);
testCasesRouter.get("/getTestStepDefectsByTestRunAndGlobalTestCase",authenticateToken, authorizeProjectRole(['admin', 'member']), getTestStepDefectsByTestRunAndGlobalTestCase);

//MANUALTESTCASE 
testCasesRouter.post("/createManualTestCase",authenticateToken, createManualTestCase);

//IMPORT TESTCASES
testCasesRouter.post("/importTestCases", importTestCases);
testCasesRouter.post("/importTestCasesV2", importTestCasesV2);// queue based implementation

export default testCasesRouter;