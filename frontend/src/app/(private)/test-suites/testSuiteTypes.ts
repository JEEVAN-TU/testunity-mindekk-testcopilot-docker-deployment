import { z } from 'zod';
export interface User {
  _id: string;
  name: string;
  email: string;
}

// Base interfaces
export interface BackendTestCase {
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
}

export interface BackendTestSuite {
  _id: string;
  title: string;
  totalCases: number;
  executedCases: number;
  testCases: BackendTestCase[];
  createdAt: string;
  updatedAt: string;
  __v: number;
}

// Response interfaces
export interface SingleTestSuiteResponse {
  success: boolean;
  data: BackendTestSuite;
}

export interface deleteTestSuiteResponse {
  message: string;
}

export interface TestSuitesResponse {
  success: boolean;
  data: BackendTestSuite[];
}

export interface PaginationData {
  totalCount: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
}

export interface TestSuiteWithCaseSummariesResponse {
  success: boolean;
  data: {
    testSuiteId: string;
    title: string;
    totalCases: number;
    executedCases: number;
    testCases: {
      _id: string;
      testCaseId: string;
      title: string;
      priority: string;
      typeOfTestCase: string;
      status: string;
      createdAt: string;
      id: string;
      preCondition?: string;
    }[];
  };
  pagination?: PaginationData;
}

export interface RemoveTestCasePayload {
  testSuiteId: string | number;
  testCaseId: string | number;
}

export type TestCaseStatus =
  | 'Passed'
  | 'Failed'
  | 'Blocked'
  | 'Skipped'
  | 'pending'
  | 'Todo';

export interface TestCase {
  testSuiteId: string;
  id: string;
  _id: string;
  title: string;
  priority: string;
  assignedTo?: string;
  type: string;
  status: TestCaseStatus;
  createdAt?: string;
}

export interface LocalTestSuite {
  id: string | number;
  name: string;
  completed: number;
  total: number;
}

export interface TestCasesState {
  [key: string | number]: TestCase[];
}

export interface FilterFormData {
  assignedToId: string;
  priority?: string;
  typeOfTestCase?: string[];
  status?: string[];
  createdWithin: string;
}

// Original interfaces
export interface TestSuite {
  _id: string;
  title: string;
}

export interface DetailedTestCase {
  _id: string;
  testCaseId: string;
  title: string;
  isAiGenerated: boolean;
  description: string;
  priority: 'low' | 'medium' | 'high';
  assignedTo: User;
  createdBy: User;
  typeOfTestCase:
    | keyof typeof import('@/constant/commonConstent').TEST_CASE_TYPES_MAP
    | string;
  status: 'pending' | 'in-progress' | 'completed' | string;
  testSuiteId: string;
  createdAt: string;
  updatedAt: string;
  __v: number;
}

export interface DetailedPaginationData {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  itemsPerPage: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  nextPage: number | null;
  previousPage: number | null;
}

export interface TestCaseResponse {
  success: boolean;
  data: DetailedTestCase[];
  pagination: DetailedPaginationData;
}

export const userSchema = z.object({
  _id: z.string(),
  name: z.string(),
  email: z.string().email(),
});

export const testSuiteSchema = z.object({
  _id: z.string(),
  title: z.string(),
});

export const testCaseSchema = z.object({
  _id: z.string(),
  testCaseId: z.string(),
  title: z.string(),
  description: z.string(),
  isAiGenerated: z.boolean(),
  priority: z.enum(['low', 'medium', 'high']),
  assignedTo: userSchema,
  createdBy: userSchema,
  typeOfTestCase: z.string(),
  status: z.string(),
  testSuiteId: z.string(),
  createdAt: z.string(),
  updatedAt: z.string(),
  __v: z.number(),
});

export interface AssignTestCasesResponse {
  success: boolean;
  message: string;
  data: {
    testSuiteId: string;
    totalCasesInSuite: number;
  };
}

export interface TestSuiteResponse {
  data: TestSuite;
}

export interface ExtendedTestSuite {
  _id: string;
  id: string;
  title: string;
  totalCases: number;
  executedCases: number;
  testCases: string[];
  createdAt: string;
  updatedAt: string;
  __v: number;
}

export interface RemoveTestCaseFromTestSuiteResponse {
  success: boolean;
  message: string;
  data: ExtendedTestSuite;
}

export type StatusType = 'toDo' | 'inProgress' | 'done';
export type PriorityType = 'low' | 'medium' | 'high';

export interface GetTestCasesResponse {
  success: boolean;
  data: DetailedTestCase[];
}

export interface SpecificTestCase {
  _id: string;
  testCaseId: string;
  title: string;
  preCondition: string;
  steps: string[];
  expectedResult: string[];
  actualResult: string[];
  passFail: string;
  priority: PriorityType;
  figmaUrl: string;
  figmaFrameId: string;
  figmaFileKey: string;
  createdAt: string;
  updatedAt: string;
  __v: number;
}

export interface CreatedBy {
  _id: string;
  name: string;
  email: string;
}
