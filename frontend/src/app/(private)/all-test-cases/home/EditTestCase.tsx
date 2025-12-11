'use client';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { TagInput } from '@/components/ui/tagInput';
import { Textarea } from '@/components/ui/textarea';
import { TEST_CASE_TYPES_OPTIONS } from '@/constant/commonConstent';
// import { useProjectMembers } from '@/hooks/useProjectMembers';
import { useProjectMembers } from '@/hooks/useProjectMembers';
import { closeApiRequest } from '@/utils/api-resolver/api';
import { Trash2, Upload } from 'lucide-react';
import Image from 'next/image';
import { useCallback, useEffect, useMemo, useState, useRef } from 'react';
import { useFieldArray, useForm, Controller } from 'react-hook-form';
import { toast } from 'sonner';
import { TestCaseResponse, TestCase } from '../../test-suites/types';
import { uploadFile } from '@/utils/s3Upload';

interface EditTestCaseProps {
  testCaseId: string;
  onClose?: () => void;
}
export interface Option {
  label: string;
  value: string;
}

export default function EditTestCase({
  testCaseId,
  onClose,
}: EditTestCaseProps) {
  const [tags, setTags] = useState<string[]>([]);
  const predefinedTags = [
    'sprint',
    'auth',
    'login',
    'dashboard',
    'api',
    'frontend',
    'backend',
    'mobile',
    'web',
    'security',
  ];
  const [isLoading, setIsLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [testId, setTestId] = useState('');
  const { data: members = [], loading: membersLoading } = useProjectMembers();

  // Attachments state and upload helpers
  const [attachments, setAttachments] = useState<
    { url: string; key: string; name: string; type: string; size: number }[]
  >([]);
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleUploadButtonClick = () => {
    if (!isUploading) fileInputRef.current?.click();
  };

  const handleFilesSelected = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    try {
      const filesList = e.target.files;
      if (!filesList || filesList.length === 0) return;

      const files = Array.from(filesList);
      const maxFiles = 10;
      const maxSize = 50 * 1024 * 1024; // 50MB

      if (files.length > maxFiles) {
        toast.error(`You can select up to ${maxFiles} files.`);
        e.target.value = '';
        return;
      }

      for (const file of files) {
        if (file.size > maxSize) {
          toast.error(`File ${file.name} exceeds 50MB.`);
          e.target.value = '';
          return;
        }
      }

      setIsUploading(true);
      const loadingToast = toast.loading('Uploading files...');

      const result = await uploadFile(files);
      const results = Array.isArray(result) ? result : [result];

      const mapped = results.map((r, idx) => ({
        url: r.url,
        key: r.key,
        name: files[idx]?.name || r.key,
        type: files[idx]?.type || 'application/octet-stream',
        size: files[idx]?.size || 0,
      }));

      setAttachments((prev) => [...prev, ...mapped]);
      toast.dismiss(loadingToast);
      toast.success(`${mapped.length} file(s) uploaded.`);
    } catch (err) {
      console.error('Upload error:', err);
      toast.error('File upload failed');
    } finally {
      setIsUploading(false);
      // allow re-selecting the same files
      if (e.target) e.target.value = '';
    }
  };

  const handleRemoveAttachment = (key: string) => {
    setAttachments((prev) => prev.filter((a) => a.key !== key));
  };

  const assigneeOptions: Option[] = useMemo(() => {
    return members.map((member) => ({
      value: member._id,
      label: member.name,
    }));
  }, [members]);

  interface FormValues {
    title: string;
    description: string;
    preCondition: string;
    expectedResult: string;
    steps: { text: string; _id?: string }[];
    priority: string;
    status: string;
    automationStatus: string;
    testType: string;
    owner: string;
  }

  const { register, control, handleSubmit, reset, watch, setValue } =
    useForm<FormValues>({
      defaultValues: {
        title: '',
        description: '',
        preCondition: '',
        expectedResult: '',
        steps: [{ text: '' }],
        priority: 'medium',
        status: 'toDo',
        automationStatus: 'NOT_AUTOMATED',
        testType: 'SMOKE',
        owner: '',
      },
    });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'steps',
  });

  // const hasSetOwner = useRef(false);

  // Get the current assignedToId value
  const ownerId = watch('owner');

  // Set initial owner when members are loaded
  useEffect(() => {
    if (members.length > 0 && !ownerId) {
      const defaultOwner = members[0];
      if (defaultOwner) {
        setValue('owner', defaultOwner._id, { shouldDirty: false });
      }
    }
  }, [members, ownerId, setValue]);

  // Get the current owner's name
  const ownerName = useMemo(() => {
    if (!ownerId) return null;
    const owner = members.find((m) => m._id === ownerId);
    if (owner) return owner.name;
    const option = assigneeOptions.find((opt) => opt.value === ownerId);
    return option?.label || null;
  }, [ownerId, members, assigneeOptions]);

  // Watch form values for select components
  const status = watch('status');
  const priority = watch('priority');
  const testType = watch('testType');

  const onSubmit = async (data: FormValues) => {
    try {
      // Set loading state
      setIsSubmitting(true);

      console.log('📤 Form data being submitted:', data);
      console.log('📤 automationStatus in form data:', data.automationStatus);
      console.log('📤 Current tags:', tags);

      // Also check the watched value
      const watchedAutomationStatus = watch('automationStatus');
      console.log('📤 Watched automationStatus:', watchedAutomationStatus);

      // Filter out empty steps before processing
      const validSteps = data.steps.filter(
        (step) => step.text && step.text.trim() !== ''
      );

      const formattedSteps = validSteps.map((step, index) => {
        // Create the base step object
        const formattedStep = {
          stepNumber: index + 1,
          stepDescription: step.text.trim(),
          action: step.text.trim(),
          expectedResult: '',
          actualResult: '',
          stepStatus: 'skipped',
        };

        // Add _id if it exists (for existing steps)
        if (step._id) {
          return { ...formattedStep, _id: step._id };
        }

        return formattedStep;
      });

      const expectedResultArray = data.expectedResult
        .split('\n')
        .filter((line) => line.trim() !== '');

      // Ensure automationStatus is explicitly set from form data
      const automationStatusValue =
        data.automationStatus || watch('automationStatus') || 'NOT_AUTOMATED';
      console.log('🔍 Final automationStatus value:', automationStatusValue);
      console.log('🔍 data.automationStatus:', data.automationStatus);
      console.log('🔍 watch("automationStatus"):', watch('automationStatus'));

      const payload = {
        title: data.title,
        description: data.description,
        preCondition: data.preCondition,
        steps: formattedSteps,
        expectedResult: expectedResultArray,
        priority: data.priority,
        status: data.status, // Using the status value directly
        typeOfTestCase: data.testType, // Send testType as typeOfTestCase to match backend
        automationStatus: automationStatusValue, // Explicitly use the value we determined
        tags: tags,
        owner: data.owner,
        attachments: attachments,
      };

      console.log('📦 Payload being sent to API:', payload);
      console.log('📦 Payload automationStatus:', payload.automationStatus);

      // Show loading toast
      const loadingToast = toast.loading('Updating test case...');

      const response = await closeApiRequest<{
        success: boolean;
        message: string;
        data?: {
          _id: string;
          automationStatus?: string;
          [key: string]: unknown;
        };
      }>({
        method: 'patch',
        url: `/api/v1/testCases/updateTestCase/${testCaseId}`,
        headers: { 'Content-Type': 'application/json' },
        data: payload,
      });

      // Dismiss loading toast
      toast.dismiss(loadingToast);

      console.log('📥 Backend response:', response);
      if (response?.data) {
        console.log(
          '📥 Backend response data automationStatus:',
          response.data.automationStatus
        );
      }

      // Handle response
      if (response && response.success) {
        console.log('✅ Update successful! Response data:', response);
        // Show success toast
        toast.success(response.message || 'Test case updated successfully');
        // Refresh the test case data to get the updated values
        await getTestCaseById();
        // Close the modal if onClose is provided
        if (onClose) {
          onClose();
        }
      } else {
        // Show error toast
        toast.error(response?.message || 'Failed to update test case');
      }
    } catch (apiError: unknown) {
      // Extract error message
      let errorMessage = 'An error occurred while updating the test case';
      if (apiError && typeof apiError === 'object' && 'response' in apiError) {
        const error = apiError as {
          response?: { data?: { message?: string } };
          message?: string;
        };
        if (error.response?.data?.message) {
          errorMessage = error.response.data.message;
        } else if (error.message) {
          errorMessage = error.message;
        }
      } else if (apiError instanceof Error) {
        errorMessage = apiError.message;
      }

      // Show error toast with specific message
      toast.error(errorMessage);
      console.error('Error updating test case:', apiError);
    } finally {
      setIsSubmitting(false);
    }
  };

  const getTestCaseById = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await closeApiRequest<TestCaseResponse>({
        method: 'get',
        url: `/api/v1/testCases/getRawTestCase/${testCaseId}`,
        headers: { 'Content-Type': 'application/json' },
      });

      if (response.success && response.data) {
        const testCase = response.data as TestCase & {
          attachments?: Array<{
            fileName?: string;
            fileUrl?: string;
            url?: string;
            key?: string;
            name?: string;
            type?: string;
            size?: number;
          }>;
        };
        setTestId(testCase.testCaseId);

        console.log('🔍 Test case data from API:', testCase);
        console.log('🔍 automationStatus from API:', testCase.automationStatus);

        // Prepare form values
        const formValues = {
          title: testCase.title || '',
          description: testCase.description || '',
          preCondition: testCase.preCondition || '',
          expectedResult: testCase.expectedResult?.join('\n') || '',
          steps:
            testCase.steps?.length > 0
              ? testCase.steps.map((step) => ({
                  text: step.stepDescription || step.action || '',
                  _id: step._id, // Preserve the _id for existing steps
                }))
              : [{ text: '' }],
          priority: testCase.priority || 'medium',
          status: testCase.status || 'toDo',
          automationStatus: testCase.automationStatus || 'NOT_AUTOMATED', // Use automationStatus from response or default to NOT_AUTOMATED
          testType: testCase.typeOfTestCase || 'SMOKE', // Use typeOfTestCase from response or default to SMOKE
        };

        console.log('📝 Setting form values:', formValues);
        console.log(
          '📝 automationStatus in formValues:',
          formValues.automationStatus
        );
        reset(formValues);

        // Update tags if they exist
        if (testCase.tags && Array.isArray(testCase.tags)) {
          console.log('Setting tags:', testCase.tags);
          setTags(testCase.tags);
        } else {
          // Reset tags to empty array if none exist
          setTags([]);
        }

        // Load attachments from API response
        // Backend format: { fileName: string; fileUrl: string; uploadedAt?: Date }
        // Frontend format: { url: string; key: string; name: string; type: string; size: number }
        if (
          testCase.attachments &&
          Array.isArray(testCase.attachments) &&
          testCase.attachments.length > 0
        ) {
          const formattedAttachments = testCase.attachments.map(
            (att: {
              fileUrl?: string;
              fileName?: string;
              url?: string;
              key?: string;
              name?: string;
              type?: string;
              size?: number;
            }): {
              url: string;
              key: string;
              name: string;
              type: string;
              size: number;
            } => {
              // Handle both backend format and any other format
              if (att.fileUrl && att.fileName) {
                // Backend format - transform to frontend format
                return {
                  url: att.fileUrl,
                  key:
                    att.fileName || att.fileUrl.split('/').pop() || 'unknown',
                  name: att.fileName,
                  type:
                    att.fileName.split('.').pop() || 'application/octet-stream',
                  size: 0, // Size not available from backend
                };
              } else if (
                att.url &&
                att.name &&
                att.key &&
                att.type !== undefined &&
                att.size !== undefined
              ) {
                // Already in frontend format - ensure all required fields
                return {
                  url: att.url,
                  key: att.key,
                  name: att.name,
                  type: att.type,
                  size: att.size,
                };
              } else {
                // Fallback for any other format
                return {
                  url: att.fileUrl || att.url || '',
                  key:
                    att.fileName ||
                    att.key ||
                    att.url?.split('/').pop() ||
                    'unknown',
                  name: att.fileName || att.name || 'unknown',
                  type: att.type || 'application/octet-stream',
                  size: att.size || 0,
                };
              }
            }
          );
          console.log('Loading attachments:', formattedAttachments);
          setAttachments(formattedAttachments);
        } else {
          // Reset attachments if none exist
          setAttachments([]);
        }
      }
    } catch (error) {
      console.error('Error fetching test case:', error);
    } finally {
      setIsLoading(false);
    }
  }, [testCaseId, reset, setTags]);

  useEffect(() => {
    if (testCaseId) {
      getTestCaseById();
    }
  }, [getTestCaseById, testCaseId]);

  return (
    <div className="flex flex-col h-[90vh] w-full overflow-hidden p-0 m-0">
      {isLoading ? (
        <div className="flex items-center justify-center h-full">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-gray-900"></div>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit(onSubmit)}
          className="flex md:flex-row h-full w-full overflow-hidden p-0 m-0"
        >
          {/* Main Section */}
          <div className="flex-1 w-full space-y-4 p-6 overflow-y-auto overflow-x-hidden">
            <div className="flex items-center mb-2">
              <span className="text-sm font-medium text-gray-700 mr-1">
                Test ID:
              </span>
              <span className="text-sm text-blue-600 font-medium">
                {testId}
              </span>
            </div>
            <div>
              <label className="block mb-1 text-sm font-medium text-gray-700">
                Title *
              </label>
              <Input
                placeholder="eg: Login into Platform"
                {...register('title')}
              />
            </div>

            <div>
              <label className="block mb-1 text-sm font-medium text-gray-700">
                Description *
              </label>
              <Textarea
                placeholder="Enter a description..."
                className="w-full max-w-full"
                {...register('description')}
              />
            </div>

            <div>
              <label className="block mb-1 text-sm font-medium text-gray-700">
                Pre-condition *
              </label>
              <Textarea
                placeholder="Enter a description..."
                className="w-full max-w-full"
                {...register('preCondition')}
              />
            </div>

            <div className="space-y-2">
              <label className="block mb-1 text-sm font-medium text-gray-700">
                Steps
              </label>
              {fields.map((field, index) => (
                <div key={field.id} className="flex items-center gap-2">
                  <span className="w-6 text-center text-sm font-medium">
                    {index + 1}
                  </span>
                  <Input
                    placeholder="Write step"
                    {...register(`steps.${index}.text`)}
                  />
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={() => remove(index)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
              <div className="flex items-center gap-2">
                <span className="w-6 text-center text-sm font-medium"></span>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => append({ text: '' })}
                  className="flex items-center gap-1"
                >
                  <Image
                    src="/icon/add-icon.svg"
                    width={18}
                    height={18}
                    alt=""
                  />
                  Add Steps
                </Button>
              </div>
            </div>

            <div>
              <label className="block mb-1 text-sm font-medium text-gray-700">
                Expected Result *
              </label>
              <Textarea
                placeholder="Enter an expected result..."
                className="w-full max-w-full"
                {...register('expectedResult')}
              />
            </div>

            <div>
              <label className="block mb-1 text-sm font-medium text-gray-700">
                Attach Files (Max. file size: 50MB | Max. files 10 per upload)
              </label>

              <input
                ref={fileInputRef}
                type="file"
                className="hidden"
                multiple
                onChange={handleFilesSelected}
              />

              <Button
                type="button"
                variant="secondary"
                onClick={handleUploadButtonClick}
                disabled={isUploading}
              >
                {isUploading ? (
                  <>
                    <div className="h-4 w-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin mr-1" />
                    Uploading...
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 mr-1" /> Upload files
                  </>
                )}
              </Button>

              {attachments.length > 0 && (
                <div className="mt-3 space-y-2">
                  {attachments.map((att) => (
                    <div
                      key={att.key}
                      className="flex items-center justify-between text-sm border rounded px-2 py-1"
                    >
                      <a
                        href={att.url}
                        target="_blank"
                        rel="noreferrer"
                        className="text-blue-600 hover:underline"
                        title={att.name}
                      >
                        {att.name}
                      </a>
                      <button
                        type="button"
                        onClick={() => handleRemoveAttachment(att.key)}
                        className="text-red-600 hover:underline"
                      >
                        Remove
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar with aside */}
          <aside className="w-[320px] min-w-[320px] border-l pt-6 pb-0 space-y-4 overflow-y-auto overflow-x-hidden bg-gray-50 flex flex-col">
            <div className="px-4">
              <label className="block mb-1 text-xs font-medium text-gray-600">
                Status
              </label>
              <Select
                value={status}
                onValueChange={(value) => setValue('status', value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="toDo">To Do</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="px-4">
              <label className="block mb-1 text-xs font-medium text-gray-600">
                Owner
              </label>
              <Select
                value={ownerId || ''}
                onValueChange={(value) => setValue('owner', value)}
                disabled={membersLoading}
              >
                <SelectTrigger className="w-full">
                  <SelectValue>
                    {membersLoading
                      ? 'Loading...'
                      : ownerName || 'Select Assignee'}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {assigneeOptions.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="px-4">
              <label className="block mb-1 text-xs font-medium text-gray-600">
                Priority
              </label>
              <Select
                value={priority}
                onValueChange={(value) => setValue('priority', value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Medium" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="px-4">
              <label className="block mb-1 text-xs font-medium text-gray-600">
                Test Type
              </label>
              <Select
                value={testType}
                onValueChange={(value) => setValue('testType', value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select Test Type" />
                </SelectTrigger>
                <SelectContent className="max-h-[300px] overflow-y-auto">
                  {TEST_CASE_TYPES_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="px-4">
              <label className="block mb-1 text-xs font-medium text-gray-600">
                Automation Status
              </label>
              <Controller
                name="automationStatus"
                control={control}
                render={({ field }) => {
                  console.log(
                    '🎯 Controller render - field.value:',
                    field.value
                  );
                  return (
                    <Select
                      value={field.value || 'NOT_AUTOMATED'}
                      onValueChange={(value) => {
                        console.log('🔄 Automation status changed to:', value);
                        console.log(
                          '🔄 Current field.value before change:',
                          field.value
                        );
                        field.onChange(value);
                        console.log('🔄 Field onChange called with:', value);
                        // Verify the value was set
                        setTimeout(() => {
                          const currentValue = watch('automationStatus');
                          console.log(
                            '✅ Verified automationStatus after change:',
                            currentValue
                          );
                        }, 100);
                      }}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Select Automation Status" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="NOT_AUTOMATED">
                          Not Automated
                        </SelectItem>
                        <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                        <SelectItem value="AUTOMATED">Automated</SelectItem>
                        <SelectItem value="NEEDS_UPDATE">
                          Needs Update
                        </SelectItem>
                        <SelectItem value="BLOCKED">Blocked</SelectItem>
                        <SelectItem value="DEPRECATED">Deprecated</SelectItem>
                        <SelectItem value="MANUAL_ONLY">Manual Only</SelectItem>
                      </SelectContent>
                    </Select>
                  );
                }}
              />
            </div>

            <div className="px-4">
              <label className="block mb-1 text-xs font-medium text-gray-600">
                Tags
              </label>
              <TagInput
                value={tags}
                onChange={setTags}
                placeholder="Add tags..."
                predefinedTags={predefinedTags}
                preventEventBubbling={true}
              />
            </div>

            <div className="px-4 relative">
              <label className="block mb-1 text-xs font-medium text-gray-600">
                Setup your requirement management tool
              </label>
              <div className="relative">
                <div className="flex gap-2 mt-2 blur-sm">
                  <Button
                    variant="outline"
                    className="flex items-center gap-2 px-3 py-2"
                    disabled
                  >
                    <Image
                      src="/icon/jira-icon.svg"
                      alt="Jira"
                      height={20}
                      width={20}
                    />
                    <span>Jira</span>
                  </Button>
                  <Button
                    variant="outline"
                    className="flex items-center gap-2 px-3 py-2"
                    disabled
                  >
                    <Image
                      src="/icon/asure.svg"
                      alt="Azure"
                      height={20}
                      width={20}
                    />
                    <span>Azure</span>
                  </Button>
                  <Button
                    variant="outline"
                    className="flex items-center gap-2 px-3 py-2"
                    disabled
                  >
                    <Image
                      src="/icon/aasan.svg"
                      alt="Asana"
                      height={20}
                      width={20}
                    />
                    <span>Asana</span>
                  </Button>
                </div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="bg-white/90 px-3 py-1 rounded-md border border-gray-300 shadow-sm">
                    <span className="text-xs font-medium text-gray-600">
                      Coming Soon
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-auto w-full flex gap-2 p-4 bg-gray-50 border-t">
              <Button
                type="button"
                variant="outline"
                className="flex-1"
                onClick={onClose}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                variant="secondary"
                className="flex-1"
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Updating...' : 'Update'}
              </Button>
            </div>
          </aside>
        </form>
      )}
    </div>
  );
}
