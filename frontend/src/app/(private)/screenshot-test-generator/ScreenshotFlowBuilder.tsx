'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  FlowImage,
  ImagePreview,
  flowDescriptionAtom,
  flowImagesAtom,
} from '@/context/screenshotAtoms/screenShotFileAtom';
import { useAtom } from 'jotai';
import { ArrowDown, X, GripVertical, Loader2 } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';

type ScreenshotFlowBuilderProps = {
  selectedImages: ImagePreview[];
  onClose: () => void;
  onGenerateTestCases: (flowImages: FlowImage[], description: string) => void;
  isGenerating: boolean;
};

export function ScreenshotFlowBuilder({
  selectedImages,
  onClose,
  onGenerateTestCases,
  isGenerating,
}: ScreenshotFlowBuilderProps) {
  const [flowImages, setFlowImages] = useAtom(flowImagesAtom);
  const [flowDescription, setFlowDescription] = useAtom(flowDescriptionAtom);
  const [localContexts, setLocalContexts] = useState<Record<string, string>>(
    {}
  );

  // Initialize flow images if empty
  useState(() => {
    if (flowImages.length === 0 && selectedImages.length > 0) {
      const initialFlowImages: FlowImage[] = selectedImages.map(
        (preview, index) => ({
          preview,
          context: preview.context || '',
          order: index + 1,
        })
      );
      setFlowImages(initialFlowImages);

      // Initialize local contexts
      const contexts: Record<string, string> = {};
      selectedImages.forEach((preview) => {
        contexts[preview.src] = preview.context || '';
      });
      setLocalContexts(contexts);
    }
  });

  const handleContextChange = (src: string, context: string) => {
    setLocalContexts((prev) => ({ ...prev, [src]: context }));
    setFlowImages((prev) =>
      prev.map((fi) => (fi.preview.src === src ? { ...fi, context } : fi))
    );
  };

  const handleRemoveImage = (src: string) => {
    setFlowImages((prev) =>
      prev
        .filter((fi) => fi.preview.src !== src)
        .map((fi, index) => ({ ...fi, order: index + 1 }))
    );
  };

  const handleMoveImage = (currentIndex: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (newIndex < 0 || newIndex >= flowImages.length) return;

    const newFlowImages = [...flowImages];
    [newFlowImages[currentIndex], newFlowImages[newIndex]] = [
      newFlowImages[newIndex],
      newFlowImages[currentIndex],
    ];

    // Update order numbers
    const reorderedImages = newFlowImages.map((fi, index) => ({
      ...fi,
      order: index + 1,
    }));

    setFlowImages(reorderedImages);
  };

  const handleGenerate = () => {
    onGenerateTestCases(flowImages, flowDescription);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <Card className="w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col mx-4">
        {/* Header */}
        <div className="flex items-center justify-between border-b px-6 py-4 bg-gradient-to-r from-purple-50 to-indigo-50">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              Build Your Flow
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Add context and arrange screenshots to create a test flow
            </p>
          </div>
          <Button
            variant="ghost"
            size="sm"
            onClick={onClose}
            disabled={isGenerating}
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {/* Flow Description */}
          <div className="mb-6">
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Flow Description
            </label>
            <Textarea
              value={flowDescription}
              onChange={(e) => setFlowDescription(e.target.value)}
              placeholder="Describe the purpose of this flow... (e.g., User login and navigation to dashboard)"
              className="min-h-[80px] resize-none"
              disabled={isGenerating}
            />
            <p className="text-xs text-gray-500 mt-1">
              This description helps generate more accurate test cases
            </p>
          </div>

          {/* Flow Images */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">
              Flow Steps ({flowImages.length})
            </h3>
            {flowImages.map((flowImage, index) => (
              <div key={flowImage.preview.src}>
                <Card className="p-4 border-2 border-gray-200 hover:border-purple-300 transition-colors">
                  <div className="flex gap-4">
                    {/* Order and Controls */}
                    <div className="flex flex-col items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-purple-100 text-sm font-bold text-purple-700">
                        {flowImage.order}
                      </div>
                      <div className="flex flex-col gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0"
                          onClick={() => handleMoveImage(index, 'up')}
                          disabled={index === 0 || isGenerating}
                        >
                          <GripVertical className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0 text-red-500 hover:text-red-700"
                          onClick={() =>
                            handleRemoveImage(flowImage.preview.src)
                          }
                          disabled={isGenerating}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    {/* Image Preview */}
                    <div className="relative h-24 w-32 flex-shrink-0 overflow-hidden rounded-md border border-gray-200">
                      <Image
                        src={flowImage.preview.src}
                        alt={flowImage.preview.filename}
                        fill
                        className="object-contain"
                      />
                    </div>

                    {/* Image Info and Context */}
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900 mb-1 truncate">
                        {flowImage.preview.filename}
                      </h4>
                      <Input
                        value={localContexts[flowImage.preview.src] || ''}
                        onChange={(e) =>
                          handleContextChange(
                            flowImage.preview.src,
                            e.target.value
                          )
                        }
                        placeholder="Add context for this step... (e.g., User enters credentials)"
                        className="text-sm"
                        disabled={isGenerating}
                      />
                    </div>
                  </div>
                </Card>

                {/* Arrow between images */}
                {index < flowImages.length - 1 && (
                  <div className="flex justify-center py-2">
                    <ArrowDown className="h-5 w-5 text-purple-400" />
                  </div>
                )}
              </div>
            ))}
          </div>

          {flowImages.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <p>No images selected for the flow</p>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t px-6 py-4 bg-gray-50 flex justify-between items-center">
          <Button variant="outline" onClick={onClose} disabled={isGenerating}>
            Cancel
          </Button>
          <Button
            onClick={handleGenerate}
            disabled={flowImages.length === 0 || isGenerating}
            className="bg-purple-600 hover:bg-purple-700"
          >
            {isGenerating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              'Generate Test Cases from Flow'
            )}
          </Button>
        </div>
      </Card>
    </div>
  );
}
