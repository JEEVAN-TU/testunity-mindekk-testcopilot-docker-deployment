export interface AITestCaseRequest {
  title: string;
  testType?: "functional" | "integration" | "e2e" | "unit";
  additionalContext?: string;
}

export type TestCaseTag =
  | "Sprint"
  | "auth"
  | "login"
  | "dashboard"
  | "api"
  | "frontend"
  | "backend"
  | "mobile"
  | "web"
  | "security";

export interface AITestCaseResponse {
  success: boolean;
  data?: {
    title: string;
    description: string;
    preConditions: string[];
    testSteps: Array<{
      step: string;
    }>;
    expectedResult: string;
    priority: "Low" | "Medium" | "High";
    tags: TestCaseTag[];
  };
  error?: string;
  requestId?: string; // Optional request ID for tracking and debugging
}
