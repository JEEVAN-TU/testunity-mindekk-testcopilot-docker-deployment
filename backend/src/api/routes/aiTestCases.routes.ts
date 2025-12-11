import { Router } from 'express';
import { AITestCaseController } from '../controllers/testCases/aiTestCases.controller';

const router = Router();


router.post('/generate', AITestCaseController.generateTestCase);

export default router;
