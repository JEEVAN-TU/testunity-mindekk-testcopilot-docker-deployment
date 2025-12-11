import express from "express";
import {
    createProject,
    getProjectsByOwner,
    updateProject,
    deleteProject,
    sendProjectInvite,
    getUsersInProject,
    getProjectWithRole,
    acceptProjectInvite,
    getProjectsForUser,
    removeUserFromProject,
    updateProjectUserRole,
    setActiveProject,
    getProjectById,
    resendProjectInvite,
    usersInProjectInvitation,
} from "../controllers/projects/project.controller";
// import { addTestCaseType, getTestCaseTypes, updateTestCaseType, deleteTestCaseType } from '../controllers/projectSetting/testCasetypes';
import { addTestCasePriority, getTestCasePriorities, updateTestCasePriority, deleteTestCasePriority } from '../controllers/projectSetting/testCasePriority';
import { updateTestRunSettings } from '../controllers/projectSetting/testRunSettings';
import { authenticateToken, authorizeProjectRole } from '../middleware/auth'

const projectsRouter = express.Router();

projectsRouter.post("/createProject", createProject);
// router.put('/projects/:projectId', authenticateToken, authorizeProjectRole(['admin']), updateProject);
projectsRouter.post("/sendProjectInvite", authenticateToken, sendProjectInvite);
projectsRouter.post("/acceptProjectInvite", authenticateToken, acceptProjectInvite);
projectsRouter.post("/resendProjectInvite/:projectUserId",  resendProjectInvite);

projectsRouter.get("/getProjectsForUser/:userId", authenticateToken, getProjectsForUser);
projectsRouter.get("/getProjectById/:id", authenticateToken, authorizeProjectRole(['admin', 'member']), getProjectById);

// project users
projectsRouter.get("/getUsersInProject", getUsersInProject);
projectsRouter.get("/usersInProjectInvitation", authenticateToken, usersInProjectInvitation);

projectsRouter.patch("/updateProject/:projectId", authenticateToken, authorizeProjectRole(["admin"]), updateProject);

projectsRouter.delete("/deleteProject/:id", authenticateToken, authorizeProjectRole(["admin"]), deleteProject);
projectsRouter.delete("/removeUserFromProject", authenticateToken, authorizeProjectRole(["admin"]), removeUserFromProject);

projectsRouter.get("/getProjectWithRole/:projectId", authenticateToken, getProjectWithRole);
projectsRouter.get("/getProjectsByOwner/:id", authenticateToken, getProjectsByOwner);

projectsRouter.put("/updateProjectUserRole", authenticateToken, authorizeProjectRole(["admin"]), updateProjectUserRole);

projectsRouter.post('/setActiveProject/:projectId', authenticateToken, setActiveProject);

//TEST CASE TYPES ROUTES
// projectsRouter.post('/addTestCaseType', authenticateToken, addTestCaseType);
// projectsRouter.get('/getTestCaseTypes', authenticateToken, getTestCaseTypes);
// projectsRouter.patch('/updateTestCaseType/:typeId', authenticateToken, updateTestCaseType);
// projectsRouter.delete('/deleteTestCaseType/:typeId', authenticateToken, deleteTestCaseType);

//TEST CASE PRIORITY ROUTES
// projectsRouter.post('/addTestCasePriority', authenticateToken, addTestCasePriority);
// projectsRouter.get('/getTestCasePriorities', authenticateToken, getTestCasePriorities);
// projectsRouter.patch('/updateTestCasePriority/:id', authenticateToken, updateTestCasePriority);
// projectsRouter.delete('/deleteTestCasePriority/:id', authenticateToken, deleteTestCasePriority);

//TEST RUN SETTINGS
projectsRouter.post('/updateTestRunSettings/:testRunId', authenticateToken, updateTestRunSettings);

export default projectsRouter;