import { atom } from 'jotai';

export interface User {
  name: string;
  email: string;
  avatar: string;
  _id: string;
  createdAt: string;
  updatedAt: string;
  __v: number;
  isOnboardingTourCompleted: boolean;
  isOnboarded: boolean;
  currentProjectId: string;
}

export const userAtom = atom<User | null>(null);
