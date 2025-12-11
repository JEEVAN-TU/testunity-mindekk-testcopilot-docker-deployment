'use client';

import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { textTestCaseAtom } from '@/context/textAtoms/textTestCaseAtom';
import { useAtom } from 'jotai';
import { FileText, Home } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect } from 'react';

export default function TextTestCaseResult() {
  const router = useRouter();
  const [textTestCases] = useAtom(textTestCaseAtom);

  useEffect(() => {
    // Redirect if no test cases
    if (!textTestCases.testCases || textTestCases.testCases.length === 0) {
      router.push('/text-to-testcase');
    }
  }, [textTestCases.testCases, router]);

  if (!textTestCases.testCases || textTestCases.testCases.length === 0) {
    return null;
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-indigo-50">
      {/* Header */}
      <div className="border-b bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-purple-500 to-indigo-600">
                <FileText className="h-5 w-5 text-white" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">
                  Generated Test Cases
                </h1>
                <p className="text-sm text-gray-600">
                  {textTestCases.testCases.length} test case
                  {textTestCases.testCases.length !== 1 ? 's' : ''} generated
                  from text
                </p>
              </div>
            </div>
            <Button
              variant="outline"
              onClick={() => router.push('/all-test-cases')}
              className="gap-2"
            >
              <Home className="h-4 w-4" />
              Back to Test Cases
            </Button>
          </div>
        </div>
      </div>

      {/* Test Cases List */}
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="space-y-4">
          {textTestCases.testCases.map((testCase, index) => (
            <Card
              key={testCase._id || index}
              className="p-6 shadow-md hover:shadow-lg transition-shadow"
            >
              {/* Test Case Header */}
              <div className="mb-4 flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-purple-100 text-sm font-bold text-purple-700">
                      {index + 1}
                    </span>
                    <h3 className="text-lg font-semibold text-gray-900">
                      {testCase.title}
                    </h3>
                  </div>
                  {testCase.description && (
                    <p className="text-sm text-gray-600 ml-10">
                      {testCase.description}
                    </p>
                  )}
                </div>
                <div className="flex gap-2">
                  {testCase.type && (
                    <span className="px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-700">
                      {testCase.type}
                    </span>
                  )}
                  {testCase.priority && (
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-medium ${
                        testCase.priority.toLowerCase() === 'high'
                          ? 'bg-red-100 text-red-700'
                          : testCase.priority.toLowerCase() === 'medium'
                            ? 'bg-yellow-100 text-yellow-700'
                            : 'bg-green-100 text-green-700'
                      }`}
                    >
                      {testCase.priority.charAt(0).toUpperCase() +
                        testCase.priority.slice(1).toLowerCase()}
                    </span>
                  )}
                </div>
              </div>

              {/* Pre-conditions */}
              {testCase.preConditions && testCase.preConditions.length > 0 && (
                <div className="mb-4">
                  <h4 className="text-sm font-semibold text-gray-700 mb-2">
                    Pre-conditions:
                  </h4>
                  <ul className="list-disc list-inside text-sm text-gray-600 ml-2 space-y-1">
                    {testCase.preConditions.map((condition, index) => (
                      <li key={index}>{condition}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Steps */}
              <div className="mb-4">
                <h4 className="text-sm font-semibold text-gray-700 mb-2">
                  Test Steps:
                </h4>
                <ol className="list-decimal list-inside space-y-2 text-sm text-gray-600 ml-2">
                  {Array.isArray(testCase.steps) &&
                    testCase.steps.map((step, idx) => {
                      if (!step) return null;

                      // Handle string steps
                      if (typeof step === 'string') {
                        return (
                          <li key={idx} className="pl-2">
                            {step}
                          </li>
                        );
                      }

                      // Handle object steps with type safety
                      const stepObj = step as {
                        stepDescription?: string;
                        action?: string;
                      };
                      return (
                        <li key={idx} className="pl-2">
                          {stepObj.stepDescription || stepObj.action || 'Step'}
                        </li>
                      );
                    })}
                </ol>
              </div>

              {/* Expected Results */}
              <div>
                <h4 className="text-sm font-semibold text-gray-700 mb-2">
                  Expected Results:
                </h4>
                <ol className="list-decimal list-inside space-y-2 text-sm text-gray-600 ml-2">
                  {(
                    (Array.isArray(testCase.expectedResults)
                      ? testCase.expectedResults
                      : testCase.expectedResults
                        ? [testCase.expectedResults]
                        : []) ||
                    (Array.isArray(testCase.expectedResults)
                      ? testCase.expectedResults
                      : testCase.expectedResults
                        ? [testCase.expectedResults]
                        : [])
                  ).map((result, idx) => (
                    <li key={idx} className="pl-2">
                      {String(result)}
                    </li>
                  ))}
                </ol>
              </div>

              {/* Type Badge */}
              {testCase.type && (
                <div className="mt-4 pt-4 border-t">
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                    {testCase.type}
                  </span>
                </div>
              )}
            </Card>
          ))}
        </div>

        {/* Action Buttons */}
        <div className="mt-8 flex justify-center gap-4">
          <Button
            variant="outline"
            onClick={() => router.push('/text-to-testcase')}
          >
            Generate More Test Cases
          </Button>
          <Button
            onClick={() => router.push('/all-test-cases')}
            className="bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700"
          >
            View All Test Cases
          </Button>
        </div>
      </div>
    </div>
  );
}
