import express from "express";
import { generateTestCasesFromTextInput } from "../controllers/textTestCases/textTestCases.controller";
import { authenticateToken } from '../middleware/auth';

const textRouter = express.Router();

textRouter.post('/generateTestCasesFromText', generateTestCasesFromTextInput);

export default textRouter;
