'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { generateAITestCase } from '@/services/ai/aiTestService';
import { Loader2 } from 'lucide-react';
import { useState } from 'react';

interface AITestCaseModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApply: (data: {
    description: string;
    preCondition: string;
    steps: { text: string }[];
    expectedResult: string;
    priority: 'Low' | 'Medium' | 'High';
    tags: string[];
  }) => void;
}

export function AITestCaseModal({
  isOpen,
  onClose,
  onApply,
}: AITestCaseModalProps) {
  const [title, setTitle] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');

  const handleGenerate = async () => {
    if (!title.trim()) {
      setError('Please enter a title');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const result = await generateAITestCase(title);
      if (result.success && result.data) {
        onApply(result.data);
        onClose();
      } else {
        setError(result.message || 'Failed to generate test case');
      }
    } catch (err) {
      setError('An error occurred while generating the test case');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg p-6 w-full max-w-md">
        <h2 className="text-xl font-semibold mb-4">Write with AI</h2>
        <p className="text-sm text-gray-600 mb-4">
          Enter a title for your test case and let AI generate the details for
          you.
        </p>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Test Case Title *
            </label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., User Login Functionality"
              disabled={isLoading}
            />
          </div>

          {error && <div className="text-red-500 text-sm">{error}</div>}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isLoading}
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleGenerate}
              disabled={isLoading || !title.trim()}
            >
              {isLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Generating...
                </>
              ) : (
                'Generate'
              )}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
