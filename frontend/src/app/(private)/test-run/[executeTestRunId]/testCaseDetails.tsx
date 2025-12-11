/* eslint-disable @typescript-eslint/no-explicit-any */
import Loader from '@/components/custom/loder';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { openApiRequest } from '@/utils/api-resolver/api';
import { format } from 'date-fns';
import { ChevronLeft } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import type {
  Step,
  TestCaseDetails,
  TestCaseDetailsResponse,
  TestCaseHistoryItem,
  TestCaseHistoryResponse,
} from '../testRunTypes';
import DefectDetails from './defectDetails';
import { StatusDropdown } from './statusDropdown';
import { TestStepsCard } from './testStepsUI';

type TestCaseDetailsProps = {
  viewTestCaseData?: {
    testCaseId: string;
    testRunId: string;
  };
  onStatusUpdated?: (testCaseId: string, newStatus: string) => void;
  onHistoryRefreshNeeded?: () => void;
};

export default function TestCaseDetails({
  viewTestCaseData,
  onStatusUpdated,
  onHistoryRefreshNeeded,
}: TestCaseDetailsProps) {
  const [viewDetailsData, setViewDetailsData] = useState<TestCaseDetails>();
  const [testCaseHistory, setTestCaseHistory] = useState<TestCaseHistoryItem[]>(
    []
  );
  const [isLoadingHistory, setIsLoadingHistory] = useState<boolean>(false);
  const [isLoadingDetails, setIsLoadingDetails] = useState<boolean>(false);
  const [loadingHistoryItemId, setLoadingHistoryItemId] = useState<
    string | null
  >(null);
  const [selectedDefect, setSelectedDefect] = useState<{
    step: Step;
    defect: any;
    stepIndex: number;
    defectIndex: number;
  } | null>(null);
  const [activeDefectId, setActiveDefectId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>('run-history');
  const [, setIsRefreshing] = useState<boolean>(false);

  // Refs for managing ongoing requests and debouncing
  const currentRequestRef = useRef<AbortController | null>(null);
  const debounceTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const historyPollingRef = useRef<NodeJS.Timeout | null>(null);
  const isHistoryPollingActive = useRef<boolean>(false);

  // Callback to update steps in viewDetailsData when steps are modified in TestStepsCard
  const handleStepsUpdate = useCallback((updatedSteps: Step[]) => {
    setViewDetailsData((prev) => {
      if (!prev) return prev;
      // Only update if steps have actually changed
      const stepsChanged =
        JSON.stringify(prev.steps) !== JSON.stringify(updatedSteps);
      return stepsChanged ? { ...prev, steps: updatedSteps } : prev;
    });
  }, []);

  // Debounced function to handle test case details fetching
  const getTestCaseDetails = useCallback(
    async (testCaseId: string, testRunId: string, fromHistory = false) => {
      // Clear any existing debounce timeout
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }

      // Cancel any ongoing request
      if (currentRequestRef.current) {
        currentRequestRef.current.abort();
      }

      // If this is from history and already loading the same item, ignore
      if (fromHistory && loadingHistoryItemId === testCaseId) {
        return;
      }

      // Set loading states
      if (fromHistory) {
        setLoadingHistoryItemId(testCaseId);
      } else {
        setIsLoadingDetails(true);
      }

      // Create new abort controller for this request
      const abortController = new AbortController();
      currentRequestRef.current = abortController;

      try {
        const response = await openApiRequest<TestCaseDetailsResponse>({
          method: 'get',
          url: `/api/v1/testCaseUnderTestRunRouter/getTestCasesUnderTestRunByGlobalTestCaseId/${testCaseId}?testRunModelId=${testRunId}`,
          headers: { 'Content-Type': 'application/json' },
          signal: abortController.signal,
        });

        // Check if request was aborted
        if (abortController.signal.aborted) {
          return;
        }

        if (response?.data.success) {
          const testCases = response.data.testCases;
          if (testCases && testCases.length > 0) {
            setViewDetailsData(testCases[0]);
          } else {
            throw new Error('No test case data found in response');
          }
        } else {
          // If we get here, the API call was successful but success is false
          // We'll use a generic error message since the response type doesn't include a message field
          throw new Error(
            'Failed to fetch test case details: Server returned unsuccessful response'
          );
        }
      } catch (error: unknown) {
        // Don't show error for aborted requests
        if (
          error instanceof Error &&
          error.name !== 'AbortError' &&
          !abortController.signal.aborted
        ) {
          console.error('Error fetching test case details:', error);
          toast.error('Failed to load test case details. Please try again.');
        }
      } finally {
        // Only clear loading states if this request wasn't aborted
        if (!abortController.signal.aborted) {
          if (fromHistory) {
            setLoadingHistoryItemId(null);
          } else {
            setIsLoadingDetails(false);
          }
        }

        // Clear the current request ref if it's this request
        if (currentRequestRef.current === abortController) {
          currentRequestRef.current = null;
        }
      }
    },
    [loadingHistoryItemId]
  );

  // Debounced click handler for history items
  const handleHistoryItemClick = useCallback(
    (testCaseId: string, testRunId: string) => {
      // Clear any existing timeout
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }

      // Prevent clicks if already loading this item
      if (loadingHistoryItemId === testCaseId) {
        return;
      }

      // Set a small debounce to prevent rapid clicks
      debounceTimeoutRef.current = setTimeout(() => {
        getTestCaseDetails(testCaseId, testRunId, true);
      }, 100); // 100ms debounce
    },
    [getTestCaseDetails, loadingHistoryItemId]
  );

  const getTestCaseHistory = async (testCaseId: string, silent = false) => {
    if (!silent) {
      setIsLoadingHistory(true);
    } else {
      setIsRefreshing(true);
    }

    try {
      const response = await openApiRequest<TestCaseHistoryResponse>({
        method: 'get',
        url: `/api/v1/testCaseUnderTestRunRouter/getTestCaseUnderTestRunHistory/${testCaseId}`,
        headers: { 'Content-Type': 'application/json' },
      });

      if (response?.data.success && response.status == 200) {
        setTestCaseHistory(response?.data?.data);
      }
    } catch (error) {
      console.error(error);
      if (!silent) {
        toast.error('An error occurred while fetching test case history');
      }
    } finally {
      if (!silent) {
        setIsLoadingHistory(false);
      } else {
        setIsRefreshing(false);
      }
    }
  };

  // Start polling for history updates
  const startHistoryPolling = useCallback((testCaseId: string) => {
    if (isHistoryPollingActive.current) return;

    isHistoryPollingActive.current = true;

    const poll = () => {
      if (!isHistoryPollingActive.current) return;

      getTestCaseHistory(testCaseId, true); // Silent update

      historyPollingRef.current = setTimeout(() => {
        poll();
      }, 5000); // Poll every 5 seconds
    };

    // Start polling after initial load
    historyPollingRef.current = setTimeout(() => {
      poll();
    }, 5000);
  }, []);

  // Stop polling
  const stopHistoryPolling = useCallback(() => {
    isHistoryPollingActive.current = false;
    if (historyPollingRef.current) {
      clearTimeout(historyPollingRef.current);
      historyPollingRef.current = null;
    }
  }, []);

  // Refresh history immediately (for status updates)
  const refreshHistoryImmediately = useCallback((testCaseId: string) => {
    getTestCaseHistory(testCaseId, true);
  }, []);

  // Expose refresh function to parent component
  useEffect(() => {
    if (onHistoryRefreshNeeded && viewDetailsData?.globalTestCaseId) {
      onHistoryRefreshNeeded();
    }
  }, [onHistoryRefreshNeeded, viewDetailsData?.globalTestCaseId]);

  useEffect(() => {
    if (
      !viewTestCaseData ||
      !viewTestCaseData.testCaseId ||
      !viewTestCaseData.testRunId
    )
      return;
    // Always refetch when viewTestCaseData changes, even if values appear the same
    // This ensures data is refreshed when modal is reopened after test run is closed
    getTestCaseDetails(viewTestCaseData.testCaseId, viewTestCaseData.testRunId);
  }, [viewTestCaseData, getTestCaseDetails]);

  useEffect(() => {
    if (viewDetailsData?.globalTestCaseId && activeTab === 'run-history') {
      getTestCaseHistory(viewDetailsData.globalTestCaseId);
      startHistoryPolling(viewDetailsData.globalTestCaseId);
    } else {
      stopHistoryPolling();
    }

    return () => {
      stopHistoryPolling();
    };
  }, [
    viewDetailsData?.globalTestCaseId,
    activeTab,
    startHistoryPolling,
    stopHistoryPolling,
  ]);

  // Reset state when viewTestCaseData is cleared (modal closed)
  useEffect(() => {
    if (!viewTestCaseData) {
      setViewDetailsData(undefined);
      setTestCaseHistory([]);
      setActiveTab('run-history');
      setSelectedDefect(null);
      setActiveDefectId(null);
    }
  }, [viewTestCaseData]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      // Cancel any ongoing requests
      if (currentRequestRef.current) {
        currentRequestRef.current.abort();
      }
      // Clear any pending timeouts
      if (debounceTimeoutRef.current) {
        clearTimeout(debounceTimeoutRef.current);
      }
      // Stop history polling
      stopHistoryPolling();
    };
  }, [stopHistoryPolling]);

  return (
    <div className="b-[#F5F5F5] flex flex-col h-full relative">
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b bg-white p-4 shadow-sm">
        <h1 className="font-body leading-lg text-lg font-semibold tracking-normal">
          TC - {viewDetailsData?.testCaseId}: {viewDetailsData?.title}
        </h1>
        <div className="flex items-center justify-between "></div>
      </div>

      {/* Main Layout */}
      <div className="flex flex-1 p-0 bg-[#F5F5F5]">
        {/* Left sidebar */}
        <aside className="h-full w-[450px]  border-r border-gray-200 bg-white px-4 shadow-sm">
          <h2 className="mt-1 mb-2 font-sans text-sm leading-5 font-medium tracking-normal">
            Test Case Details
          </h2>
          <div className="-mx-4">
            <Separator className="mb-6 w-full" />
          </div>
          {/* Title */}

          {/* Properties */}
          <div className="mb-6 space-y-2">
            <div className="flex justify-between">
              <span className="text-sm font-medium text-gray-600">Status:</span>
              <div className="flex items-center gap-1">
                {viewDetailsData && viewTestCaseData ? (
                  <StatusDropdown
                    testRunId={viewDetailsData.testRunModelId}
                    testCaseId={viewDetailsData._id}
                    suiteId={viewDetailsData.testSuiteId}
                    status={viewDetailsData.status}
                    steps={viewDetailsData.steps}
                    onUpdated={(newStatus) => {
                      setViewDetailsData((prev) => {
                        if (!prev) return prev;
                        return {
                          ...prev,
                          status: newStatus,
                        };
                      });
                      // Call the progress update callback with testCaseId and newStatus
                      onStatusUpdated?.(viewDetailsData._id, newStatus);

                      // Refresh history immediately when status changes
                      if (
                        viewDetailsData?.globalTestCaseId &&
                        activeTab === 'run-history'
                      ) {
                        refreshHistoryImmediately(
                          viewDetailsData.globalTestCaseId
                        );
                      }
                    }}
                  />
                ) : (
                  <div className="flex items-center gap-1">
                    <span
                      className={`inline-block h-2 w-2 rounded-full ${
                        viewDetailsData?.status === 'passed'
                          ? 'bg-green-600'
                          : viewDetailsData?.status === 'failed'
                            ? 'bg-red-600'
                            : viewDetailsData?.status === 'blocked'
                              ? 'bg-yellow-600'
                              : 'bg-slate-600'
                      }`}
                    ></span>
                    <span className="text-sm">{viewDetailsData?.status}</span>
                  </div>
                )}
              </div>
            </div>
            <div className="flex justify-between">
              <span className="text-sm font-medium text-gray-600">Owner:</span>
              <span className="text-sm font-medium text-gray-800">
                {viewDetailsData?.owner.name}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm font-medium text-gray-600">
                Priority:
              </span>
              <span className="text-sm font-medium text-gray-800">
                {viewDetailsData?.priority}
              </span>
            </div>
          </div>

          {/* Tags */}
          <div className="mb-6">
            <span className="text-sm font-medium text-gray-600">Tags:</span>
            <div className="mt-2 flex flex-wrap gap-2">
              {viewDetailsData?.tags.map((tag) => (
                <Badge
                  key={tag}
                  variant="outline"
                  className="border border-purple-200 bg-purple-50 text-purple-600"
                >
                  {tag}
                </Badge>
              ))}
            </div>
          </div>
        </aside>

        {/* Main content */}
        <main className="w-full p-4 relative">
          {/* Loading overlay for main content */}
          {loadingHistoryItemId && (
            <div className="absolute inset-0 bg-white/90 backdrop-blur-sm z-10 flex items-center justify-center">
              <div className="flex flex-col items-center gap-3 bg-white rounded-lg shadow-lg p-6 border">
                <Loader size="small" />
                <p className="text-sm text-gray-600 font-medium">
                  Loading test case details...
                </p>
              </div>
            </div>
          )}

          <ScrollArea className="h-[80vh] overflow-x-auto overflow-y-auto">
            <div className="flex h-full flex-col">
              {/* Description */}
              <section className="space-y-2 px-4">
                <h3 className="text-sm font-semibold text-gray-700">
                  Description:
                </h3>
                <p className="font-sans text-sm leading-5 font-medium tracking-normal text-gray-600">
                  {viewDetailsData?.description || 'No description specified'}
                </p>
              </section>

              <Separator className="my-4" />

              {/* Pre-Conditions */}
              <section className="space-y-2 px-4">
                <h3 className="text-sm font-semibold text-gray-700">
                  Pre Conditions:
                </h3>
                <p className="font-sans text-sm leading-5 font-medium tracking-normal text-gray-600">
                  {viewDetailsData?.preConditions &&
                  viewDetailsData.preConditions.trim()
                    ? viewDetailsData.preConditions
                    : 'No pre-conditions specified'}
                </p>
              </section>

              <Separator className="my-4" />
              {viewDetailsData?.steps.length && (
                <TestStepsCard
                  viewDetailsData={viewDetailsData}
                  onStepsUpdate={handleStepsUpdate}
                  onRefreshTestCase={() => {
                    if (viewTestCaseData) {
                      getTestCaseDetails(
                        viewTestCaseData.testCaseId,
                        viewTestCaseData.testRunId
                      );
                    }
                  }}
                />
              )}
              {/* <AttachedFiles /> */}
            </div>
          </ScrollArea>
        </main>
        <aside className="h-full w-[330px] min-w-[330px] max-w-[330px] border-l border-gray-200 bg-white shadow-sm">
          <Tabs
            defaultValue="run-history"
            className="h-full flex flex-col"
            onValueChange={(value) => {
              setActiveTab(value);

              if (value === 'defects' && selectedDefect) {
                // When switching back to defects tab, maintain the active defect
                setActiveDefectId(selectedDefect.step._id);
              } else if (
                value === 'run-history' &&
                viewDetailsData?.globalTestCaseId
              ) {
                // When switching to run-history tab, fetch the history
                getTestCaseHistory(viewDetailsData.globalTestCaseId);
              }
            }}
          >
            {/* Tabs Header - OUTSIDE of padding */}
            <TabsList className="grid grid-cols-2 w-full bg-gray-50 border-b border-gray-200 rounded-none p-0">
              <TabsTrigger
                value="run-history"
                className="text-xs border-none focus-visible:ring-0 rounded-none shadow-none focus:shadow-none focus-visible:shadow-none 
                  data-[state=active]:text-purple-700 data-[state=active]:bg-purple-50 cursor-pointer"
              >
                Run History
              </TabsTrigger>
              <TabsTrigger
                value="defects"
                className="text-xs font-medium text-gray-700 py-2 hover:bg-gray-100 transition rounded-none shadow-none focus:shadow-none focus-visible:shadow-none 
                  data-[state=active]:text-purple-700 data-[state=active]:bg-purple-50 cursor-pointer"
              >
                Defects
              </TabsTrigger>
            </TabsList>

            {/* Content with side padding */}
            <div className="flex-1 overflow-hidden">
              <TabsContent
                value="run-history"
                className="h-[calc(100vh-240px)] sm:h-[calc(100vh-220px)] md:h-[calc(100vh-200px)] lg:h-[530px] xl:h-[580px] flex flex-col p-4"
              >
                {/* Fixed Header - Won't Scroll */}
                <div className="flex-shrink-0 mb-4">
                  <div className="flex items-center justify-between mb-1">
                    <h2 className="text-xs font-semibold text-gray-700">
                      Run History
                    </h2>
                  </div>
                  <p className="text-[11px] text-gray-500">
                    Previous test runs where this test case was executed.
                  </p>
                </div>

                {/* Scrollable Content Area */}
                <div className="flex-1 overflow-y-auto">
                  {isLoadingHistory ? (
                    <div className="flex justify-center items-center py-8">
                      <div className="animate-spin h-5 w-5 border-2 border-purple-500 rounded-full border-t-transparent"></div>
                    </div>
                  ) : testCaseHistory.length === 0 ? (
                    <div className="text-center py-8">
                      <p className="text-sm text-gray-500">
                        No history available
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3 pr-2">
                      {testCaseHistory.map((historyItem, idx) => {
                        // More robust active state detection
                        const isActive =
                          viewDetailsData?.testRunModelId ===
                          historyItem.testRunModelId;
                        const isLoading =
                          loadingHistoryItemId ===
                          historyItem.testCaseUnderTestRunModelId;
                        const isDisabled =
                          loadingHistoryItemId !== null && !isLoading;

                        return (
                          <div
                            key={`${historyItem.testRunModelId}-${historyItem.testCaseUnderTestRunModelId}-${idx}`}
                            className={`
                            flex items-center justify-between rounded-md p-2 border transition-all duration-200
                            ${
                              isActive
                                ? 'bg-[#F0E9FF] border-purple-200 shadow-sm'
                                : isLoading
                                  ? 'bg-blue-50 border-blue-200 cursor-wait'
                                  : isDisabled
                                    ? 'bg-gray-50 border-gray-100 opacity-60 cursor-not-allowed'
                                    : 'bg-white border-gray-100 hover:bg-gray-50 hover:shadow-sm cursor-pointer'
                            }
                          `}
                            onClick={() => {
                              if (isDisabled || isLoading || isActive) return;
                              handleHistoryItemClick(
                                historyItem.testCaseUnderTestRunModelId,
                                historyItem.testRunModelId
                              );
                            }}
                          >
                            <div className="flex items-center space-x-3">
                              <div
                                className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold transition-colors
                              ${
                                isLoading
                                  ? 'bg-blue-100 text-blue-700'
                                  : 'bg-purple-100 text-purple-700'
                              }`}
                              >
                                {isLoading ? (
                                  <div className="animate-spin h-3 w-3 border border-blue-700 rounded-full border-t-transparent"></div>
                                ) : (
                                  'R'
                                )}
                              </div>
                              <div>
                                <p className="text-xs text-gray-600 font-semibold">
                                  R -{historyItem.testRunId}
                                </p>
                                <p className="text-xs text-gray-600">
                                  {historyItem.testRunTitle}
                                </p>
                                <p className="text-[10px] text-gray-400">
                                  <span className="mr-1">🕒</span>
                                  {format(
                                    new Date(historyItem.testRunUpdatedAt),
                                    'dd MMM yyyy, HH:mm'
                                  )}
                                </p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2">
                              {isActive && (
                                <div className="w-2 h-2 bg-purple-600 rounded-full animate-pulse"></div>
                              )}
                              <Badge
                                variant="outline"
                                className={`text-[10px] px-2 py-0.5 rounded-sm ${
                                  historyItem.status === 'passed'
                                    ? 'border-green-200 bg-green-50 text-green-600'
                                    : historyItem.status === 'failed'
                                      ? 'border-red-200 bg-red-50 text-red-600'
                                      : historyItem.status === 'blocked'
                                        ? 'border-yellow-200 bg-yellow-50 text-yellow-600'
                                        : historyItem.status === 'skipped'
                                          ? 'border-slate-200 bg-slate-50 text-slate-600'
                                          : 'border-purple-200 bg-purple-50 text-purple-600'
                                }`}
                              >
                                {historyItem.status.charAt(0).toUpperCase() +
                                  historyItem.status.slice(1)}
                              </Badge>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </TabsContent>

              <TabsContent
                value="defects"
                className="h-[calc(100vh-240px)] sm:h-[calc(100vh-220px)] md:h-[calc(100vh-200px)] lg:h-[530px] xl:h-[580px] flex flex-col p-4"
              >
                {selectedDefect ? (
                  // Show defect details
                  <div className="h-full flex flex-col">
                    <div
                      className="flex items-center gap-1 text-xs text-muted-foreground cursor-pointer mb-4 hover:text-purple-600 transition-colors flex-shrink-0"
                      onClick={() => {
                        // Keep the active defect highlighted when returning to the list
                        setSelectedDefect(null);
                      }}
                    >
                      <ChevronLeft className="w-3 h-3" /> Back to Defects
                    </div>
                    <div className="flex-1 overflow-y-auto">
                      <DefectDetails defect={selectedDefect} />
                    </div>
                  </div>
                ) : (
                  // Show defect list
                  <>
                    {/* Fixed Header - Won't Scroll */}
                    <div className="flex-shrink-0 mb-4">
                      <h2 className="text-xs font-semibold text-gray-700 mb-1">
                        Defects
                      </h2>
                      <p className="text-[11px] text-gray-500">
                        You can manage all defects from here.
                      </p>
                    </div>

                    {/* Scrollable Content Area */}
                    <div className="flex-1 overflow-y-auto">
                      {(() => {
                        // Create a flat list of all defects from all steps
                        const allDefects =
                          viewDetailsData?.steps.reduce<
                            Array<{
                              defect: any;
                              step: any;
                              stepIndex: number;
                              defectIndex: number;
                              defectId: string;
                            }>
                          >((acc, step, stepIndex) => {
                            const stepDefects = step.defects || [];
                            stepDefects.forEach((defect, defectIndex) => {
                              if (defect?.title) {
                                acc.push({
                                  defect,
                                  step,
                                  stepIndex,
                                  defectIndex,
                                  defectId: `${step._id}-${defectIndex}`,
                                });
                              }
                            });
                            return acc;
                          }, []) || [];

                        if (allDefects.length === 0) {
                          return (
                            <div className="text-center py-8">
                              <p className="text-sm text-gray-500">
                                No defects reported for this test case
                              </p>
                            </div>
                          );
                        }

                        return (
                          <div className="space-y-3 pr-2">
                            {allDefects.map((defectItem, idx) => (
                              <div
                                key={defectItem.defectId}
                                className={`flex items-center justify-between rounded-md p-2 border border-gray-100 hover:shadow-sm transition cursor-pointer ${
                                  activeDefectId === defectItem.defectId
                                    ? 'bg-[#F0E9FF]'
                                    : 'bg-white'
                                }`}
                                onClick={() => {
                                  setActiveDefectId(defectItem.defectId);
                                  setSelectedDefect({
                                    step: defectItem.step,
                                    defect: defectItem.defect,
                                    stepIndex: defectItem.stepIndex,
                                    defectIndex: defectItem.defectIndex,
                                  });
                                }}
                              >
                                <div className="flex items-center space-x-3">
                                  <div
                                    className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${
                                      defectItem.defect?.status === 'failed'
                                        ? 'bg-red-100 text-red-700'
                                        : defectItem.defect?.status ===
                                            'blocked'
                                          ? 'bg-yellow-100 text-yellow-700'
                                          : 'bg-purple-100 text-purple-700'
                                    }`}
                                  >
                                    D{idx + 1}
                                  </div>
                                  <div>
                                    <p className="text-xs text-gray-600">
                                      {defectItem.defect?.title || 'No Title'}
                                    </p>
                                    <p className="text-[10px] text-gray-400">
                                      <span className="mr-1">📋</span>
                                      Step {defectItem.stepIndex + 1} •
                                      <span className="mr-1"> ⚠️</span>
                                      {defectItem.defect?.severity ||
                                        'Medium'}{' '}
                                      severity
                                    </p>
                                  </div>
                                </div>
                                <Badge
                                  variant="outline"
                                  className={`text-[10px] px-2 py-0.5 rounded-full ${
                                    defectItem.defect?.status === 'failed'
                                      ? 'border-red-200 bg-red-50 text-red-600'
                                      : defectItem.defect?.status === 'blocked'
                                        ? 'border-yellow-200 bg-yellow-50 text-yellow-600'
                                        : 'border-purple-200 bg-purple-50 text-purple-600'
                                  }`}
                                >
                                  {defectItem.defect?.status
                                    ? defectItem.defect.status
                                        .charAt(0)
                                        .toUpperCase() +
                                      defectItem.defect.status.slice(1)
                                    : 'No Status'}
                                </Badge>
                              </div>
                            ))}
                          </div>
                        );
                      })()}
                    </div>
                  </>
                )}
              </TabsContent>
            </div>
          </Tabs>
        </aside>
      </div>

      {/* Loading Overlay */}
      {isLoadingDetails && (
        <div className="absolute inset-0 bg-white bg-opacity-80 flex items-center justify-center z-50">
          <div className="flex flex-col items-center gap-3">
            <Loader size="small" />
            {/* <p className="text-sm text-gray-600">Loading test case details...</p> */}
          </div>
        </div>
      )}
    </div>
  );
}
