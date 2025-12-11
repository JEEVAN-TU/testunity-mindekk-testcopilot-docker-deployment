import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
// import { useParams } from 'next/navigation';
import React from 'react';
import type { Step, TestCaseDetails } from '../allTestCaseTypes';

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
  isReadOnly?: boolean;
}> = React.memo(({ viewDetailsData, isReadOnly = true }) => {
  // const params = useParams();
  // const executeTestRunId = params.executeTestRunId as string;

  console.log('viewDetailsData', viewDetailsData);

  const [steps, setSteps] = React.useState<Step[]>(
    viewDetailsData?.steps || []
  );
  const [updatingSteps] = React.useState<Set<string>>(new Set());

  React.useEffect(() => {
    if (viewDetailsData?.steps) {
      setSteps(viewDetailsData.steps);
    }
  }, [viewDetailsData?.steps]);

  // API call to update step status
  // const updateStepStatus = async (stepId: string, stepStatus: string) => {
  //   // Store original steps before making changes for potential rollback
  //   const originalSteps = [...steps];
  //   // Create unique key for this specific step+status combination
  //   const updateKey = `${stepId}-${stepStatus}`;

  //   try {
  //     setUpdatingSteps((prev) => new Set(prev).add(updateKey));

  //     // Optimistic update - update UI immediately for smooth experience
  //     setSteps((prevSteps) =>
  //       prevSteps.map((step) => {
  //         if (step._id === stepId) {
  //           return {
  //             ...step,
  //             stepStatus: stepStatus,
  //           };
  //         }
  //         return step;
  //       })
  //     );

  //     await closeApiRequest<{
  //       message: string;
  //       data: {
  //         _id: string;
  //         testStepsDetails: Array<{
  //           stepId: string;
  //           stepStatus: string;
  //           _id: string;
  //         }>;
  //       };
  //     }>({
  //       method: 'patch',
  //       url: `/api/v1/testCaseUnderTestRunRouter/addTestStepStatusToTestCaseUnderTestRun/${viewDetailsData._id}`,
  //       data: {
  //         stepStatus,
  //         stepId,
  //       },
  //     });

  //     // toast.success(response.message || 'Step status updated successfully');
  //   } catch (error) {
  //     console.error('Error updating step status:', error);

  //     // Revert optimistic update on error
  //     setSteps(originalSteps);
  //     toast.error('Failed to update step status. Please try again.');
  //   } finally {
  //     // Add a small delay to prevent flicker
  //     setTimeout(() => {
  //       setUpdatingSteps((prev) => {
  //         const newSet = new Set(prev);
  //         newSet.delete(updateKey);
  //         return newSet;
  //       });
  //     }, 300);
  //   }
  // };

  return (
    <Card className="border rounded-lg overflow-x-hidden w-full min-w-0">
      <CardContent className="space-y-6 min-w-0">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-slate-900">Steps:</h3>
        </div>

        {/* Safe padding wrapper to contain the offsets */}
        <div className="relative pl-4 overflow-x-hidden">
          {steps?.map((step, idx) => (
            <div
              key={step._id || idx}
              className="relative mb-4 hover:bg-slate-50 -mx-2 px-2 py-1 rounded transition-colors"
            >
              {/* Vertical connector line */}
              {idx < steps.length - 1 && (
                <div className="absolute top-6 -left-1 w-px h-full bg-slate-200" />
              )}

              {/* Step header with number */}
              <div className="flex items-start space-x-2 mb-2 -ml-4">
                <div className="flex items-center justify-center w-6 h-6 rounded-full bg-white border border-slate-300 text-xs font-medium text-[#717680] flex-shrink-0 mt-0.5">
                  {idx + 1}
                </div>
                <span className="text-sm break-words overflow-wrap-anywhere">
                  <strong>Step:</strong> {step.stepDescription}
                </span>
              </div>

              {/* Status Buttons - These only display step execution status, they do NOT create defects */}
              {/* Defects must be explicitly created through the defect creation flow */}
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
                      } ${
                        isReadOnly ? 'cursor-default' : 'cursor-default' // Changed from cursor-pointer to prevent accidental clicks
                      } transition-all duration-300 ease-in-out transform ${
                        isUpdating
                          ? 'opacity-50 cursor-not-allowed scale-95'
                          : ''
                      }`}
                      // NOTE: Status buttons are for display only in this view
                      // They do NOT create defects. Defects must be explicitly created
                      // through the defect creation form/panel.
                      // onClick handler is intentionally disabled to prevent automatic defect creation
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
                step.defect && (
                  <div className="bg-slate-100 rounded p-3 space-y-2 mb-4 transition-all duration-300 ease-in-out animate-in fade-in slide-in-from-top-2">
                    {/* Defect information if available */}
                    {step.defect.title && (
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-slate-600">
                          Defect:
                        </p>
                        <p className="text-sm text-slate-800 break-words overflow-wrap-anywhere">
                          {step.defect.title}
                        </p>
                      </div>
                    )}
                    {step.defect.actualResult && (
                      <div className="space-y-1">
                        <p className="text-xs font-semibold text-slate-600">
                          Actual Result:
                        </p>
                        <p className="text-sm text-slate-800 break-words overflow-wrap-anywhere">
                          {step.defect.actualResult}
                        </p>
                      </div>
                    )}

                    {/* Metadata from defect if available */}
                    {(step.defect.milestone ||
                      step.defect.severity ||
                      step.defect.timeSpent ||
                      step.defect.assignee) && (
                      <div className="flex flex-wrap items-center text-xs text-slate-600 mt-2 gap-x-6 gap-y-1">
                        {step.defect.milestone && (
                          <span>
                            <strong>Milestone:</strong> {step.defect.milestone}
                          </span>
                        )}
                        {step.defect.severity && (
                          <span>
                            <strong>Severity:</strong> {step.defect.severity}
                          </span>
                        )}
                        {step.defect.timeSpent && (
                          <span>
                            <strong>Time Spent:</strong> {step.defect.timeSpent}
                          </span>
                        )}
                        {step.defect.assignee && (
                          <span>
                            <strong>Assignee:</strong> {step.defect.assignee}
                          </span>
                        )}
                      </div>
                    )}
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
        <div className="bg-slate-50 rounded-md p-4 space-y-2 mb-4 border border-slate-200 shadow-sm w-full min-w-0 overflow-hidden">
          <div className="flex flex-col min-w-0 w-full">
            <h4 className="text-sm font-semibold text-slate-700 mb-2">
              Expected Result:
            </h4>
            <div className="min-w-0 w-full overflow-hidden">
              <p className="text-sm text-slate-600 pl-2 border-l-2 border-slate-300 break-all overflow-wrap-anywhere whitespace-pre-wrap leading-relaxed max-w-full">
                {viewDetailsData?.expectedResult}
              </p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
});

TestStepsCard.displayName = 'TestStepsCard';
