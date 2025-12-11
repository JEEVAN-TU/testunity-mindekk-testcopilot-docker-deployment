import express from "express";
import {
    getGenerationHistory,
    logGeneration,
    getGenerationStatsByType,
    deleteGenerationHistory
} from "../controllers/aiGenerationHistory/aiGenerationHistory.controller";

const aiGenerationHistoryRouter = express.Router();

// Get generation history for a project
aiGenerationHistoryRouter.get('/project/:projectId/history', getGenerationHistory);
aiGenerationHistoryRouter.get('/history', getGenerationHistory);

// Log a new generation
aiGenerationHistoryRouter.post('/log', logGeneration);

// Get statistics by type
aiGenerationHistoryRouter.get('/project/:projectId/stats', getGenerationStatsByType);
aiGenerationHistoryRouter.get('/stats', getGenerationStatsByType);

// Delete history record
aiGenerationHistoryRouter.delete('/history/:historyId', deleteGenerationHistory);

export default aiGenerationHistoryRouter;
