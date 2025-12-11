/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable react-hooks/exhaustive-deps */
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
// import { useParams } from 'next/navigation';
import { closeApiRequest } from '@/utils/api-resolver/api';
import React from 'react';
import { toast } from 'sonner';
import type { Step, TestCaseDetails } from '../testRunTypes';
import { DefectFormPanel } from './DefectFormPanel';

// Define status variants for the status buttons
const statusVariants: Record<
  string,
  { base: string; label: string; withDefect: string }
> = {
  passed: {
    base: 'bg-green-100 text-green-700',
    label: 'Passed',
    withDefect:
      'bg-green-600 text-white font-semibold shadow-md border border-green-700',
  },
  failed: {
    base: 'bg-red-100 text-red-700',
    label: 'Failed',
    withDefect:
      'bg-red-600 text-white font-semibold shadow-md border border-red-700',
  },
  blocked: {
    base: 'bg-yellow-100 text-yellow-700',
    label: 'Blocked',
    withDefect:
      'bg-yellow-600 text-white font-semibold shadow-md border border-yellow-700',
  },
  skipped: {
    base: 'bg-slate-100 text-slate-700',
    label: 'Skipped',
    withDefect:
      'bg-slate-600 text-white font-semibold shadow-md border border-slate-700',
  },
  invalid: {
    base: 'bg-purple-100 text-purple-700',
    label: 'Invalid',
    withDefect:
      'bg-purple-600 text-white font-semibold shadow-md border border-purple-700',
  },
};

export const TestStepsCard: React.FC<{
  viewDetailsData: TestCaseDetails;
  onStepsUpdate?: (updatedSteps: Step[]) => void;
  onRefreshTestCase?: () => void;
}> = React.memo(({ viewDetailsData, onStepsUpdate, onRefreshTestCase }) => {
  // const params = useParams();
  // const executeTestRunId = params.executeTestRunId as string;

  // console.log('viewDetailsData', viewDetailsData);

  const [showPanel, setShowPanel] = React.useState(false);
  const [selectedStep, setSelectedStep] = React.useState<Step | null>(null);
  const [selectedStatus, setSelectedStatus] = React.useState<
    'failed' | 'blocked' | 'skipped' | 'invalid'
  >('failed');
  const [steps, setSteps] = React.useState<Step[]>(
    viewDetailsData?.steps || []
  );
  const [updatingSteps, setUpdatingSteps] = React.useState<Set<string>>(
    new Set()
  );

  // Use ref to track previous steps to avoid infinite loops
  const prevStepsRef = React.useRef<Step[]>([]);
  // Refs for batching updates
  const pendingUpdatesRef = React.useRef<
    Array<Step | { stepId: string; defect: any }>
  >([]);
  const isProcessingRef = React.useRef(false);

  // Effect to handle steps updates from parent
  React.useEffect(() => {
    if (viewDetailsData?.steps) {
      // Only update if the steps have actually changed (deep comparison by IDs and key properties)
      const hasChanged =
        prevStepsRef.current.length !== viewDetailsData.steps.length ||
        viewDetailsData.steps.some((newStep, index) => {
          const currentStep = prevStepsRef.current[index];
          if (!currentStep) return true;

          return (
            newStep._id !== currentStep._id ||
            newStep.stepStatus !== currentStep.stepStatus ||
            JSON.stringify(newStep.defects) !==
              JSON.stringify(currentStep.defects)
          );
        });

      if (hasChanged) {
        // Use a timeout to batch the state update
        const timer = setTimeout(() => {
          setSteps(viewDetailsData.steps);
          prevStepsRef.current = viewDetailsData.steps;
        }, 0);

        return () => clearTimeout(timer);
      }
    }
  }, [viewDetailsData?.steps]);

  // Effect to notify parent of step changes
  React.useEffect(() => {
    if (
      onStepsUpdate &&
      JSON.stringify(prevStepsRef.current) !== JSON.stringify(steps)
    ) {
      onStepsUpdate(steps);
      prevStepsRef.current = steps;
    }
  }, [steps, onStepsUpdate]);

  // Handle step update after defect is added
  const handleDefectAdded = React.useCallback(
    (updatedStepOrDefect: Step | { stepId: string; defect: any }) => {
      // Queue the update
      pendingUpdatesRef.current.push(updatedStepOrDefect);

      // If we're not already processing updates, start processing
      if (!isProcessingRef.current) {
        isProcessingRef.current = true;
        // Use setTimeout to defer the state update to the next tick
        setTimeout(() => {
          setSteps((prevSteps) => {
            let newSteps = [...prevSteps];

            // Process all pending updates
            while (pendingUpdatesRef.current.length > 0) {
              const update = pendingUpdatesRef.current.shift();
              if (!update) continue;

              if ('stepId' in update) {
                // Handle new defect case
                const { stepId, defect } = update;
                newSteps = newSteps.map((step) => {
                  if (step._id === stepId) {
                    const existingDefects = step.defects || [];
                    return {
                      ...step,
                      defects: [...existingDefects, defect],
                      stepStatus: defect.status || step.stepStatus,
                    };
                  }
                  return step;
                });
              } else {
                // Handle full step update case
                const updatedStep = update as Step;
                newSteps = newSteps.map((step) =>
                  step._id === updatedStep._id ? updatedStep : step
                );
              }
            }

            // Update the ref with the new steps
            prevStepsRef.current = newSteps;

            // Notify parent component of the update
            onStepsUpdate?.(newSteps);

            return newSteps;
          });

          isProcessingRef.current = false;
        }, 0);
      }
    },
    [onStepsUpdate]
  );

  // API call to update step status
  const updateStepStatus = React.useCallback(
    async (stepId: string, stepStatus: string) => {
      // Skip if already updating this step
      if (updatingSteps.has(stepId)) return;

      // Create unique key for this specific step+status combination
      const updateKey = `${stepId}-${stepStatus}`;

      // Store original steps for potential rollback
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      let originalSteps: Step[] = [];
      let newSteps: Step[] = [];

      try {
        // First, update the local state
        setSteps((prevSteps) => {
          originalSteps = [...prevSteps];
          newSteps = prevSteps.map((step) => {
            if (step._id === stepId) {
              return {
                ...step,
                stepStatus,
              };
            }
            return step;
          });
          return newSteps;
        });

        // Then update the ref and notify parent
        prevStepsRef.current = newSteps;
        if (onStepsUpdate) {
          // Use setTimeout to defer the callback to the next tick
          setTimeout(() => {
            onStepsUpdate(newSteps);
          }, 0);
        }

        await closeApiRequest<{
          message: string;
          data: {
            _id: string;
            testStepsDetails: Array<{
              stepId: string;
              stepStatus: string;
              _id: string;
            }>;
          };
        }>({
          method: 'patch',
          url: `/api/v1/testCaseUnderTestRunRouter/addTestStepStatusToTestCaseUnderTestRun/${viewDetailsData._id}`,
          data: {
            stepStatus,
            stepId,
          },
        });

        // Refresh the entire test case data after status update
        // if (onRefreshTestCase) {
        //   setTimeout(() => {
        //     onRefreshTestCase();
        //   }, 300); // Small delay to ensure server has processed the update
        // }

        // toast.success(response.message || 'Step status updated successfully');
      } catch (error) {
        console.error('Error updating step status:', error);

        // Revert optimistic update on error
        setSteps((prevSteps) => {
          // Find original status from viewDetailsData as fallback
          const revertedSteps = prevSteps.map((step) => {
            if (step._id === stepId) {
              const originalStep = viewDetailsData?.steps?.find(
                (s) => s._id === stepId
              );
              return originalStep
                ? { ...step, stepStatus: originalStep.stepStatus }
                : step;
            }
            return step;
          });
          prevStepsRef.current = revertedSteps; // Keep ref in sync
          onStepsUpdate?.(revertedSteps);
          return revertedSteps;
        });
        toast.error('Failed to update step status. Please try again.');
      } finally {
        // Add a small delay to prevent flicker
        setTimeout(() => {
          setUpdatingSteps((prev) => {
            const newSet = new Set(prev);
            newSet.delete(updateKey);
            return newSet;
          });
        }, 300);
      }
    },
    [
      viewDetailsData._id,
      viewDetailsData?.steps,
      onStepsUpdate,
      onRefreshTestCase,
    ]
  );

  return (
    <Card className="border rounded-lg overflow-x-hidden">
      <CardContent className="space-y-6">
        <h3 className="text-sm font-medium text-slate-900">Steps:</h3>

        {/* Safe padding wrapper to contain the offsets */}
        <div className="relative pl-4 overflow-x-hidden">
          {steps?.map((step, idx) => (
            <div key={step._id || idx} className="relative mb-4">
              {/* Vertical connector line */}
              {idx < steps.length - 1 && (
                <div className="absolute top-6 -left-1 w-px h-full bg-slate-200" />
              )}
              {/* Step header with number */}
              <div className="flex items-center space-x-2 mb-2 -ml-4">
                <div className="flex items-center justify-center w-6 h-6 rounded-full bg-white border border-slate-300 text-xs font-medium text-[#717680]">
                  {idx + 1}
                </div>
                <span className="text-sm">
                  <strong>Step:</strong> {step.stepDescription}
                </span>
              </div>
              {/* Status Buttons */}
              <div className="flex items-center flex-wrap gap-2 mb-2">
                {Object.entries(statusVariants).map(([key, variant]) => {
                  const updateKey = `${step._id}-${key}`;
                  const isUpdating = updatingSteps.has(updateKey);
                  const isCurrentStatus = step.stepStatus === key;

                  return (
                    <Badge
                      key={key}
                      variant={'outline'}
                      className={`${
                        isCurrentStatus ? variant.withDefect : variant.base
                      } cursor-pointer transition-all duration-300 ease-in-out transform ${
                        isUpdating
                          ? 'opacity-50 cursor-not-allowed scale-95'
                          : 'hover:shadow-sm hover:scale-105'
                      }`}
                      onClick={async () => {
                        if (isUpdating) return;

                        if (key === 'failed' || key === 'blocked') {
                          // Open DefectFormPanel for failed/blocked
                          setSelectedStep(step);
                          setSelectedStatus(
                            key as 'failed' | 'blocked' | 'skipped' | 'invalid'
                          );
                          setShowPanel(true);
                        } else {
                          // Make API call for other statuses
                          await updateStepStatus(step._id, key);
                        }
                      }}
                    >
                      {isUpdating ? (
                        <span className="flex items-center gap-1">
                          <div className="animate-spin h-3 w-3 border border-current border-t-transparent rounded-full"></div>
                          {variant.label}
                        </span>
                      ) : (
                        variant.label
                      )}
                    </Badge>
                  );
                })}
              </div>
              {/* Result box for passed status */}
              {/* {step.stepStatus === 'passed' && (
                <div className="bg-green-50 rounded p-3 space-y-2 mb-4 border border-green-200 transition-all duration-300 ease-in-out animate-in fade-in slide-in-from-top-2">
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 rounded-full bg-green-500 flex items-center justify-center transition-all duration-200">
                      <svg className="w-2.5 h-2.5 text-white" fill="currentColor" viewBox="0 0 20 20">
                        <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                      </svg>
                    </div>
                    <p className="text-sm font-medium text-green-800">Step completed successfully</p>
                  </div>
                </div>
              )} */}
              {/* Result box for failed/blocked statuses with defect details */}
              {(step.stepStatus === 'failed' ||
                step.stepStatus === 'blocked') &&
                step.defects &&
                step.defects.length > 0 && (
                  <div className="bg-slate-100 rounded p-3 space-y-2 mb-4 transition-all duration-300 ease-in-out animate-in fade-in slide-in-from-top-2">
                    {(() => {
                      // Use defects array directly
                      const defects = step.defects;
                      const hasDefects =
                        defects.length > 0 && defects.some((d) => d && d.title);

                      if (!hasDefects) return null;

                      return defects.map((defect, defectIndex) => {
                        if (!defect || !defect.title) return null;

                        return (
                          <div
                            key={defectIndex}
                            className={
                              defectIndex > 0 ? 'border-t pt-2 mt-2' : ''
                            }
                          >
                            {/* Defect information if available */}
                            {defect.title && (
                              <div className="space-y-1">
                                <p className="text-xs font-semibold text-slate-600">
                                  Defect
                                  {defects.length > 1
                                    ? ` ${defectIndex + 1}`
                                    : ''}
                                  :
                                </p>
                                <p className="text-sm text-slate-800">
                                  {defect.title}
                                </p>
                              </div>
                            )}
                            {defect.actualResult && (
                              <div className="space-y-1">
                                <p className="text-xs font-semibold text-slate-600">
                                  Actual Result:
                                </p>
                                <p className="text-sm text-slate-800">
                                  {defect.actualResult}
                                </p>
                              </div>
                            )}

                            {/* Metadata from defect if available */}
                            {(defect.milestone ||
                              defect.severity ||
                              defect.timeSpent ||
                              defect.assignee) && (
                              <div className="flex flex-wrap items-center text-xs text-slate-600 mt-2 gap-x-6 gap-y-1">
                                {defect.milestone && (
                                  <span>
                                    <strong>Milestone:</strong>{' '}
                                    {defect.milestone}
                                  </span>
                                )}
                                {defect.severity && (
                                  <span>
                                    <strong>Severity:</strong> {defect.severity}
                                  </span>
                                )}
                                {defect.timeSpent && (
                                  <span>
                                    <strong>Time Spent:</strong>{' '}
                                    {defect.timeSpent}
                                  </span>
                                )}
                                {defect.assignee && (
                                  <span>
                                    <strong>Assignee:</strong>{' '}
                                    {typeof defect.assignee === 'string'
                                      ? defect.assignee
                                      : defect.assignee.name}
                                  </span>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      });
                    })()}
                  </div>
                )}
              {/* Result box for other non-passed statuses without defects */}
              {/* {(step.stepStatus === 'skipped' || step.stepStatus === 'invalid') && (
                <div className="bg-slate-100 rounded p-3 space-y-2 mb-4 transition-all duration-300 ease-in-out animate-in fade-in slide-in-from-top-2">
                  <div className="flex items-center space-x-2">
                    <div className="w-4 h-4 rounded-full bg-slate-500 flex items-center justify-center transition-all duration-200">
                      <span className="text-xs text-white font-bold">!</span>
                    </div>
                    <p className="text-sm font-medium text-slate-800">
                      Step status: {step.stepStatus}
                    </p>
                  </div>
                </div>
              )} */}
            </div>
          ))}
        </div>
        <div className="bg-slate-50 rounded-md p-4 space-y-2 mb-4 border border-slate-200 shadow-sm">
          <div className="flex flex-col">
            <h4 className="text-sm font-semibold text-slate-700 mb-2">
              Expected Result:
            </h4>
            <p className="text-sm text-slate-600 pl-2 border-l-2 border-slate-300">
              {viewDetailsData?.expectedResult}
            </p>
          </div>
        </div>
      </CardContent>

      {/* Render the DefectFormPanel component when showPanel is true */}
      {showPanel && selectedStep && (
        <DefectFormPanel
          selectedStep={selectedStep}
          onClose={() => setShowPanel(false)}
          status={selectedStatus}
          testCaseId={viewDetailsData._id}
          onDefectAdded={handleDefectAdded}
        />
      )}
    </Card>
  );
});

TestStepsCard.displayName = 'TestStepsCard';
