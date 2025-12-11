import { z } from 'zod';
export type TestPlanItem = {
  _id: string;
  testPlanId: string;
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  status: 'active' | 'inactive' | string;
  tags: string[];
  attachments: string[];
  createdBy: {
    _id: string;
    name: string;
    email: string;
  };
  createdAt: string;
  updatedAt: string;
  __v: number;
};

export type TestPlanListResponse = {
  success: boolean;
  currentPage: number;
  totalPages: number;
  totalItems: number;
  data: TestPlanItem[];
};

type TestCase = {
  _id: string;
  testCaseId: string;
  title: string;
  description: string;
  priority: string;
  assignedTo: string;
  createdBy: string;
  typeOfTestCase: string;
  status: string;
  testSuiteId: string;
  createdAt: string;
  updatedAt: string;
  __v: number;
  id: string;
};

export type TestSuite = {
  suiteId: {
    _id: string;
    title: string;
    totalCases?: number;
    executedCases?: number;
    createdAt?: string;
    updatedAt?: string;
    __v?: number;
    id?: string;
  };
  testCases: TestCase[];
  _id: string;
  id?: string;
  progress?: number;
};

export type User = {
  _id: string;
  name: string;
  email: string;
  password: string;
  figmaAccessTokens: string[];
  createdAt: string;
  updatedAt: string;
  __v: number;
  isVerified: boolean;
};

export type Owner = {
  _id: string;
  name: string;
};

export type TestRun = {
  _id: string;
  testRunId: string;
  title: string;
  testSuites: TestSuite[];
  createdBy: User;
  configurations: string[];
  description: string;
  assignedTo: User;
  typeOfRun: string[];
  state: string;
  status: string;
  tags: string[];
  bugTrackingTool: string;
  testPlanId: {
    _id: string;
    testPlanId: string;
    title: string;
  };
  createdAt: string;
  updatedAt: string;
  __v: number;
  id: string;
  testCaseCount: number;
  progress: number;
};

export type ApiResponse = {
  total: number;
  currentPage: number;
  totalPages: number;
  data: TestRun[];
  message?: string;
  success?: boolean;
};

export const defaultTestRunItem: TestRun = {
  _id: '',
  testRunId: '',
  title: '',
  testSuites: [], // Assuming TestSuite is an array of objects
  createdBy: {
    _id: '',
    name: '',
    email: '',
    password: '',
    figmaAccessTokens: [],
    createdAt: '',
    updatedAt: '',
    __v: 0, // Add this if required
    isVerified: false, // Add this if required
  },
  configurations: [],
  description: '',
  assignedTo: {
    _id: '',
    name: '',
    email: '',
    password: '',
    figmaAccessTokens: [],
    createdAt: '',
    updatedAt: '',
    __v: 0, // Add this if required
    isVerified: false, // Add this if required
  },
  typeOfRun: [],
  state: '',
  status: '',
  tags: [],
  bugTrackingTool: '',
  testPlanId: {
    _id: '',
    testPlanId: '',
    title: '',
  },
  testCaseCount: 0,
  createdAt: '',
  updatedAt: '',
  __v: 0,
  id: '',
  progress: 0,
};

// Assuming TestSuite and User types are already defined
const testSuiteSchema = z.object({
  suiteId: z.object({
    _id: z.string(),
    title: z.string(),
    totalCases: z.number().optional(),
    executedCases: z.number().optional(),
    createdAt: z.string().datetime().optional(),
    updatedAt: z.string().datetime().optional(),
    __v: z.number().optional(),
    id: z.string().optional(),
  }),
  testCases: z.array(
    z.object({
      _id: z.string(),
      testCaseId: z.string(),
      title: z.string(),
      description: z.string(),
      priority: z.string(),
      assignedTo: z.string(),
      createdBy: z.string(),
      typeOfTestCase: z.string(),
      status: z.string(),
      testSuiteId: z.string(),
      createdAt: z.string().datetime(),
      updatedAt: z.string().datetime(),
      __v: z.number(),
      id: z.string(),
    })
  ),
  _id: z.string(),
  id: z.string().optional(),
  progress: z.number().optional(),
});

const userSchema = z.object({
  _id: z.string(),
  name: z.string(),
  email: z.string().email(),
  password: z.string(),
  figmaAccessTokens: z.array(z.string()),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  __v: z.number(),
  isVerified: z.boolean(),
});

export const testRunSchema = z.object({
  _id: z.string(),
  testRunId: z.string(),
  title: z.string(),
  testSuites: z.array(testSuiteSchema),
  createdBy: userSchema,
  configurations: z.array(z.string()),
  description: z.string(),
  assignedTo: userSchema,
  typeOfRun: z.array(z.string()),
  state: z.string(),
  status: z.string(),
  tags: z.array(z.string()),
  bugTrackingTool: z.string(),
  testPlanId: z.object({
    _id: z.string(),
    testPlanId: z.string(),
    title: z.string(),
  }),
  testCaseCount: z.number(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  __v: z.number(),
  id: z.string(),
  progress: z.number(),
});

export type RemoveTestCasesFromTestRunResponse = {
  success: boolean;
  message: string;
  testRun: {
    _id: string;
    id: string;
    testRunId: string;
    title: string;
    description: string;
    createdBy: string;
    assignedTo: string;
    progress: number;
    configurations: string[];
    typeOfRun: string[];
    state: string;
    status: string;
    tags: string[];
    bugTrackingTool: string;
    createdAt: string;
    updatedAt: string;
    __v: number;
    testSuites: TestSuite[];
  };
};
export interface TestCaseDetailsResponse {
  success: boolean;
  testCases: TestCaseDetails[];
}

export interface TestCaseDetails {
  _id: string;
  testCaseId: string;
  globalTestCaseId: string;
  testRunModelId: string;
  title: string;
  description: string;
  status: 'passed' | 'failed' | 'blocked' | string; // Add more as needed
  priority: 'low' | 'medium' | 'high' | string;
  testAutomationStatus: boolean;
  tags: string[];
  owner: Owner;
  testSuiteId: string;
  preConditions: string;
  steps: Step[];
  expectedResult: string;
  actualResultSummary: string;
  attachedFiles: []; // You can define a specific type if known
  defects: Defect[];
  __v: number;
  createdAt: string;
  updatedAt: string;
}

export interface Defect {
  title: string;
  actualResult: string;
  milestone: string;
  severity: 'low' | 'medium' | 'high' | 'critical' | string;
  timeSpent: string;
  assignee:
    | string
    | {
        _id: string;
        name: string;
      };
  status: string;
}

export interface Step {
  _id: string;
  stepDescription: string;
  expectedResult: string;
  actualResult: string;
  stepStatus: string;
  defects: Defect[];
}

export interface AddDefectResponse {
  message: string;
  step: Step;
}

export interface TestCaseHistoryItem {
  testRunModelId: string;
  testCaseUnderTestRunModelId: string;
  globalTestCaseId: string;
  testRunId: string;
  testRunTitle: string;
  testRunUpdatedAt: string;
  testCaseId: string;
  status: string;
  testSuiteId: string;
}

export interface TestCaseHistoryResponse {
  success: boolean;
  data: TestCaseHistoryItem[];
}
