import express from "express";
import {
    createTestPlan,
    getAllTestPlans,
    getTestPlanById,
    updateTestPlan,
    deleteTestPlan,
    getFilteredTestPlans,
    startTestPlan,
    endTestPlan,
    searchTestPlans,
    assignTestRunsToTestPlan,
    removeTestRunFromTestPlan,
    getTestPlanProgress,
    getAllTestPlansForTestRun,
} from "../controllers/testPlan/testPlan.controller";
import { authenticateToken, authorizeProjectRole } from '../middleware/auth'

const testPlanRouter = express.Router();

testPlanRouter.post("/createTestPlan", authenticateToken, authorizeProjectRole(["admin"]), createTestPlan); //imp //pid
testPlanRouter.get("/getAllTestPlans", authenticateToken,  authorizeProjectRole(['admin', 'member']),  getAllTestPlans); //pid
testPlanRouter.get("/getTestPlanById:id", authenticateToken,  authorizeProjectRole(['admin', 'member']), getTestPlanById); //pi
testPlanRouter.patch("/updateTestPlan:id", authenticateToken, authorizeProjectRole(["admin"]), updateTestPlan); //pi
testPlanRouter.delete("/deleteTestPlan:id", authenticateToken, authorizeProjectRole(["admin"]), deleteTestPlan); //imp //pi
testPlanRouter.get("/getFilteredTestPlans", getFilteredTestPlans); //imp //pid
testPlanRouter.post("/startTestPlan:testPlanId", authenticateToken, authorizeProjectRole(["admin"]), startTestPlan); //pi
testPlanRouter.post("/endTestPlan:testPlanId", authenticateToken, authorizeProjectRole(["admin"]), endTestPlan); //pi
testPlanRouter.get("/searchTestPlans", authenticateToken, authorizeProjectRole(['admin', 'member']), searchTestPlans);//pi

testPlanRouter.post("/assignTestRunsToTestPlan/:testPlanId", authenticateToken, authorizeProjectRole(["admin"]), assignTestRunsToTestPlan);//pi
testPlanRouter.delete("/removeTestRunFromTestPlan/:testPlanId/:testRunId", authenticateToken, authorizeProjectRole(['admin', 'member']), removeTestRunFromTestPlan);//pi

testPlanRouter.get("/getTestPlanProgress/:testPlanId",authenticateToken,  authorizeProjectRole(['admin', 'member']), getTestPlanProgress);
testPlanRouter.get("/getAllTestPlansForTestRun", authenticateToken, authorizeProjectRole(['admin', 'member']), getAllTestPlansForTestRun);


export default testPlanRouter;