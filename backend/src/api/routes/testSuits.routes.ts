import express from "express";
import {
    createTestSuite,
    getTestSuitewithtestcases,
    updateTestSuite,
    deleteTestSuite,
    // getTestSuitesByTestRun,
    assignTestSuitesToTestRun,
    getTestSuiteWithCaseSummaries,
    searchTestCasesInTestSuite,
    removeTestCasesFromTestSuite,
    getTestSuiteById,
    getAllTestSuites,
    getAllTestSuitesForProject,
} from "../controllers/testSuits/tetsSuits.controller";
import { authenticateToken, authorizeProjectRole } from '../middleware/auth'

const testSuitsRouter = express.Router();

testSuitsRouter.post("/createTestSuite", authenticateToken, authorizeProjectRole(["admin"]), createTestSuite); //pid
testSuitsRouter.post("/assignTestSuitesToTestRun/:testRunId", authenticateToken, assignTestSuitesToTestRun); //pi

testSuitsRouter.get("/getTestSuitewithtestcases", authenticateToken,  authorizeProjectRole(['admin', 'member']), getTestSuitewithtestcases); //pi
// Static routes must come before parameterized routes
testSuitsRouter.get("/getAllTestSuites", authenticateToken, authorizeProjectRole(['admin', 'member']), getAllTestSuites); // pi
testSuitsRouter.get("/getAllTestSuitesForProject", authenticateToken, authorizeProjectRole(['admin', 'member']), getAllTestSuitesForProject); 
// Parameterized routes come after static routes
testSuitsRouter.get("/getTestSuiteWithCaseSummaries/:testSuiteId", authenticateToken, authorizeProjectRole(['admin', 'member']), getTestSuiteWithCaseSummaries); //pi
testSuitsRouter.get("/searchTestCasesInTestSuite/:testSuiteId", authenticateToken, authorizeProjectRole(['admin', 'member']), searchTestCasesInTestSuite) //pi
testSuitsRouter.get("/getTestSuiteById/:id", authenticateToken, getTestSuiteById); // pi

// testSuitsRouter.get("/getTestSuitesByTestRun/:testRunId", getTestSuitesByTestRun);

testSuitsRouter.patch("/updateTestSuite/:id", authenticateToken,authorizeProjectRole(["admin"]), updateTestSuite); //pi

testSuitsRouter.delete("/deleteTestSuite/:id", authenticateToken,authorizeProjectRole(["admin"]), deleteTestSuite); //pi
testSuitsRouter.delete("/removeTestCasesFromTestSuite/:testSuiteId", authenticateToken, authorizeProjectRole(['admin', 'member']), removeTestCasesFromTestSuite); //pi 


export default testSuitsRouter;