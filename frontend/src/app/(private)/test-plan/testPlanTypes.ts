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
  progress: number;
  __v: number;
};

export type TestPlanListResponse = {
  success: boolean;
  data: TestPlanItem[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
};

export type TestRunListResponse = {
  success: boolean;
  total: number;
  currentPage: number;
  totalPages: number;
  result: TestRunItem[];
};

export type TestRunItem = {
  id: string;
  testRunId: string;
  title: string;
  typeOfRun: string[];
  numberOfTests: number;
  assignedTo: {
    _id: string;
    name: string;
  };
};

export type SelectedTestRunIds = string[];

export type LinkTestRunResponse = {
  success: boolean;
  message: string;
  details: {
    matchedCount: number;
    modifiedCount: number;
    updatedIds: string[];
  };
};

export interface LinkedTestRunResponse {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  data: TestRun[];
}

export interface TestRun {
  _id: string;
  testRunId: string;
  title: string;
  testSuites: TestSuite[];
  createdBy: createdBy;
  configurations: string[];
  description: string;
  assignedTo: string;
  typeOfRun: string[];
  state: string;
  status: string;
  tags: string[];
  bugTrackingTool: string;
  createdAt: string;
  updatedAt: string;
  __v: number;
  testPlanId: string;
  id: string;
  progress: number;
}

export interface TestSuite {
  _id: string;
  title: string;
  testCases: TestCase[];
  createdAt: string;
  updatedAt: string;
  description?: string;
}

export interface TestCase {
  _id: string;
  testCaseId: string;
  status: 'new' | 'in-progress' | 'completed';
  id: string;
}

export interface AssignedTo {
  _id: string;
  name: string;
  email: string;
}
export interface createdBy {
  _id: string;
  name: string;
}

// const assignedToSchema = z.object({
//   _id: z.string(),
//   name: z.string(),
//   email: z.string().email(),
// })
const createdByToSchema = z.object({
  _id: z.string(),
  name: z.string(),
});

const testSuiteSchema = z.object({
  _id: z.string(),
  title: z.string(),
  description: z.string().optional(),
  testCases: z.array(z.any()),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
});

export const testRunItemSchema = z.object({
  _id: z.string(),
  testRunId: z.string(),
  title: z.string(),
  testSuites: z.array(testSuiteSchema),
  createdBy: createdByToSchema,
  configurations: z.array(z.string()),
  description: z.string(),
  assignedTo: z.string(),
  typeOfRun: z.array(z.string()),
  state: z.string(),
  status: z.string(),
  tags: z.array(z.string()),
  bugTrackingTool: z.string(),
  createdAt: z.string().datetime(),
  updatedAt: z.string().datetime(),
  __v: z.number(),
  testPlanId: z.string(),
  id: z.string(),
  progress: z.number(),
});
