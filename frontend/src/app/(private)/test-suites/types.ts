// Step interface for test case steps
export interface TestStep {
  stepNumber: number;
  stepDescription: string;
  action: string;
  expectedResult: string;
  actualResult: string;
  stepStatus: string;
  _id: string;
}

// Source interface for test case source
export interface TestCaseSource {
  type: string;
  figma: {
    url: string;
    frameId: string;
    fileKey: string;
  };
  jira: {
    projectId: string;
    storyId: string;
    email?: string;
    hostUrl?: string;
  };
}

// Test case interface based on the API response
export interface TestCase {
  id: string;
  testCaseId: string;
  title: string;
  preCondition: string;
  steps: TestStep[];
  expectedResult: string[];
  actualResult: string[];
  passFail: string;
  isAiGenerated: boolean;
  isAssignedToSuites: boolean;
  priority: 'low' | 'medium' | 'high';
  createdBy: string;
  status: string;
  source: TestCaseSource;
  createdAt: string;
  updatedAt: string;
  tags?: string[];
  description?: string;
  automationStatus?:
    | 'NOT_AUTOMATED'
    | 'IN_PROGRESS'
    | 'AUTOMATED'
    | 'NEEDS_UPDATE'
    | 'BLOCKED'
    | 'DEPRECATED'
    | 'MANUAL_ONLY';
  typeOfTestCase?: string;
}

// Response interface for a single test case
export interface TestCaseResponse {
  success: boolean;
  message: string;
  data: TestCase;
}
