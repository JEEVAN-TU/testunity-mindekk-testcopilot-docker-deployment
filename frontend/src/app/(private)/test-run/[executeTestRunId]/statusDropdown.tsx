'use client';

import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { closeApiRequest } from '@/utils/api-resolver/api';
import { AlertTriangle, ChevronsUpDown } from 'lucide-react';
import { useState } from 'react';
import type { Step } from '../testRunTypes';

const STATUS_OPTIONS = [
  'passed',
  'failed',
  'blocked',
  'retest',
  'skipped',
  'untested',
  'inProgress',
] as const;

const DISPLAY: Record<(typeof STATUS_OPTIONS)[number], string> = {
  passed: 'Passed',
  failed: 'Failed',
  blocked: 'Blocked',
  retest: 'Retest',
  skipped: 'Skipped',
  untested: 'Untested',
  inProgress: 'In Progress',
};

const DOT_COLOR: Record<(typeof STATUS_OPTIONS)[number], string> = {
  passed: 'bg-green-500',
  failed: 'bg-red-500',
  blocked: 'bg-yellow-500',
  retest: 'bg-purple-500',
  skipped: 'bg-gray-500',
  untested: 'bg-gray-400',
  inProgress: 'bg-blue-500',
};

type StatusKey = (typeof STATUS_OPTIONS)[number];

interface StatusDropdownProps {
  testRunId: string;
  suiteId?: string;
  testCaseId: string;
  status: string;
  steps?: Step[];
  onUpdated: (newStatus: StatusKey) => void;
}

export function StatusDropdown({
  testRunId,
  suiteId,
  testCaseId,
  status,
  steps = [],
  onUpdated,
}: StatusDropdownProps) {
  const [loading, setLoading] = useState(false);
  const [showValidationAlert, setShowValidationAlert] = useState(false);
  const [failedSteps, setFailedSteps] = useState<Step[]>([]);

  // Canonical mapping to handle API/UI variations
  const CANONICAL: Record<string, StatusKey> = {
    passed: 'passed',
    failed: 'failed',
    blocked: 'blocked',
    retest: 'retest',
    skipped: 'skipped',
    untested: 'untested',
    new: 'untested',
    pending: 'untested',
    'in progress': 'inProgress',
    in_progress: 'inProgress',
    inprogress: 'inProgress',
  };

  const normalize = (s: string): StatusKey => {
    const key = (s || '').toLowerCase().trim();
    return CANONICAL[key] ?? 'untested';
  };
  const norm = normalize(status);

  // Debug to verify what's coming through
  // Remove this after verifying in the browser console
  console.debug('StatusDropdown:', {
    rawStatus: status,
    norm,
    dotClass: DOT_COLOR[norm],
  });

  // Validate if all steps are passed when trying to mark test case as passed
  const validateStepsForPassed = (): boolean => {
    if (steps.length === 0) return true;

    const nonPassed = steps.filter((step) => {
      if (step.stepStatus === 'skipped' || step.stepStatus === 'invalid')
        return false;
      if (step.stepStatus !== 'passed') return true;

      const defects = step.defects || [];
      const resolved = ['resolved', 'fixed', 'closed', 'completed'];
      return defects.some(
        (d) => d?.status && !resolved.includes(d.status.toLowerCase())
      );
    });

    if (nonPassed.length > 0) {
      setFailedSteps(nonPassed);
      setShowValidationAlert(true);
      return false;
    }
    return true;
  };

  const handleSelect = async (newStatus: StatusKey) => {
    if (newStatus === norm) return;

    if (newStatus === 'passed' && !validateStepsForPassed()) return;

    setLoading(true);
    try {
      await closeApiRequest({
        method: 'patch',
        url: `/api/v1/testRun/updateTestCaseStatusforTestRun/${testRunId}`,
        data: { suiteId, testCaseId, status: newStatus },
      });
      onUpdated(newStatus);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  // Strong fallback to guarantee a visible dot even if classes are overridden
  const baseColorClass = DOT_COLOR[norm] ?? 'bg-gray-400';
  const baseStyle =
    norm === 'inProgress' && !DOT_COLOR[norm]
      ? { backgroundColor: '#3B82F6' } // Tailwind blue-500 hex
      : undefined;

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="flex items-center gap-1 rounded-md border px-3 py-1 bg-white border-gray-300 text-gray-800 shadow-none w-[7.2rem]"
            disabled={loading}
          >
            <span
              className={`h-2 w-2 rounded-full ${baseColorClass}`}
              style={baseStyle}
            />
            {DISPLAY[norm]}
            <ChevronsUpDown className="h-4 w-4 opacity-50" />
          </Button>
        </DropdownMenuTrigger>

        <DropdownMenuContent align="start" className="w-40">
          {STATUS_OPTIONS.map((opt) => (
            <DropdownMenuItem
              key={opt}
              className="flex items-center gap-2"
              onSelect={() => handleSelect(opt)}
            >
              <span className={`h-2 w-2 rounded-full ${DOT_COLOR[opt]}`} />
              {DISPLAY[opt]}
            </DropdownMenuItem>
          ))}
        </DropdownMenuContent>
      </DropdownMenu>

      <AlertDialog
        open={showValidationAlert}
        onOpenChange={setShowValidationAlert}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-yellow-100">
                <AlertTriangle className="h-5 w-5 text-yellow-600" />
              </div>
              <AlertDialogTitle className="text-left">
                Cannot Mark Test Case as Passed
              </AlertDialogTitle>
            </div>
          </AlertDialogHeader>
          <AlertDialogDescription className="text-left">
            Execute and pass all steps before marking the test case as Passed.
            {failedSteps.length > 0 && (
              <div className="mt-4">
                <div className="font-medium text-gray-900 mb-2">
                  Steps that need to be resolved ({failedSteps.length}{' '}
                  remaining):
                </div>
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {failedSteps.map((step, idx) => {
                    const stepNumber = idx + 1;
                    const isUntested = step.stepStatus === null;
                    const isFailed = step.stepStatus === 'failed';
                    const isBlocked = step.stepStatus === 'blocked';
                    const isPassed = step.stepStatus === 'passed';
                    const isSkipped = step.stepStatus === 'skipped';
                    const isInvalid = step.stepStatus === 'invalid';
                    const stepDefects = step.defects || [];
                    const hasUnresolvedDefect =
                      isPassed &&
                      stepDefects.some(
                        (defect) =>
                          defect?.status &&
                          ![
                            'resolved',
                            'fixed',
                            'closed',
                            'completed',
                          ].includes(defect.status.toLowerCase())
                      );

                    return (
                      <div
                        key={step._id}
                        className="flex items-start gap-2 text-sm p-2 rounded-md bg-gray-50 border border-gray-200"
                      >
                        <span
                          className={`flex-shrink-0 w-5 h-5 rounded-full flex items-center justify-center text-xs font-medium ${
                            isUntested
                              ? 'bg-gray-200 text-gray-600'
                              : isFailed
                                ? 'bg-red-200 text-red-700'
                                : isBlocked
                                  ? 'bg-yellow-200 text-yellow-700'
                                  : hasUnresolvedDefect
                                    ? 'bg-orange-200 text-orange-700'
                                    : 'bg-gray-200 text-gray-600'
                          }`}
                        >
                          {stepNumber}
                        </span>
                        <div className="flex-1">
                          <div className="text-gray-800 font-medium line-clamp-2">
                            {step.stepDescription}
                          </div>
                          <div className="flex flex-col gap-1 mt-1">
                            <span
                              className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${
                                isUntested
                                  ? 'bg-gray-100 text-gray-700 border border-gray-300'
                                  : isFailed
                                    ? 'bg-red-100 text-red-700 border border-red-300'
                                    : isBlocked
                                      ? 'bg-yellow-100 text-yellow-700 border border-yellow-300'
                                      : hasUnresolvedDefect
                                        ? 'bg-orange-100 text-orange-700 border border-orange-300'
                                        : isSkipped
                                          ? 'bg-blue-100 text-blue-700 border border-blue-300'
                                          : isInvalid
                                            ? 'bg-purple-100 text-purple-700 border border-purple-300'
                                            : 'bg-gray-100 text-gray-700 border border-gray-300'
                              }`}
                            >
                              {isUntested
                                ? '⏳ Not Executed'
                                : isFailed
                                  ? '❌ Failed'
                                  : isBlocked
                                    ? '🚫 Blocked'
                                    : hasUnresolvedDefect
                                      ? '⚠️ Passed but Defect Unresolved'
                                      : isSkipped
                                        ? '⏭️ Skipped'
                                        : isInvalid
                                          ? '❌ Invalid'
                                          : `Status: ${step.stepStatus}`}
                            </span>
                            {hasUnresolvedDefect && (
                              <div className="space-y-1">
                                {stepDefects
                                  .filter(
                                    (defect) =>
                                      defect?.status &&
                                      ![
                                        'resolved',
                                        'fixed',
                                        'closed',
                                        'completed',
                                      ].includes(defect.status.toLowerCase())
                                  )
                                  .map((defect, index) => (
                                    <div key={index} className="space-y-1">
                                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-700 border border-red-300">
                                        🐛 Defect Status: {defect.status}
                                      </span>
                                      {defect.title && (
                                        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-gray-100 text-gray-700 border border-gray-300">
                                          📝 {defect.title}
                                        </span>
                                      )}
                                    </div>
                                  ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-3 p-2 bg-blue-50 rounded-md border border-blue-200">
                  <div className="text-sm text-blue-800">
                    💡 <strong>Important:</strong> To mark the test case as
                    passed, you need to:
                  </div>
                  <ul className="text-sm text-blue-800 mt-1 ml-4 list-disc space-y-1">
                    <li>Execute all steps and mark them as Passed</li>
                    <li>
                      Resolve any defects (resolved, fixed, closed, or
                      completed)
                    </li>
                    <li>
                      A step with unresolved defects cannot be considered passed
                    </li>
                  </ul>
                </div>
              </div>
            )}
          </AlertDialogDescription>
          <AlertDialogFooter>
            <Button
              onClick={() => setShowValidationAlert(false)}
              variant="secondary"
            >
              Start Execution
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
