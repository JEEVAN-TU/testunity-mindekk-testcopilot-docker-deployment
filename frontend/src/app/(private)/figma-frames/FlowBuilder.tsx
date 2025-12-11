'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  FlowFrame,
  Frame,
  flowDescriptionAtom,
  flowFramesAtom,
} from '@/context/figmaAtoms/figmaFramesAtom';
import { useAtom } from 'jotai';
import { ArrowDown, X, GripVertical } from 'lucide-react';
import Image from 'next/image';
import { useState } from 'react';

type FlowBuilderProps = {
  selectedFrames: Frame[];
  onClose: () => void;
  onGenerateTestCases: (flowFrames: FlowFrame[], description: string) => void;
  isGenerating: boolean;
};

export function FlowBuilder({
  selectedFrames,
  onClose,
  onGenerateTestCases,
  isGenerating,
}: FlowBuilderProps) {
  const [flowFrames, setFlowFrames] = useAtom(flowFramesAtom);
  const [flowDescription, setFlowDescription] = useAtom(flowDescriptionAtom);
  const [localContexts, setLocalContexts] = useState<Record<string, string>>(
    {}
  );

  // Initialize flow frames if empty
  useState(() => {
    if (flowFrames.length === 0 && selectedFrames.length > 0) {
      const initialFlowFrames: FlowFrame[] = selectedFrames.map(
        (frame, index) => ({
          frame,
          context: frame.context || '',
          order: index + 1,
        })
      );
      setFlowFrames(initialFlowFrames);

      // Initialize local contexts
      const contexts: Record<string, string> = {};
      selectedFrames.forEach((frame) => {
        contexts[frame.id] = frame.context || '';
      });
      setLocalContexts(contexts);
    }
  });

  const handleContextChange = (frameId: string, context: string) => {
    setLocalContexts((prev) => ({ ...prev, [frameId]: context }));
    setFlowFrames((prev) =>
      prev.map((ff) => (ff.frame.id === frameId ? { ...ff, context } : ff))
    );
  };

  const handleRemoveFrame = (frameId: string) => {
    setFlowFrames((prev) =>
      prev
        .filter((ff) => ff.frame.id !== frameId)
        .map((ff, index) => ({ ...ff, order: index + 1 }))
    );
  };

  const handleMoveFrame = (currentIndex: number, direction: 'up' | 'down') => {
    const newIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
    if (newIndex < 0 || newIndex >= flowFrames.length) return;

    const newFlowFrames = [...flowFrames];
    [newFlowFrames[currentIndex], newFlowFrames[newIndex]] = [
      newFlowFrames[newIndex],
      newFlowFrames[currentIndex],
    ];

    // Update order numbers
    const reorderedFrames = newFlowFrames.map((ff, index) => ({
      ...ff,
      order: index + 1,
    }));

    setFlowFrames(reorderedFrames);
  };

  const handleGenerate = () => {
    onGenerateTestCases(flowFrames, flowDescription);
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
              Add context and arrange frames to create a test flow
            </p>
          </div>
          <Button variant="ghost" size="sm" onClick={onClose}>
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
            />
            <p className="text-xs text-gray-500 mt-1">
              This description helps generate more accurate test cases
            </p>
          </div>

          {/* Flow Frames */}
          <div className="space-y-4">
            <h3 className="text-sm font-semibold text-gray-700 mb-3">
              Flow Steps ({flowFrames.length})
            </h3>
            {flowFrames.map((flowFrame, index) => (
              <div key={flowFrame.frame.id}>
                <Card className="p-4 border-2 border-gray-200 hover:border-purple-300 transition-colors">
                  <div className="flex gap-4">
                    {/* Order and Controls */}
                    <div className="flex flex-col items-center gap-2">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-purple-100 text-sm font-bold text-purple-700">
                        {flowFrame.order}
                      </div>
                      <div className="flex flex-col gap-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0"
                          onClick={() => handleMoveFrame(index, 'up')}
                          disabled={index === 0}
                        >
                          <GripVertical className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-6 w-6 p-0 text-red-500 hover:text-red-700"
                          onClick={() => handleRemoveFrame(flowFrame.frame.id)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>

                    {/* Frame Preview */}
                    <div className="relative h-24 w-32 flex-shrink-0 overflow-hidden rounded-md border border-gray-200">
                      <Image
                        src={flowFrame.frame.imageUrl}
                        alt={flowFrame.frame.name}
                        fill
                        className="object-contain"
                      />
                    </div>

                    {/* Frame Info and Context */}
                    <div className="flex-1">
                      <h4 className="font-semibold text-gray-900 mb-1">
                        {flowFrame.frame.name}
                      </h4>
                      <Input
                        value={localContexts[flowFrame.frame.id] || ''}
                        onChange={(e) =>
                          handleContextChange(
                            flowFrame.frame.id,
                            e.target.value
                          )
                        }
                        placeholder="Add context for this step... (e.g., User enters credentials)"
                        className="text-sm"
                      />
                    </div>
                  </div>
                </Card>

                {/* Arrow between frames */}
                {index < flowFrames.length - 1 && (
                  <div className="flex justify-center py-2">
                    <ArrowDown className="h-5 w-5 text-purple-400" />
                  </div>
                )}
              </div>
            ))}
          </div>

          {flowFrames.length === 0 && (
            <div className="text-center py-12 text-gray-500">
              <p>No frames selected for the flow</p>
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
            disabled={flowFrames.length === 0 || isGenerating}
            className="bg-purple-600 hover:bg-purple-700"
          >
            {isGenerating ? 'Generating...' : 'Generate Test Cases from Flow'}
          </Button>
        </div>
      </Card>
    </div>
  );
}
