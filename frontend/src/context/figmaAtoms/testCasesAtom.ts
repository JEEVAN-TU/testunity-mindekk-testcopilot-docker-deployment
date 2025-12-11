import { atom } from 'jotai';

export type TestCaseStep = {
  stepNumber: number;
  stepDescription: string;
  action: string;
  expectedResult: string;
  actualResult: string;
  stepStatus: string;
  _id: string;
};

export type TestCaseResponse = {
  testCaseId: string;
  title: string;
  type?: string;
  preCondition: string;
  steps: TestCaseStep[];
  expectedResult: string[];
  actualResult: string[];
  passFail: string;
  projectId: string;
  isAiGenerated: boolean;
  isAssignedToSuites: boolean;
  priority: string;
  automationStatus: string;
  testSuiteId: string | null;
  createdBy: string;
  status: string;
  sourceType: string;
  figmaUrl: string;
  figmaFrameId: string;
  figmaFileKey: string;
  tags: string[];
  attachments: string[];
  _id: string;
  id: string;
  lastAccessedAt?: string;
  createdAt: string;
  updatedAt: string;
  __v: number;
};

export type TestCaseResponseArray = TestCaseResponse[];

// API Response wrapper type
export type TestCaseApiResponse = {
  success: boolean;
  count: number;
  data: TestCaseResponseArray;
};

export const testCaseResponseAtom = atom<TestCaseResponseArray | null>(null);
