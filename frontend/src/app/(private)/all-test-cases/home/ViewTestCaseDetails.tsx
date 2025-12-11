import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { closeApiRequest } from '@/utils/api-resolver/api';
import { format } from 'date-fns';
import { ChevronLeft } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import type {
  RawTestCaseData,
  RawTestCaseResponse,
  Step,
  StepDefectsResponse,
  TestCaseDetails,
  User,
} from '../allTestCaseTypes';

type UserResponse = {
  success: boolean;
  data?: User;
  _id?: string;
  name?: string;
  email?: string;
};
import DefectDetails from './defectDetails';
import { TestStepsCard } from './testStepsUI';

type TestCaseDetailsProps = {
  testCaseId: string;
};

// Function to transform API response to UI format
const transformApiDataToUIFormat = (
  apiData: RawTestCaseData
): TestCaseDetails => {
  return {
    _id: apiData.id,
    testCaseId: apiData.testCaseId,
    globalTestCaseId: apiData.id, // Using id as globalTestCaseId
    testRunModelId: '', // Not provided in API
    title: apiData.title,
    description: apiData.description,
    status: apiData.status,
    priority: apiData.priority,
    testAutomationStatus:
      apiData.automationStatus === 'IN_PROGRESS' ||
      apiData.automationStatus === 'COMPLETED',
    tags: apiData.tags,
    owner: {
      _id: apiData.createdBy || '',
      name: '', // Will be populated by fetchUserDetails if needed
    },
    testSuiteId: '', // Not provided in API
    preConditions: apiData.preCondition,
    steps: apiData.steps.map((step) => ({
      _id: step._id,
      stepDescription: step.stepDescription,
      expectedResult: step.expectedResult,
      actualResult: step.actualResult,
      stepStatus: step.stepStatus,
      defect: {
        title: '',
        actualResult: '',
        milestone: '',
        severity: 'medium',
        timeSpent: '',
        assignee: '',
        status: '',
      },
    })),
    expectedResult: Array.isArray(apiData.expectedResult)
      ? apiData.expectedResult.join(', ')
      : apiData.expectedResult,
    actualResultSummary: Array.isArray(apiData.actualResult)
      ? apiData.actualResult.join(', ')
      : apiData.actualResult,
    attachedFiles: [],
    __v: 0,
    createdAt: apiData.createdAt,
    updatedAt: apiData.updatedAt,
  };
};

function TestCaseDetails({ testCaseId }: TestCaseDetailsProps) {
  const [viewDetailsData, setViewDetailsData] =
    useState<TestCaseDetails | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [selectedDefect, setSelectedDefect] = useState<{
    step: Step;
    index: number;
  } | null>(null);
  const [currentTestRunModelId, setCurrentTestRunModelId] = useState<
    string | null
  >(null);
  const [stepDefects, setStepDefects] = useState<StepDefectsResponse | null>(
    null
  );
  const [isDefectsLoading, setIsDefectsLoading] = useState<boolean>(false);
  const [isTransitioning, setIsTransitioning] = useState<boolean>(false);

  // Fetch user details by ID
  const fetchUserDetails = useCallback(async (userId: string) => {
    if (!userId) {
      console.warn('No user ID provided to fetchUserDetails');
      return {
        _id: 'unknown',
        name: 'Unknown User',
      };
    }

    try {
      const userResponse = await closeApiRequest<UserResponse>({
        method: 'get',
        url: `/api/v1/user/getUserById/${userId}`,
        headers: { 'Content-Type': 'application/json' },
      }).catch((error) => {
        console.error('API Error in fetchUserDetails:', error);
        return null;
      });

      if (!userResponse) {
        return {
          _id: userId,
          name: 'Unknown User',
        };
      }

      // Handle different possible response structures
      if ('data' in userResponse && userResponse.data) {
        return {
          _id: userResponse.data._id || userId,
          name:
            userResponse.data.name || userResponse.data.email || 'Unknown User',
        };
      }
      // Case 2: Response is the user object directly
      else if ('_id' in userResponse && userResponse._id) {
        // Define a type for the user data with optional fields
        type UserData = {
          name?: string;
          email?: string;
        };

        const userData = userResponse as UserData & { _id: string };
        return {
          _id: userData._id,
          name: userData.name || userData.email || 'Unknown User',
        };
      }

      console.warn('Unexpected user response format:', userResponse);
      return {
        _id: userId,
        name: 'Unknown User',
      };
    } catch (error) {
      console.error('Error in fetchUserDetails:', error);
      return {
        _id: userId,
        name: 'Unknown User',
      };
    }
  }, []);

  // Fetch test case details from API
  const fetchTestCaseDetails = useCallback(
    async (id: string) => {
      if (!id) {
        console.error('No test case ID provided');
        toast.error('Test case ID is missing');
        return;
      }

      setIsLoading(true);

      try {
        // First, fetch the test case details
        const response = await closeApiRequest<RawTestCaseResponse>({
          method: 'get',
          url: `/api/v1/testCases/getRawTestCase/${id}`,
          headers: { 'Content-Type': 'application/json' },
        }).catch((error) => {
          console.error('API Error in fetchTestCaseDetails:', error);
          throw error; // Re-throw to be caught by the outer catch
        });

        if (!response) {
          throw new Error('No response received from server');
        }

        if (!response.success || !response.data) {
          console.error('Failed to fetch test case details:', response);
          const errorMessage =
            response.message || 'Failed to fetch test case details';
          throw new Error(errorMessage);
        }

        console.log('Test case data:', response.data);

        try {
          // Transform the data first
          const transformedData = transformApiDataToUIFormat(response.data);

          // Define types for the createdBy field
          type CreatedByType =
            | string
            | { _id?: string; id?: string }
            | null
            | undefined;

          // Handle createdBy field which might be an object or string ID
          const createdBy: CreatedByType = response.data.createdBy;

          if (createdBy) {
            let userId: string;

            // Check if createdBy is an object with _id or id property
            if (typeof createdBy === 'object' && createdBy !== null) {
              const userObj = createdBy as { _id?: string; id?: string };
              userId = userObj._id || userObj.id || '';
              console.log('Extracted user ID from object:', userId);
            } else if (typeof createdBy === 'string') {
              userId = createdBy;
            } else {
              console.warn('Unexpected createdBy format:', createdBy);
              userId = '';
            }

            if (userId) {
              console.log('Fetching user details for ID:', userId);
              try {
                const userDetails = await fetchUserDetails(userId);
                console.log('Fetched user details:', userDetails);

                if (userDetails) {
                  transformedData.owner = userDetails;
                }
              } catch (userError) {
                console.error(
                  'Error fetching user details (non-critical):',
                  userError
                );
                // Continue with default user details
                transformedData.owner = {
                  _id: userId,
                  name: 'Unknown User',
                };
              }
            } else {
              console.warn('No valid user ID found in createdBy:', createdBy);
              transformedData.owner = {
                _id: 'unknown',
                name: 'System',
              };
            }
          }

          setViewDetailsData(transformedData);
        } catch (transformError) {
          console.error('Error transforming test case data:', transformError);
          throw new Error('Failed to process test case data');
        }
      } catch (error) {
        console.error('Error in fetchTestCaseDetails:', error);
        const errorMessage =
          error instanceof Error ? error.message : 'An unknown error occurred';
        toast.error(`Failed to load test case: ${errorMessage}`, {
          duration: 5000,
        });
      } finally {
        setIsLoading(false);
      }
    },
    [fetchUserDetails]
  );

  useEffect(() => {
    if (testCaseId) {
      fetchTestCaseDetails(testCaseId);
      // Clear defects and test run selection when loading main test case
      setStepDefects(null);
      setCurrentTestRunModelId(null);
      setIsTransitioning(false);
      setIsDefectsLoading(false);
    }
  }, [testCaseId, fetchTestCaseDetails]);

  // Clear selected defect
  const clearSelectedDefect = () => {
    setSelectedDefect(null);
  };

  // Handle defect selection
  const handleDefectSelect = (step: Step, index: number) => {
    setSelectedDefect({ step, index });
  };

  // Show loading state
  if (isLoading) {
    return (
      <div className="b-[#F5F5F5] flex flex-col h-full relative">
        <div className="flex items-center justify-center h-full">
          <div className="flex flex-col items-center gap-3">
            <div className="animate-spin h-8 w-8 border-2 border-purple-500 rounded-full border-t-transparent"></div>
            <p className="text-sm text-gray-600">
              Loading test case details...
            </p>
          </div>
        </div>
      </div>
    );
  }

  // Show error state if no data
  if (!viewDetailsData) {
    return (
      <div className="b-[#F5F5F5] flex flex-col h-full relative">
        <div className="flex items-center justify-center h-full">
          <div className="text-center">
            <p className="text-sm text-gray-600">
              Failed to load test case details
            </p>
            <Button
              onClick={() => fetchTestCaseDetails(testCaseId)}
              className="mt-4"
              variant="outline"
            >
              Retry
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#F5F5F5] flex flex-col h-full relative max-w-full overflow-hidden">
      {/* Top Bar */}
      <div className="flex items-center justify-between border-b bg-white p-4 shadow-sm">
        <div className="flex items-center gap-3">
          <h1 className="font-body leading-lg text-lg font-semibold tracking-normal">
            TC - {viewDetailsData.testCaseId}: {viewDetailsData.title}
          </h1>
        </div>
      </div>

      {/* Main Layout */}
      <div className="flex flex-1 p-0 bg-[#F5F5F5] overflow-hidden">
        {/* Left sidebar */}
        <aside className="h-full w-[335px] flex-shrink-0 border-r border-gray-200 bg-white p-5 shadow-sm overflow-y-auto overflow-x-hidden">
          <h2 className="text-base font-semibold text-gray-900 mb-1">
            Test Case Details
          </h2>
          <div className="text-sm font-medium text-gray-600 mb-6">
            TC - {viewDetailsData.testCaseId}
          </div>

          {/* Properties */}
          <div className="space-y-4">
            <div className="flex justify-between items-start">
              <span className="text-sm font-medium text-gray-600">Status:</span>
              {viewDetailsData.status ? (
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-block h-2 w-2 rounded-full ${
                      viewDetailsData.status === 'passed'
                        ? 'bg-green-600'
                        : viewDetailsData.status === 'failed'
                          ? 'bg-red-600'
                          : viewDetailsData.status === 'blocked'
                            ? 'bg-yellow-500'
                            : 'bg-gray-400'
                    }`}
                  />
                  <span className="text-sm font-medium text-gray-900 capitalize">
                    {viewDetailsData.status}
                  </span>
                </div>
              ) : null}
            </div>

            {viewDetailsData.owner?.name && (
              <div className="flex justify-between items-start">
                <span className="text-sm font-medium text-gray-600">
                  Owner:
                </span>
                <span className="text-sm font-medium text-gray-900">
                  {viewDetailsData.owner.name}
                </span>
              </div>
            )}

            {viewDetailsData.priority && (
              <div className="flex justify-between items-start">
                <span className="text-sm font-medium text-gray-600">
                  Priority:
                </span>
                <span className="text-sm font-medium text-gray-900">
                  {viewDetailsData.priority}
                </span>
              </div>
            )}

            {viewDetailsData.createdAt && (
              <div className="flex justify-between items-start">
                <span className="text-sm font-medium text-gray-600">
                  Created Time:
                </span>
                <span className="text-sm font-medium text-gray-900">
                  {format(
                    new Date(viewDetailsData.createdAt),
                    'dd MMM yyyy, hh:mm a'
                  )}
                </span>
              </div>
            )}

            <div className="flex justify-between items-start">
              <span className="text-sm font-medium text-gray-600">
                Type of Test Case:
              </span>
              <span className="text-sm font-medium text-gray-900">
                {viewDetailsData.testAutomationStatus ? 'Automation' : 'Manual'}
              </span>
            </div>

            <div className="flex justify-between items-start">
              <span className="text-sm font-medium text-gray-600">
                Test Automation Status:
              </span>
              <span className="text-sm font-medium text-gray-900">
                {viewDetailsData.testAutomationStatus ? 'Yes' : 'No'}
              </span>
            </div>
          </div>

          {/* Tags */}
          {viewDetailsData.tags && viewDetailsData.tags.length > 0 && (
            <div className="mt-6 pt-4 border-t border-gray-200">
              <h3 className="text-sm font-medium text-gray-700 mb-2">Tags</h3>
              <div className="flex flex-wrap gap-2">
                {viewDetailsData.tags.slice(0, 6).map((tag, index) => (
                  <Badge
                    key={`${tag}-${index}`}
                    variant="outline"
                    className="text-xs font-medium px-2 py-0.5 border-gray-200 bg-gray-50 text-gray-700 hover:bg-gray-100"
                  >
                    {tag}
                  </Badge>
                ))}
                {viewDetailsData.tags.length > 6 && (
                  <Badge
                    variant="outline"
                    className="text-xs font-medium px-2 py-0.5 border-gray-200 bg-gray-50 text-gray-700"
                  >
                    +{viewDetailsData.tags.length - 6}
                  </Badge>
                )}
              </div>
            </div>
          )}

          {/* Connect Jira - Commented out for now */}
          {/* <div>
            <p className="mb-2 text-sm font-medium text-gray-600 break-words">
              Setup your requirement Management tool:
            </p>
            <Button disabled variant="outline" className="gap-2 w-full">
              <Image
                src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/jira/jira-original.svg"
                alt="Jira"
                className="h-4 w-4 flex-shrink-0"
                width={20}
                height={20}
              />
              <span className="truncate">Connect Jira</span>
            </Button>
          </div> */}
        </aside>

        {/* Main content */}
        <div className="flex-1 overflow-auto">
          <main className="p-6 relative">
            {/* Transition overlay */}
            {isTransitioning && (
              <div className="absolute inset-0 bg-white/80 backdrop-blur-sm z-10 flex items-center justify-center">
                <div className="flex flex-col items-center gap-3">
                  <div className="animate-spin h-6 w-6 border-2 border-purple-500 rounded-full border-t-transparent"></div>
                  <p className="text-sm text-gray-600">
                    Loading test run data...
                  </p>
                </div>
              </div>
            )}

            <div
              className={`h-full overflow-y-auto transition-opacity duration-200 ${isTransitioning ? 'opacity-50' : 'opacity-100'}`}
            >
              <div className="flex flex-col space-y-4">
                {/* Description */}
                <section className="space-y-2 px-4">
                  <h3 className="text-sm font-semibold text-gray-700">
                    Description:
                  </h3>
                  <p className="font-sans text-sm leading-5 font-medium tracking-normal text-gray-600">
                    {viewDetailsData.description || 'No description specified'}
                  </p>
                </section>

                <Separator className="my-4" />

                {/* Pre-Conditions */}
                <section className="space-y-2 px-4">
                  <h3 className="text-sm font-semibold text-gray-700">
                    Pre Conditions:
                  </h3>
                  <p className="font-sans text-sm leading-5 font-medium tracking-normal text-gray-600">
                    {viewDetailsData.preConditions ||
                      'No pre-conditions specified'}
                  </p>
                </section>

                <Tabs defaultValue="steps" className="w-full">
                  <TabsList className="grid w-full grid-cols-2">
                    <TabsTrigger value="steps">Steps</TabsTrigger>
                    <TabsTrigger value="defects">Defects</TabsTrigger>
                  </TabsList>

                  <TabsContent value="steps" className="mt-4">
                    <TestStepsCard
                      viewDetailsData={viewDetailsData}
                      isReadOnly={false}
                    />
                  </TabsContent>

                  <TabsContent value="defects" className="mt-4 h-full">
                    {selectedDefect ? (
                      <div className="flex-1 overflow-y-auto">
                        <div
                          className="flex items-center gap-1 text-xs text-muted-foreground cursor-pointer mb-4 hover:text-purple-600 transition-colors flex-shrink-0"
                          onClick={clearSelectedDefect}
                        >
                          <ChevronLeft className="w-3 h-3" /> Back to Defects
                        </div>
                        <DefectDetails defect={selectedDefect} />
                      </div>
                    ) : (
                      <div className="space-y-4 h-full">
                        <div className="flex-shrink-0 mb-4">
                          <h2 className="text-sm font-semibold text-gray-900 mb-1">
                            Defects
                            {stepDefects && (
                              <span className="ml-2 text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full">
                                {stepDefects.stepDefectCount}
                              </span>
                            )}
                          </h2>
                          <p className="text-xs text-gray-500">
                            {currentTestRunModelId
                              ? 'Defects for the selected test run. Only explicitly created defects are shown here.'
                              : 'Select a test run from history to view defects. Note: Step status buttons (Passed/Failed/Blocked/etc.) do not create defects - defects must be explicitly created.'}
                          </p>
                        </div>

                        <div className="h-[calc(100%-100px)] overflow-y-auto">
                          {isDefectsLoading ? (
                            <div className="flex items-center justify-center h-full">
                              <div className="flex flex-col items-center gap-3">
                                <div className="animate-spin h-6 w-6 border-2 border-purple-500 rounded-full border-t-transparent"></div>
                                <p className="text-sm text-gray-600">
                                  Loading defects...
                                </p>
                              </div>
                            </div>
                          ) : stepDefects?.stepDefects &&
                            stepDefects.stepDefects.length > 0 ? (
                            <div className="space-y-3 pr-2">
                              {stepDefects?.stepDefects?.map(
                                (defect, index) => (
                                  <div
                                    key={`${defect._id}-${index}`}
                                    className="flex items-center justify-between rounded-md p-3 border border-gray-200 hover:shadow-sm transition cursor-pointer bg-white"
                                    onClick={() => {
                                      // Handle defect click - only show details for actual defects from database
                                      const step =
                                        viewDetailsData.steps[
                                          defect.stepNumber - 1
                                        ];
                                      if (step) {
                                        // Create a step object with the actual defect data from the database
                                        const stepWithDefect: Step = {
                                          ...step,
                                          defect: {
                                            title: defect.title,
                                            actualResult: defect.actualResult,
                                            milestone: defect.milestone,
                                            severity: defect.severity,
                                            timeSpent: defect.timeSpent,
                                            assignee: defect.assignee,
                                            status: defect.status,
                                          },
                                        };
                                        handleDefectSelect(
                                          stepWithDefect,
                                          defect.stepNumber - 1
                                        );
                                      }
                                    }}
                                  >
                                    <div className="flex items-center gap-3">
                                      <div
                                        className={`w-3 h-3 rounded-full flex-shrink-0 ${
                                          defect?.status === 'failed'
                                            ? 'bg-red-500'
                                            : defect?.status === 'blocked'
                                              ? 'bg-yellow-500'
                                              : 'bg-purple-500'
                                        }`}
                                      ></div>
                                      <div>
                                        <p className="text-sm font-medium text-gray-900">
                                          {defect.title || 'Untitled Defect'}
                                        </p>
                                        <p className="text-xs text-gray-500 mt-0.5">
                                          Step {defect.stepNumber || 'N/A'}
                                        </p>
                                      </div>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <Badge
                                        variant="outline"
                                        className={`text-xs px-2 py-0.5 rounded-full ${
                                          defect?.status === 'failed'
                                            ? 'border-red-200 bg-red-50 text-red-600'
                                            : defect?.status === 'blocked'
                                              ? 'border-yellow-200 bg-yellow-50 text-yellow-600'
                                              : 'border-purple-200 bg-purple-50 text-purple-600'
                                        }`}
                                      >
                                        {defect?.status
                                          ? defect.status
                                              .charAt(0)
                                              .toUpperCase() +
                                            defect.status.slice(1)
                                          : 'Unknown'}
                                      </Badge>
                                      <span className="text-xs text-gray-400">
                                        {defect.severity || 'Medium'} severity
                                      </span>
                                    </div>
                                  </div>
                                )
                              )}
                            </div>
                          ) : (
                            <div className="flex flex-col items-center justify-center h-40 bg-gray-50 rounded-lg border border-dashed border-gray-200">
                              <p className="text-sm text-gray-500 mb-2">
                                No defects found for this test case
                              </p>
                              <p className="text-xs text-gray-400">
                                {currentTestRunModelId
                                  ? 'Add a new defect from the Steps tab'
                                  : 'Select a test run to view defects'}
                              </p>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </TabsContent>
                </Tabs>
              </div>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

export default TestCaseDetails;
