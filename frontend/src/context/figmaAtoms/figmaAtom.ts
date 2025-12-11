// atoms/figma.ts
import { atom } from 'jotai';

type FigmaData = {
  figmaAccessToken: string;
  figmaFileKey: string;
  pages: Array<{ id: string; name: string }>;
  figmaFileName: string;
  isTestCaseGenerated: boolean;
  selectedPageId: string; // Add this line
};

export const figmaDataAtom = atom<FigmaData | null>(null);

// Atom to track the active history item ID
export const activeHistoryItemAtom = atom<string | null>(null);
