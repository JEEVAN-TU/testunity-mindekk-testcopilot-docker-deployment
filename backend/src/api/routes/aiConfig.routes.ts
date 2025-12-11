import express from "express";
import { getAIConfig, saveAIConfig, deleteAIConfig } from "../controllers/aiConfig/aiConfig.controller";

const aiConfigRouter = express.Router();

// New pattern matching frontend: /api/v1/project/:projectId/ai-configuration
aiConfigRouter.get('/project/:projectId/ai-configuration', getAIConfig);
aiConfigRouter.post('/project/:projectId/ai-configuration', saveAIConfig);
aiConfigRouter.delete('/project/:projectId/ai-configuration', deleteAIConfig);

// Legacy pattern for backward compatibility
aiConfigRouter.get('/getAIConfig', getAIConfig);
aiConfigRouter.post('/saveAIConfig', saveAIConfig);
aiConfigRouter.delete('/deleteAIConfig', deleteAIConfig);

export default aiConfigRouter;
