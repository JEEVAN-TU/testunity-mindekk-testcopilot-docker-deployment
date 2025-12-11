import { DeleteDialog } from '@/components/custom/deleteDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { closeApiRequest, openApiRequest } from '@/utils/api-resolver/api';
import { isCurrentUserProjectAdmin } from '@/utils/permissions';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';

interface TestCaseData {
  _id: string;
  testCaseId: string;
  title: string;
  preCondition: string;
  description: string;
  steps: string[];
  expectedResult: string[];
  actualResult: string[];
  passFail: string;
  priority: string;
  testSuiteId: string | null;
  createdBy: {
    _id: string;
    name: string;
    email: string;
  };
  status: string;
  figmaUrl?: string;
  figmaFrameId?: string;
  figmaFileKey?: string;
  createdAt: string;
  updatedAt: string;
  __v: number;
  testType?: string;
  typeOfTestCase?: string;
  tags?: string[];
}

interface TestCaseResponse {
  success: boolean;
  data: TestCaseData[];
}

interface RemoveTestCaseFromTestSuiteResponse {
  success: boolean;
  message: string;
}

export interface TestCaseHistoryItem {
  testRunModelId: string;
  testCaseUnderTestRunModelId: string;
  globalTestCaseId: string;
  testRunId: string;
  testRunTitle: string;
  testRunUpdatedAt: string;
  testCaseId: string;
  status: string;
  testSuiteId: string;
}

export interface TestCaseHistoryResponse {
  success: boolean;
  data: TestCaseHistoryItem[];
}

export default function TestCaseDetails({
  testCaseIdForView,
  testSuiteIdForView,
  instantUpdateTestCaseTable,
  setOpenViewTestCaseModal,
}: {
  testCaseIdForView: string;
  testSuiteIdForView: string;
  instantUpdateTestCaseTable: (suiteId: string | number) => void;
  setOpenViewTestCaseModal: (open: boolean) => void;
}) {
  const [testCase, setTestCase] = useState<TestCaseData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [openDeleteTestSuiteModal, setOpenDeleteTestSuiteModal] =
    useState<boolean>(false);
  const [isLoadingDeletingTest, setIsLoadingDeletingTest] =
    useState<boolean>(false);
  const [canEditDelete, setCanEditDelete] = useState<boolean>(false);
  const [testCaseHistory, setTestCaseHistory] = useState<TestCaseHistoryItem[]>(
    []
  );
  const [isHistoryLoading, setIsHistoryLoading] = useState<boolean>(false);

  const fetchTestCaseData = useCallback(
    async (forceRefresh = false) => {
      try {
        setLoading(true);
        const timestamp = forceRefresh ? `&_t=${new Date().getTime()}` : '';
        const response = await openApiRequest<TestCaseResponse>({
          method: 'get',
          url: `/api/v1/testCases/getTestCase?id=${testCaseIdForView}${timestamp}`,
          headers: { 'Content-Type': 'application/json' },
        });

        if (
          response.status === 200 &&
          response.data.success &&
          response.data.data.length > 0
        ) {
          const testCaseData = response.data.data[0];

          // Map typeOfTestCase to testType if testType is not present
          if (!testCaseData.testType && testCaseData.typeOfTestCase) {
            testCaseData.testType = testCaseData.typeOfTestCase;
          }

          console.log('Test case data after mapping:', testCaseData);
          setTestCase(testCaseData);
        } else {
          setError('Failed to fetch test case data');
          toast.error('Failed to fetch test case data');
        }
      } catch (err) {
        console.error('Error fetching test case:', err);
        setError('An error occurred while fetching test case data');
        toast.error('An error occurred while fetching test case data');
      } finally {
        setLoading(false);
      }
    },
    [testCaseIdForView]
  );

  useEffect(() => {
    fetchTestCaseData();
  }, [fetchTestCaseData]);

  useEffect(() => {
    const fetchTestCaseHistory = async () => {
      setIsHistoryLoading(true);
      try {
        const response = await closeApiRequest<TestCaseHistoryResponse>({
          method: 'get',
          url: `/api/v1/testCaseUnderTestRunRouter/getTestCaseUnderTestRunHistory/${testCaseIdForView}`,
          headers: { 'Content-Type': 'application/json' },
        });

        if (response.success) {
          // Set empty array if no history is available
          setTestCaseHistory(response.data || []);
        } else {
          console.warn('Failed to fetch test case history');
          // Show error if the request was not successful
          if (!response.success) {
            toast.error('Failed to fetch test case history');
          }
        }
      } catch (error) {
        console.error('Error fetching test case history:', error);
        toast.error('An error occurred while fetching test case history');
      } finally {
        setIsHistoryLoading(false);
      }
    };

    fetchTestCaseHistory();
  }, [testCaseIdForView]);

  useEffect(() => {
    const checkAdminPermission = async () => {
      try {
        const isAdmin = await isCurrentUserProjectAdmin();
        setCanEditDelete(isAdmin);
      } catch (error) {
        console.error('Error checking admin permissions:', error);
        setCanEditDelete(false);
      }
    };

    checkAdminPermission();
  }, []);

  // Convert steps from string array to object array with id
  const steps =
    testCase?.steps.map((step, index) => ({
      id: index + 1,
      text: step,
      status: 'Pending',
    })) || [];

  const handleRemoveFromSuite = async () => {
    setIsLoadingDeletingTest(true);
    try {
      const response =
        await openApiRequest<RemoveTestCaseFromTestSuiteResponse>({
          method: 'delete',
          url: `api/v1/testSuits/removeTestCasesFromTestSuite/${testSuiteIdForView}`,
          headers: { 'Content-Type': 'application/json' },
          data: {
            testCaseIds: [testCaseIdForView],
          },
        });

      if (response.status === 200 && response.data.success) {
        toast.success('Test case removed from suite successfully');
        instantUpdateTestCaseTable(testSuiteIdForView);
        setOpenViewTestCaseModal(false);
      } else {
        toast.error('Failed to remove test case from suite');
      }
    } catch (err) {
      console.error('Error removing test case from suite:', err);
      toast.error('An error occurred while removing test case from suite');
    } finally {
      setIsLoadingDeletingTest(false);
    }
  };

  // Function to get status color
  const getStatusColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'passed':
        return 'bg-green-600';
      case 'failed':
        return 'bg-red-600';
      case 'blocked':
        return 'bg-orange-600';
      case 'pending':
      default:
        return 'bg-gray-400';
    }
  };

  // Function to capitalize first letter
  const capitalize = (str: string) => {
    return str.charAt(0).toUpperCase() + str.slice(1).toLowerCase();
  };

  // Function to format date for history
  const formatHistoryDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  };

  // Function to get status badge color for history
  const getHistoryStatusBadgeColor = (status: string) => {
    switch (status?.toLowerCase()) {
      case 'passed':
        return 'border-green-400 bg-green-50 text-green-600';
      case 'failed':
        return 'border-red-400 bg-red-50 text-red-600';
      case 'blocked':
        return 'border-orange-400 bg-orange-50 text-orange-600';
      case 'pending':
      case 'in progress':
        return 'border-blue-400 bg-blue-50 text-blue-600';
      default:
        return 'border-gray-400 bg-gray-50 text-gray-600';
    }
  };

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center">
        <p>Loading test case details...</p>
      </div>
    );
  }

  if (error || !testCase) {
    return (
      <div className="flex h-full items-center justify-center">
        <p className="text-red-500">{error || 'Test case not found'}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-[#F5F5F5]">
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b bg-white p-4 shadow-sm">
        <h1 className="text-lg font-semibold">
          {testCase.testCaseId}: {testCase.title}
        </h1>
        {canEditDelete && (
          <Button
            variant="ghost"
            className="text-sm text-red-600"
            onClick={() => setOpenDeleteTestSuiteModal(true)}
          >
            Remove from Suites
          </Button>
        )}
      </div>

      {/* Main Layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left sidebar */}
        <aside className="w-[300px] border-r border-gray-200 bg-white p-4 shadow-sm overflow-y-auto">
          <h2 className="mt-1 mb-2 font-sans text-sm font-medium text-gray-700">
            Test Case Details
          </h2>
          <Separator className="mb-6 w-full" />
          {/* Title & Description */}
          {/* <div className="mb-6">
            <a
              href="#"
              className="text-sm font-medium text-violet-600 hover:underline"
            >
              {testCase.testCaseId}
            </a>
            <p className="mt-1 text-sm font-medium text-gray-800">
              {testCase?.title}
            </p>
          </div> */}
          {/* <Separator className="mb-6" /> */}
          {/* Properties */}
          <div className="mb-6 space-y-2">
            <div className="flex justify-between">
              <span className="text-sm font-medium text-gray-600">Status:</span>
              <div className="flex items-center gap-1">
                <span
                  className={`h-2 w-2 rounded-full ${getStatusColor(testCase.status)}`}
                ></span>
                <span className="text-sm">{capitalize(testCase.status)}</span>
              </div>
            </div>
            <div className="flex justify-between">
              <span className="text-sm font-medium text-gray-600">Owner:</span>
              <span className="text-sm font-medium text-gray-800">
                {testCase.createdBy.name}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm font-medium text-gray-600">
                Priority:
              </span>
              <span className="text-sm font-medium text-gray-800">
                {capitalize(testCase.priority)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm font-medium text-gray-600">
                Test Type:
              </span>
              <span className="text-sm font-medium text-gray-800">
                {testCase.testType ||
                  testCase.typeOfTestCase ||
                  'Not specified'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm font-medium text-gray-600">
                Test Automation Status:
              </span>
              <span className="text-sm font-medium text-gray-800">
                {testCase.passFail ? 'Yes' : 'No'}
              </span>
            </div>
            <div className="mb-6">
              <span className="text-sm font-medium text-gray-600">Tags:</span>
              <div className="mt-2 flex flex-wrap gap-2">
                {testCase.tags && testCase.tags.length > 0 ? (
                  testCase.tags.map((tag, index) => (
                    <Badge
                      key={index}
                      variant="outline"
                      className="border-blue-200 bg-blue-50 text-blue-600"
                    >
                      {tag}
                    </Badge>
                  ))
                ) : (
                  <span className="text-sm text-gray-500">No tags</span>
                )}
              </div>
            </div>
            {/* Connect Jira */}
            {/* <div>
              <p className="mb-2 text-sm font-medium text-gray-600">
                Setup your requirement Management tool:
              </p>
              <Button variant="outline" className="gap-2">
                <Image
                  src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/jira/jira-original.svg"
                  alt="Jira"
                  className="h-4 w-4"
                  width={20}
                  height={20}
                />
                Connect Jira
              </Button>
            </div> */}
          </div>
          {/* Tags */}
          {/* <div className="mb-6">
            <span className="text-sm font-medium text-gray-600">Tags:</span>
            <div className="mt-2 flex flex-wrap gap-2">
              <Badge
                variant="outline"
                className="border-purple-200 bg-purple-50 text-purple-600"
              >
                API
              </Badge>
              <Badge
                variant="outline"
                className="border-blue-200 bg-blue-50 text-blue-600"
              >
                Backend
              </Badge>
            </div>
          </div> */}
        </aside>

        {/* Main content */}
        <main className="flex-1 p-4 overflow-hidden">
          <ScrollArea className="h-full">
            <div className="flex flex-col space-y-6">
              {/* Description */}
              <section className="px-4">
                <h3 className="text-sm font-semibold text-gray-700">
                  Description:
                </h3>
                <p className="mt-1 text-sm text-gray-600">
                  {testCase.description}
                </p>
              </section>
              <Separator className="my-4" />
              {/* Pre-Conditions */}
              <section className="px-4">
                <h3 className="text-sm font-semibold text-gray-700">
                  Pre Conditions:
                </h3>
                <p className="mt-1 text-sm text-gray-600">
                  {testCase.preCondition || 'No pre-conditions specified'}
                </p>
              </section>
              <Separator className="my-4" />
              <div className="rounded-lg border border-gray-200 bg-white p-4 shadow-sm">
                {steps.map((step) => {
                  return (
                    <div
                      key={step.id}
                      className="flex items-start space-x-4 mb-3 last:mb-0"
                    >
                      <div
                        className={`h-6 w-6 flex items-center text-xs justify-center rounded-full border font-mono text-gray-500`}
                      >
                        {step.id}
                      </div>
                      <p className="flex-1 text-sm font-medium text-gray-700">
                        <span className="font-semibold">Step:</span> {step.text}
                      </p>
                    </div>
                  );
                })}
              </div>
              <section className="px-4">
                <h3 className="text-sm font-semibold text-gray-700">
                  Expected result:
                </h3>
                {testCase.expectedResult.map((result, index) => (
                  <p key={index} className="mt-1 text-sm text-gray-600">
                    {result}
                  </p>
                ))}
              </section>
              <Separator className="my-4" />
              <section className="px-4">
                <h3 className="text-sm font-semibold text-gray-700">
                  Actual result:
                </h3>
                {testCase.actualResult &&
                testCase.actualResult.length > 0 &&
                testCase.actualResult[0] !== '' ? (
                  testCase.actualResult.map((result, index) => (
                    <p key={index} className="mt-1 text-sm text-gray-600">
                      {result}
                    </p>
                  ))
                ) : (
                  <p className="mt-1 text-sm text-gray-400 italic">
                    To be filled after execution
                  </p>
                )}
              </section>
              <Separator className="my-4" />
              {/* <AttachedFiles /> */}
            </div>
          </ScrollArea>
        </main>

        {/* Right-side History Sidebar */}
        <aside className="w-[300px] border-l border-b border-gray-200 bg-white shadow-sm flex flex-col overflow-hidden">
          {/* Fixed Header */}
          <div className="p-4 border-b border-gray-100 flex-shrink-0">
            <h2 className="text-sm font-medium text-gray-700">History</h2>
            <p className="mt-1 text-xs text-gray-500">
              View the history of test runs this test case has been part of.
            </p>
          </div>

          {/* Scrollable Cards Area */}
          <div className="flex-1 overflow-hidden min-h-0">
            <ScrollArea className="h-[68vh] overflow-x-auto overflow-y-auto">
              <div className="p-4 space-y-3">
                {isHistoryLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <p className="text-xs text-gray-500">Loading history...</p>
                  </div>
                ) : testCaseHistory.length === 0 ? (
                  <div className="flex items-center justify-center py-8">
                    <p className="text-xs text-gray-500">
                      No history available
                    </p>
                  </div>
                ) : (
                  testCaseHistory.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between p-3 h-14 border border-gray-200 rounded-lg bg-white"
                    >
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        <div className="h-6 w-6 rounded-full bg-violet-500 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                          R
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-family-body text-xs font-medium leading-[1.25rem] tracking-[0%] text-[#414651] truncate">
                            {item.testRunTitle}
                          </p>
                          <p className="font-family-body font-normal text-xs leading-[1.25rem] tracking-[0%] text-[#A4A7AE]">
                            {formatHistoryDate(item.testRunUpdatedAt)}
                          </p>
                        </div>
                      </div>
                      <Badge
                        variant="outline"
                        className={`${getHistoryStatusBadgeColor(item.status)} flex-shrink-0`}
                      >
                        {capitalize(item.status)}
                      </Badge>
                    </div>
                  ))
                )}
              </div>
            </ScrollArea>
          </div>
        </aside>
      </div>
      {openDeleteTestSuiteModal && (
        <DeleteDialog
          openDeleteModal={openDeleteTestSuiteModal}
          onOpenChange={setOpenDeleteTestSuiteModal}
          onDelete={handleRemoveFromSuite}
          title={`Delete Test Case ${testCase.testCaseId}`}
          description={`Are you sure you want to delete this Test case? This action cannot be undone`}
          isLoading={isLoadingDeletingTest}
        />
      )}
    </div>
  );
}
