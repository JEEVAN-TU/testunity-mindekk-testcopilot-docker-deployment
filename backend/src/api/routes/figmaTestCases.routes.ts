import express from "express";
import {
    // figmaAuthCall, figmaAuthCallBack, getFigmaFiles,
    getFigmapages, fetchFigmaName,
    getFigmaFramesByPageId, generateTestCasesForFigma,
    generateTestCasesFromFlow,
    createFigmaTestCase, getFigmaTestCaseByUserId, updateFigmaTestCaseById, deleteFigmaTestCaseById,
    // createFigmaTestsHistoryByUserId, getUserFigmaHistory,

    saveUserFigmaCreds, updateLastAccessedAt, getFigmaIntegrations, getTestCasesByFigmaDetails
} from "../controllers/figmaTestCases/figmaTestCases.controller";
import { getFigmaConnections } from "../controllers/history/connectionHistory.controller";
import { authenticateToken, authorizeProjectRole } from '../middleware/auth'


const figmaRouter = express.Router();

//Getting figma frames and generating test cases.
figmaRouter.post('/getFigmaPages', authenticateToken, getFigmapages);
figmaRouter.post('/getFigmaFrameByPageId', getFigmaFramesByPageId);
figmaRouter.post('/getFigmaName', fetchFigmaName);
figmaRouter.post('/generateTestCasesForFigma', authenticateToken, generateTestCasesForFigma);
figmaRouter.post('/generateTestCasesFromFlow', authenticateToken, generateTestCasesFromFlow);

//CRUD for Test cases
figmaRouter.post('/createFigmaTestCase', createFigmaTestCase);
figmaRouter.get('/getFigmaTestCaseByUserId/:userId', getFigmaTestCaseByUserId);
figmaRouter.patch('/updateFigmaTestCaseById/:id', updateFigmaTestCaseById);
figmaRouter.delete('/deleteFigmaTestCaseById/:id', deleteFigmaTestCaseById);

figmaRouter.post('/saveUserFigmaCreds', saveUserFigmaCreds);
figmaRouter.patch('/updateLastAccessed', updateLastAccessedAt);
figmaRouter.get('/history', getFigmaIntegrations);

//HISTORY FIGMA
figmaRouter.get('/getFigmaConnectionsHistory', authenticateToken, getFigmaConnections);

figmaRouter.get('/getTestCasesByFigmaDetails', getTestCasesByFigmaDetails);

export default figmaRouter;