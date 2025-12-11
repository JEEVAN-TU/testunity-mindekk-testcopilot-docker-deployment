import { atom } from 'jotai';

export interface TextTestCase {
  _id: string;
  title: string;
  description: string;
  preConditions?: string[];
  steps: string[];
  expectedResults: string[];
  priority?: 'High' | 'Medium' | 'Low';
  type?: string;
}

export type TextTestCaseArray = TextTestCase[];

export interface TextTestCaseState {
  testCases: TextTestCaseArray;
}

export const textTestCaseAtom = atom<TextTestCaseState>({
  testCases: [],
});
