import { CustomDialog } from '@/components/custom/CustomDialog';
import { CustomModal } from '@/components/custom/CustomModal';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import Spinner from '@/components/ui/spinner';
import { TagInput } from '@/components/ui/tagInput';
import { Textarea } from '@/components/ui/textarea';
import {
  BUG_TRACKING_TOOLS,
  BROWSER_OPTIONS,
  BUILD_VERSION_OPTIONS,
  OPERATING_SYSTEM_OPTIONS,
  PREDEFINED_TAGS,
  TESTRUNSTATE,
} from '@/constant/commonConstent';
import { closeApiRequest } from '@/utils/api-resolver/api';
import { getUserId } from '@/utils/userUtils';
import { NotepadText, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import SelectTestCases from './selectTestCases';
import { TestPlanSearchInput } from './TestPlanSearchInput';
import { MemberTagInput } from './MemberTagInput';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface TestSuiteSelection {
  testSuiteId: string;
  selectedTestCaseIds: string[];
}
type HandleSelectTestSuitesProps = TestSuiteSelection[];

export type FormValues = {
  testRunId?: string;
  title: string;
  description?: string;
  testCases?: string;
  tags?: string[];
  state: string[];
  buildVersion?: string;
  operatingSystem: string[];
  browser: string[];
  assignTo: string[];
  assignToTestPlanId?: string;
  bugTrackingTool: string[];
  testSuites: HandleSelectTestSuitesProps;
  // Backward compatibility fields
  configurations?: string[];
  typeOfRun?: string[];
};
interface TestRunData {
  testRunId: string;
  title: string;
  description?: string;
  tag?: string[];
  testSuites: TestSuiteSelection[];
  configurations: string[];
  bugTrackingTool: string;
  state: string;
  assignedTo: string;
  createdBy: string;
  status: string;
  createdAt?: string;
  updatedAt?: string;
}

interface ApiResponse {
  success: boolean;
  data?: TestRunData;
  message?: string;
  error?: string;
}

interface CreateTestRunFormProps {
  closeModal: (open: boolean) => void;
  isEdit?: boolean;
  initialData?: FormValues;
  isOpen: boolean;
  onSuccess: (success: boolean) => void; // Callback function to handle successful create/update
}

export default function CreateTestRunForm({
  closeModal,
  initialData,
  isEdit = false,
  isOpen,
  onSuccess,
}: CreateTestRunFormProps) {
  const [openSelectTestCasesModal, setOpenSelectTestCasesModal] =
    useState<boolean>(false);
  const [selectedTestCasesCount, setSelectedTestCasesCount] =
    useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>();
  const [selectedTestPlan, setSelectedTestPlan] = useState<{
    _id: string;
    testPlanId: string;
    title: string;
  } | null>(null);
  // const [selectedTestSuites, setSelectedTestSuites] = useState<Set<string>>(new Set());
  const userId = getUserId();
  const {
    register,
    handleSubmit,
    setValue,
    reset,
    control,
    setError,
    clearErrors,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: initialData || {
      title: '',
      description: '',
      tags: [],
      state: [],
      buildVersion: undefined,
      operatingSystem: [],
      browser: [],
      assignTo: [],
      assignToTestPlanId: undefined,
      bugTrackingTool: [],
      testSuites: [],
      typeOfRun: [],
    },
  });

  // Function to fetch test plan details
  const fetchTestPlanDetails = async (testPlanId: string) => {
    try {
      const response = await closeApiRequest<{
        success: boolean;
        data?: Array<{
          _id: string;
          testPlanId: string;
          title: string;
        }>;
      }>({
        method: 'get',
        url: `/api/v1/testPlan/getFilteredTestPlans?testPlanId=${testPlanId}`,
        headers: { 'Content-Type': 'application/json' },
      });

      if (response.success && response.data && response.data.length > 0) {
        setSelectedTestPlan(response.data[0]);
      }
    } catch (error) {
      console.error('Error fetching test plan details:', error);
    }
  };

  useEffect(() => {
    if (isEdit && initialData && isOpen) {
      // Parse configurations to extract buildVersion, operatingSystem, browser
      const configs = initialData?.configurations || [];
      const osOptions = OPERATING_SYSTEM_OPTIONS;
      const browserOptions = BROWSER_OPTIONS;
      const buildVersionOptions = BUILD_VERSION_OPTIONS;

      const operatingSystem = configs.filter((c) => osOptions.includes(c));
      const browser = configs.filter((c) => browserOptions.includes(c));
      const buildVersion =
        configs.find((c) => buildVersionOptions.includes(c)) || undefined;

      reset({
        title: initialData?.title,
        description: initialData?.description,
        tags: initialData?.tags,
        state: initialData?.state,
        buildVersion: buildVersion,
        operatingSystem: operatingSystem,
        browser: browser,
        assignTo: initialData?.assignTo,
        assignToTestPlanId: initialData?.assignToTestPlanId,
        bugTrackingTool: initialData?.bugTrackingTool,
        testSuites: initialData?.testSuites,
        typeOfRun: initialData?.typeOfRun || [],
      });
      console.log(
        'initialData testing in production for bug fox',
        initialData.testSuites
      );
      const count =
        initialData?.testSuites?.reduce(
          (acc, suite) => acc + suite.selectedTestCaseIds.length,
          0
        ) ?? 0;
      setSelectedTestCasesCount(count);

      // Fetch test plan details if assignToTestPlanId exists
      if (initialData?.assignToTestPlanId) {
        fetchTestPlanDetails(initialData.assignToTestPlanId);
      }
    }
  }, [initialData, isEdit, reset, isOpen]);

  // Reset form and selectedTestPlan when modal is closed
  useEffect(() => {
    if (!isOpen) {
      // Create a function to handle the reset
      const resetForm = () => {
        reset({
          title: '',
          description: '',
          tags: [],
          state: [],
          buildVersion: undefined,
          operatingSystem: [],
          browser: [],
          assignTo: [],
          assignToTestPlanId: undefined,
          bugTrackingTool: [],
          testSuites: [],
          typeOfRun: [],
        });
        setSelectedTestPlan(null);
        setSelectedTestCasesCount(0);
        // setSelectedTestSuites(new Set());
      };

      resetForm();
    }
    // We only want this effect to run when isOpen changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOpen]);

  const onSubmit = async (data: FormValues) => {
    console.log('Form submitted with data:', data);
    console.log('Form errors:', errors);
    setIsLoading(true);

    // Validate that test cases are selected
    if (
      !data.testSuites ||
      data.testSuites.length === 0 ||
      selectedTestCasesCount === 0
    ) {
      setError('testSuites', {
        type: 'required',
        message: 'At least one test case must be selected',
      });
      setIsLoading(false);
      return;
    }

    // Validate Type of Run
    if (!data.typeOfRun || data.typeOfRun.length === 0) {
      setError('typeOfRun', {
        type: 'required',
        message: 'Type of run is required',
      });
      setIsLoading(false);
      return;
    }

    // Combine buildVersion, operatingSystem, and browser into configurations array
    const configurations = [
      ...(data.buildVersion ? [data.buildVersion] : []),
      ...(data.operatingSystem || []),
      ...(data.browser || []),
    ];

    const payload = {
      title: data.title,
      description: data.description,
      tag: data.tags,
      testSuites: data.testSuites,
      configurations: configurations,
      bugTrackingTool: data.bugTrackingTool[0] || '',
      state:
        data.state && data.state.length > 0
          ? data.state[0]
          : isEdit && initialData?.state
            ? initialData.state
            : 'new',
      assignedTo: data.assignTo?.[0] || userId, // Use selected member ID or fallback to current user
      assignToTestPlanId: data.assignToTestPlanId, // Add the test plan ID
      createdBy: userId,
      status: 'new',
      typeOfRun: data.typeOfRun || [],
    };

    const url =
      isEdit && initialData
        ? `/api/v1/testRun/updateTestRun/${initialData?.testRunId}`
        : '/api/v1/testRun/createTestRun';

    try {
      const response = await closeApiRequest<ApiResponse>({
        method: isEdit && initialData ? 'patch' : 'post',
        url,
        headers: { 'Content-Type': 'application/json' },
        data: payload,
      });
      console.log('response line 178', response);

      if (response.success) {
        toast.success(
          isEdit
            ? 'Test run updated successfully!'
            : 'Test run created successfully!'
        );

        if (response.success || response.data) {
          onSuccess(response?.success);
        }

        setSelectedTestCasesCount(0);
        setSelectedTestPlan(null);
        closeModal(false);
        reset();
      } else {
        toast.error('Failed to create test run');
      }
    } catch (error: unknown) {
      console.error('Error creating test run:', error);

      // Try to extract error information from different possible structures
      let errorMessage = 'Failed to create test run. Please try again.';
      let errorDetails: Array<
        { field?: string; message?: string } | string
      > | null = null;

      // Check if error has responseData attached (from handleApiError)
      if (error && typeof error === 'object' && 'responseData' in error) {
        const responseData = (
          error as {
            responseData?: {
              message?: string;
              error?: string;
              errors?: unknown;
              details?: unknown;
            };
          }
        ).responseData;
        if (responseData) {
          errorMessage =
            responseData.message || responseData.error || errorMessage;
          errorDetails = (responseData.errors || responseData.details) as Array<
            { field?: string; message?: string } | string
          > | null;
          console.error('Error from responseData:', responseData);
        }
      }
      // Check if it's an AxiosError with response
      else if (error && typeof error === 'object' && 'response' in error) {
        const axiosError = error as {
          response?: {
            data?: {
              message?: string;
              error?: string;
              errors?: unknown;
              details?: unknown;
            };
          };
        };
        const responseData = axiosError.response?.data;
        if (responseData) {
          errorMessage =
            responseData.message || responseData.error || errorMessage;
          errorDetails = (responseData.errors || responseData.details) as Array<
            { field?: string; message?: string } | string
          > | null;
          console.error('Error from response.data:', responseData);
        }
      }
      // Check if error message contains useful info
      else if (error && typeof error === 'object' && 'message' in error) {
        errorMessage = (error as { message: string }).message;
        console.error('Error message:', errorMessage);
      }
      // Check if error is a string
      else if (typeof error === 'string') {
        errorMessage = error;
      }

      // Display error to user
      if (
        errorDetails &&
        Array.isArray(errorDetails) &&
        errorDetails.length > 0
      ) {
        const detailedMessage = errorDetails
          .map((e: { field?: string; message?: string } | string) =>
            typeof e === 'string'
              ? e
              : `${e.field || 'Field'}: ${e.message || e}`
          )
          .join(', ');
        toast.error(`Validation error: ${detailedMessage}`);
      } else if (errorMessage && !errorMessage.includes('Validation error')) {
        toast.error(errorMessage);
      } else {
        toast.error('Validation error. Please check the console for details.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handalSelectTestSuites = (
    selectedTestSuites: HandleSelectTestSuitesProps
  ) => {
    const count = selectedTestSuites.reduce(
      (acc, suite) => acc + suite.selectedTestCaseIds.length,
      0
    );
    setSelectedTestCasesCount(count);
    setValue('testSuites', selectedTestSuites);
    if (count > 0) {
      clearErrors('testSuites');
    }
    setOpenSelectTestCasesModal(false);
  };

  return (
    <div>
      <CustomModal
        isOpen={isOpen}
        onClose={() => closeModal(false)}
        title={isEdit ? 'Edit Test Run' : 'Create Test Run'}
        height="h-[700px]"
      >
        <form
          onSubmit={handleSubmit(
            (data) => {
              console.log('Form validation passed, submitting:', data);
              onSubmit(data);
            },
            (errors) => {
              console.log('Form validation errors:', errors);
              // Show first error to user
              const firstError = Object.keys(errors)[0];
              if (firstError && errors[firstError]) {
                toast.error(
                  errors[firstError]?.message ||
                    'Please fill in all required fields'
                );
              }
            }
          )}
          className="space-y-6"
        >
          <div className="space-y-2">
            <Label htmlFor="title">
              Title<span className="text-red-500"> *</span>
            </Label>
            <Input
              id="title"
              placeholder="Enter test run title"
              {...register('title', { required: 'Title is required' })}
            />
            {errors.title && (
              <p className="text-sm text-red-500">{errors.title.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Test Cases/Suites</Label>
            <div className="relative">
              <div className="flex items-center border rounded-md px-3 py-2">
                <NotepadText className="h-4 w-4 text-gray-400 mr-2" />
                <span className="text-sm">
                  {selectedTestCasesCount} test cases selected
                </span>
                <Button
                  size="icon"
                  variant="ghost"
                  type="button"
                  className="absolute top-1/2 right-1 -translate-y-1/2"
                  onClick={() => setOpenSelectTestCasesModal(true)}
                >
                  <Plus className="h-4 w-4 text-purple-600" />
                </Button>
              </div>
            </div>
            {errors.testSuites && (
              <p className="text-sm text-red-500 mt-1">
                {errors.testSuites.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Test Plan</Label>
            <Controller
              name="assignToTestPlanId"
              control={control}
              render={({ field }) => (
                <TestPlanSearchInput
                  key={selectedTestPlan?._id || 'new'}
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="Search test plan by ID..."
                  className="mt-1"
                  initialTestPlan={selectedTestPlan}
                />
              )}
            />
            {errors.assignToTestPlanId && (
              <p className="text-sm text-red-500">
                {errors.assignToTestPlanId.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Build version</Label>
            <Controller
              name="buildVersion"
              control={control}
              render={({ field }) => (
                <Select
                  value={field.value || ''}
                  onValueChange={field.onChange}
                >
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select build version (Release 0.1)" />
                  </SelectTrigger>
                  <SelectContent>
                    {BUILD_VERSION_OPTIONS.map((version) => (
                      <SelectItem key={version} value={version}>
                        {version}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            />
          </div>

          <div className="space-y-2">
            <Label>Operating System</Label>
            <Controller
              name="operatingSystem"
              control={control}
              render={({ field }) => (
                <TagInput
                  className="mt-1 border focus-within:ring-1 focus-within:ring-[#C2A8F7]"
                  value={Array.isArray(field.value) ? field.value : []}
                  onChange={field.onChange}
                  placeholder="Select operating system"
                  predefinedTags={OPERATING_SYSTEM_OPTIONS}
                  allowMultiple={false}
                />
              )}
            />
            {errors.operatingSystem && (
              <p className="text-sm text-red-500">
                {errors.operatingSystem.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Browser</Label>
            <Controller
              name="browser"
              control={control}
              render={({ field }) => (
                <TagInput
                  className="mt-1 border focus-within:ring-1 focus-within:ring-[#C2A8F7]"
                  value={Array.isArray(field.value) ? field.value : []}
                  onChange={field.onChange}
                  placeholder="Select browser"
                  predefinedTags={BROWSER_OPTIONS}
                  allowMultiple={false}
                />
              )}
            />
            {errors.browser && (
              <p className="text-sm text-red-500">{errors.browser.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea
              placeholder="Enter a description..."
              className="resize-none"
              maxLength={100}
              {...register('description')}
            />
            <div className="text-muted-foreground text-right text-sm">
              Character limit 100
            </div>
          </div>

          <div className="space-y-2">
            <Label>Type of Run</Label>
            <Controller
              name="typeOfRun"
              control={control}
              rules={{
                required: 'Type of run is required',
                validate: (value) =>
                  (value && value.length > 0) || 'Type of run is required',
              }}
              render={({ field }) => (
                <div className="flex flex-wrap gap-4">
                  {['manual', 'automation'].map((type) => (
                    <div key={type} className="flex items-center space-x-2">
                      <input
                        type="radio"
                        id={`type-${type}`}
                        name="typeOfRun"
                        value={type}
                        checked={field.value?.[0] === type || false}
                        onChange={(e) => {
                          field.onChange([e.target.value]);
                        }}
                        className="h-4 w-4 border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <label
                        htmlFor={`type-${type}`}
                        className="text-sm font-medium text-gray-700 capitalize cursor-pointer"
                      >
                        {type}
                      </label>
                    </div>
                  ))}
                </div>
              )}
            />
            {errors.typeOfRun && (
              <p className="text-sm text-red-500">{errors.typeOfRun.message}</p>
            )}
          </div>

          <div className="space-y-2">
            <Label>Assign Run</Label>
            <Controller
              name="assignTo"
              control={control}
              render={({ field }) => (
                <MemberTagInput
                  className="mt-1 border focus-within:ring-1 focus-within:ring-[#C2A8F7]"
                  value={Array.isArray(field.value) ? field.value : []}
                  onChange={field.onChange}
                  placeholder="Select team member"
                  allowMultiple={false}
                  loading={isLoading}
                />
              )}
            />
            {errors.assignTo && (
              <p className="text-sm text-red-500">{errors.assignTo.message}</p>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>State</Label>
              <Controller
                name="state"
                control={control}
                rules={{
                  required: 'State is required',
                  validate: (value) =>
                    (value && value.length > 0) || 'State is required',
                }}
                render={({ field }) => (
                  <TagInput
                    className="mt-1 border focus-within:ring-1 focus-within:ring-[#C2A8F7]"
                    value={Array.isArray(field.value) ? field.value : []}
                    onChange={field.onChange}
                    placeholder="Select state"
                    predefinedTags={TESTRUNSTATE}
                    allowMultiple={false}
                  />
                )}
              />
              {errors.state && (
                <p className="text-sm text-red-500">{errors.state.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Tags</Label>
              <Controller
                name="tags"
                control={control}
                // rules={{
                //   required: 'At least one tag is required',
                //   validate: (value) =>
                //     (value && value.length > 0) ||
                //     'At least one tag is required',
                // }}
                render={({ field }) => (
                  <TagInput
                    className="mt-1 border focus-within:ring-1 focus-within:ring-[#C2A8F7]"
                    value={Array.isArray(field.value) ? field.value : []}
                    onChange={field.onChange}
                    placeholder="Select tags"
                    predefinedTags={PREDEFINED_TAGS}
                  />
                )}
              />
              {errors.tags && (
                <p className="text-sm text-red-500">{errors.tags.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label>Setup Bug Tracking Tool</Label>
              <Controller
                name="bugTrackingTool"
                control={control}
                // rules={{
                //   required: 'Bug tracking tool is required',
                //   validate: (value) =>
                //     (value && value.length > 0) ||
                //     'Bug tracking tool is required',
                // }}
                render={({ field }) => (
                  <TagInput
                    className="mt-1 border focus-within:ring-1 focus-within:ring-[#C2A8F7]"
                    value={Array.isArray(field.value) ? field.value : []}
                    onChange={field.onChange}
                    placeholder="Select tool"
                    predefinedTags={BUG_TRACKING_TOOLS}
                    allowMultiple={false}
                  />
                )}
              />
              {errors.bugTrackingTool && (
                <p className="text-sm text-red-500">
                  {errors.bugTrackingTool.message}
                </p>
              )}
            </div>
          </div>
          <div className="flex w-full gap-4">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => closeModal(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant={'secondary'}
              className="flex-1"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <Spinner /> {isEdit ? 'Update' : 'Create'}
                </>
              ) : isEdit ? (
                'Update'
              ) : (
                'Create'
              )}
            </Button>
          </div>
        </form>
      </CustomModal>
      <CustomDialog
        open={openSelectTestCasesModal}
        setOpen={setOpenSelectTestCasesModal}
        isTriggerButton={true}
        className="h-[90vh] !max-h-none w-[95vw] !max-w-none p-0 pt-2 overflow-auto"
      >
        <SelectTestCases
          assignToRun={handalSelectTestSuites}
          initialSelections={initialData?.testSuites}
        />
      </CustomDialog>
    </div>
  );
}
