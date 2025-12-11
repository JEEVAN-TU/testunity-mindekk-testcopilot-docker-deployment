import { atom } from 'jotai';

export interface ImagePreview {
  src: string;
  filename: string;
  file: File;
  context?: string;
  order?: number;
}

export interface FlowImage {
  preview: ImagePreview;
  context: string;
  order: number;
}

export const imagePreviewsAtom = atom<ImagePreview[]>([]);
export const selectedImageAtom = atom<string | null>(null);
export const isFlowModeAtom = atom<boolean>(false);
export const selectedImagesForFlowAtom = atom<Set<string>>(new Set<string>());
export const flowImagesAtom = atom<FlowImage[]>([]);
export const flowDescriptionAtom = atom<string>('');
