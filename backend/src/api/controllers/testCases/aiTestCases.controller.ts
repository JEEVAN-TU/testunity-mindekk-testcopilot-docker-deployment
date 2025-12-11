import { Request, Response } from "express";
import {
  AITestCaseRequest,
  AITestCaseResponse,
} from "../../../types/aiTestCases";
import { AITestCaseService } from "../../services/aiTestService";

export class AITestCaseController {
  /**
   * Generate a test case using AI
   * @route POST /api/v1/ai/test-cases/generate
   * @param req Express request
   * @param res Express response
   */
  static async generateTestCase(req: Request, res: Response) {
    const requestId = `ctrl-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const startTime = Date.now();

    try {
      console.log(`[${requestId}] Received request to generate AI test case`, {
        method: req.method,
        path: req.path,
        headers: {
          'content-type': req.headers['content-type'],
          'user-agent': req.headers['user-agent'],
        },
        bodyKeys: Object.keys(req.body || {}),
        timestamp: new Date().toISOString(),
      });

      const requestData: AITestCaseRequest = req.body;

      // Validate required fields
      if (!requestData.title || typeof requestData.title !== "string") {
        console.warn(`[${requestId}] Validation failed: missing or invalid title`, {
          title: requestData.title,
          titleType: typeof requestData.title,
        });
        return res.status(400).json({
          success: false,
          error: "Title is required and must be a string",
          requestId,
        });
      }

      // Generate test case using AI
      const result = await AITestCaseService.generateTestCase(requestData);

      const duration = Date.now() - startTime;

      if (!result.success) {
        console.error(`[${requestId}] Test case generation failed`, {
          error: result.error,
          requestId: (result as any).requestId,
          duration: `${duration}ms`,
        });
        return res.status(500).json({
          ...result,
          requestId: result.requestId || requestId,
        });
      }

      console.log(`[${requestId}] Test case generation successful`, {
        duration: `${duration}ms`,
        hasData: !!result.data,
      });

      return res.status(200).json({
        ...result,
        requestId,
      });
    } catch (error: any) {
      const duration = Date.now() - startTime;
      const errorDetails = {
        requestId,
        error: error?.message || "Unknown error",
        errorType: error?.constructor?.name || "Error",
        stack: error?.stack,
        duration: `${duration}ms`,
        timestamp: new Date().toISOString(),
        path: req.path,
        method: req.method,
        body: req.body,
      };

      console.error(`[${requestId}] Unexpected error in generateTestCase controller:`, errorDetails);

      return res.status(500).json({
        success: false,
        error: "An unexpected error occurred while generating test case",
        requestId,
        // Include error details in development mode only
        ...(process.env.NODE_ENV === 'development' && {
          errorDetails: error?.message,
        }),
      });
    }
  }
}
