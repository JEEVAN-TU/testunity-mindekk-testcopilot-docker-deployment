// atoms/figmaFrames.ts
import { atom } from 'jotai';

export type Frame = {
  id: string;
  name: string;
  imageUrl: string;
  type: string;
  isTestCaseGenerated?: boolean;
  context?: string;
  order?: number;
};

export type FlowFrame = {
  frame: Frame;
  context: string;
  order: number;
};

export type SelectedPageData = {
  pageId: string;
  pageName: string;
  frames: Frame[];
  lastUpdated: number;
};

// Atom for currently selected page and its frames
export const selectedPageAtom = atom<SelectedPageData | null>(null);

// Atom for loading states of individual images
export const loadingImagesAtom = atom<Record<string, boolean>>({});

// Atom for frames loading state
export const framesLoadingAtom = atom<boolean>(false);

// Derived atom to get just the frames
export const framesAtom = atom(
  (get) => get(selectedPageAtom)?.frames || [],
  (get, set, frames: Frame[]) => {
    const currentPage = get(selectedPageAtom);
    if (currentPage) {
      set(selectedPageAtom, {
        ...currentPage,
        frames,
        lastUpdated: Date.now(),
      });
    }
  }
);

// Derived atom to get the selected page ID
export const selectedPageIdAtom = atom(
  (get) => get(selectedPageAtom)?.pageId || null
);

// Atoms for flow creation
export const selectedFramesForFlowAtom = atom<Set<string>>(new Set<string>());
export const flowFramesAtom = atom<FlowFrame[]>([]);
export const flowDescriptionAtom = atom<string>('');
export const isFlowModeAtom = atom<boolean>(false);
