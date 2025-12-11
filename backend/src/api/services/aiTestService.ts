import OpenAI from "openai";
import {
  AITestCaseRequest,
  AITestCaseResponse,
  TestCaseTag,
} from "../../types/aiTestCases";

// Lazy initialization to catch errors at runtime
let openai: OpenAI | null = null;

function getOpenAIClient(): OpenAI {
  if (!openai) {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) {
      const error = new Error("OPENAI_API_KEY environment variable is not set");
      console.error("[AITestCaseService] Configuration Error:", {
        error: error.message,
        timestamp: new Date().toISOString(),
        env: process.env.NODE_ENV,
      });
      throw error;
    }
    openai = new OpenAI({
      apiKey: apiKey,
    });
  }
  return openai;
}

export class AITestCaseService {
  static async generateTestCase(
    request: AITestCaseRequest
  ): Promise<AITestCaseResponse> {
    const requestId = `ai-tc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const startTime = Date.now();

    try {
      console.log(`[${requestId}] Starting AI test case generation`, {
        title: request.title,
        testType: request.testType,
        hasContext: !!request.additionalContext,
        timestamp: new Date().toISOString(),
      });

      // Validate API key before proceeding
      const client = getOpenAIClient();
      const prompt = this.buildPrompt(request);

      console.log(`[${requestId}] Calling OpenAI API`, {
        model: "gpt-4o-mini",
        promptLength: prompt.length,
      });

      const completion = await client.chat.completions.create({
        model: "gpt-4o-mini",
        messages: [
          {
            role: "system",
            content:
              "You are a professional QA engineer with expertise in writing detailed test cases. Generate a comprehensive test case based on the provided title and context. The test case should have a single expected result at the end and use only the following tags: Sprint, auth, login, dashboard, api, frontend, backend, mobile, web, security.",
          },
          {
            role: "user",
            content: prompt,
          },
        ],
        temperature: 0.7,
      });

      const content = completion.choices[0]?.message?.content;
      if (!content) {
        throw new Error("No content received from AI response");
      }

      console.log(`[${requestId}] Successfully received AI response`, {
        contentLength: content.length,
        duration: `${Date.now() - startTime}ms`,
      });

      const result = this.parseAITestCaseResponse(content);
      console.log(`[${requestId}] Test case generation completed successfully`, {
        duration: `${Date.now() - startTime}ms`,
      });
      return result;
    } catch (error: any) {
      const duration = Date.now() - startTime;
      const errorDetails = {
        requestId,
        error: error?.message || "Unknown error",
        errorType: error?.constructor?.name || "Error",
        stack: error?.stack,
        code: error?.code,
        status: error?.status,
        response: error?.response ? {
          status: error.response.status,
          statusText: error.response.statusText,
          data: error.response.data,
        } : undefined,
        duration: `${duration}ms`,
        timestamp: new Date().toISOString(),
        env: process.env.NODE_ENV,
        hasApiKey: !!process.env.OPENAI_API_KEY,
        apiKeyLength: process.env.OPENAI_API_KEY?.length || 0,
      };

      console.error(`[${requestId}] Error generating test case with AI:`, errorDetails);

      // Provide more specific error messages
      let errorMessage = "Failed to generate test case. Please try again.";
      if (error?.message?.includes("OPENAI_API_KEY")) {
        errorMessage = "OpenAI API key is not configured. Please contact support.";
      } else if (error?.status === 401) {
        errorMessage = "Invalid OpenAI API key. Please contact support.";
      } else if (error?.status === 429) {
        errorMessage = "OpenAI API rate limit exceeded. Please try again later.";
      } else if (error?.status === 500 || error?.status === 503) {
        errorMessage = "OpenAI API service is temporarily unavailable. Please try again later.";
      } else if (error?.code === "ECONNREFUSED" || error?.code === "ETIMEDOUT") {
        errorMessage = "Unable to connect to OpenAI API. Please check your network connection.";
      }

      return {
        success: false,
        error: errorMessage,
        requestId, // Include request ID for tracking
      };
    }
  }

  private static buildPrompt(request: AITestCaseRequest): string {
    let prompt = `Generate a detailed test case with the following title: "${request.title}"\n\n`;

    if (request.testType) {
      prompt += `Test Type: ${request.testType}\n`;
    }

    if (request.additionalContext) {
      prompt += `Additional Context: ${request.additionalContext}\n`;
    }

    prompt += `\nPlease provide the test case in the following JSON format:
    {
      "title": "string",
      "description": "string",
      "preConditions": ["string"],
      "testSteps": [
        { "step": "string" },
        { "step": "string" }
      ],
      "expectedResult": "string",
      "priority": "Low|Medium|High",
      "tags": ["Sprint", "auth"]
    }
    
    Important Notes:
    1. Use only these tags: Sprint, auth, login, dashboard, api, frontend, backend, mobile, web, security
    2. Include only the most relevant 2-3 tags
    3. Provide a single expected result for the entire test case
    4. Keep test steps concise and focused on the main flow
    `;

    return prompt;
  }

  private static parseAITestCaseResponse(content: string): AITestCaseResponse {
    try {
      const jsonMatch = content.match(/\{[\s\S]*\}/);
      if (!jsonMatch) {
        throw new Error("Could not parse AI response");
      }

      const parsed = JSON.parse(jsonMatch[0]);

      if (
        !parsed.title ||
        !parsed.description ||
        !Array.isArray(parsed.testSteps) ||
        !parsed.expectedResult
      ) {
        throw new Error("Invalid test case structure from AI");
      }

      // Define valid tags as a readonly array of TestCaseTag
      const validTags = [
        "Sprint",
        "auth",
        "login",
        "dashboard",
        "api",
        "frontend",
        "backend",
        "mobile",
        "web",
        "security",
      ] as const satisfies readonly TestCaseTag[];

      // Type guard to check if a string is a valid TestCaseTag
      const isValidTag = (tag: string): tag is TestCaseTag =>
        validTags.includes(tag as TestCaseTag);

      // Filter and type check tags
      const filteredTags: TestCaseTag[] = [];
      if (Array.isArray(parsed.tags)) {
        for (const tag of parsed.tags) {
          const tagStr = String(tag || "").trim();
          if (tagStr && isValidTag(tagStr)) {
            filteredTags.push(tagStr);
          }
        }
      }

      // Ensure we always have at least the 'Sprint' tag
      const finalTags: TestCaseTag[] =
        filteredTags.length > 0 ? filteredTags : ["Sprint"];

      return {
        success: true,
        data: {
          title: parsed.title,
          description: parsed.description,
          preConditions: Array.isArray(parsed.preConditions)
            ? parsed.preConditions.map((p: unknown) => String(p || ""))
            : [],
          testSteps: (Array.isArray(parsed.testSteps)
            ? parsed.testSteps
            : []
          ).map((step: unknown) => ({
            step:
              step && typeof step === "object" && "step" in step
                ? String(step.step)
                : String(step || ""),
          })),
          expectedResult: String(parsed.expectedResult || ""),
          priority: ["Low", "Medium", "High"].includes(parsed.priority)
            ? (parsed.priority as "Low" | "Medium" | "High")
            : "Medium",
          tags: finalTags,
        },
      };
    } catch (error: any) {
      console.error("Error parsing AI response:", {
        error: error?.message || "Unknown error",
        errorType: error?.constructor?.name,
        stack: error?.stack,
      });
      throw new Error("Failed to parse AI response");
    }
  }
}
