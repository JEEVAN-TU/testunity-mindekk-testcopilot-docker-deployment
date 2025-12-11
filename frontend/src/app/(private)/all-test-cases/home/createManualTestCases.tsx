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
import { closeApiRequest } from '@/utils/api-resolver/api';
import { Trash2 } from 'lucide-react';
import Image from 'next/image';
import { useCallback, useEffect, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { TestCaseResponse } from '../../test-suites/types';

interface EditTestCaseProps {
  testCaseId: string;
  onClose?: () => void;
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
        automationStatus: 'MANUAL_ONLY',
        testType: 'SMOKE',
      },
    });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'steps',
  });

  // Watch form values for select components
  const status = watch('status');
  const priority = watch('priority');
  const testType = watch('testType');
  const automationStatus = watch('automationStatus');

  const onSubmit = async (data: FormValues) => {
    try {
      // Set loading state
      setIsSubmitting(true);

      console.log('Form data being submitted:', data);
      console.log('Current tags:', tags);

      const formattedSteps = data.steps.map((step, index) => {
        // Create the base step object
        const formattedStep = {
          stepNumber: index + 1,
          stepDescription: step.text,
          action: step.text,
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

      const payload = {
        title: data.title,
        description: data.description,
        preCondition: data.preCondition,
        steps: formattedSteps,
        expectedResult: expectedResultArray,
        priority: data.priority,
        status: data.status, // Using the status value directly
        typeOfTestCase: data.testType, // Send testType as typeOfTestCase to match backend
        automationStatus: data.automationStatus, // Send automationStatus to match backend enum
        tags: tags,
      };

      console.log('Payload being sent to API:', payload);

      // Show loading toast
      const loadingToast = toast.loading('Updating test case...');

      const response = await closeApiRequest<{
        success: boolean;
        message: string;
      }>({
        method: 'patch',
        url: `/api/v1/testCases/updateTestCase/${testCaseId}`,
        headers: { 'Content-Type': 'application/json' },
        data: payload,
      });

      // Dismiss loading toast
      toast.dismiss(loadingToast);

      // Handle response
      if (response && response.success) {
        // Show success toast
        toast.success(response.message || 'Test case updated successfully');
        // Close the modal if onClose is provided
        if (onClose) {
          onClose();
        }
      } else {
        // Show error toast
        toast.error(response?.message || 'Failed to update test case');
      }

      setIsSubmitting(false);
    } catch (error) {
      // Show error toast
      toast.error('An error occurred while updating the test case');
      console.error('Error updating test case:', error);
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
        const testCase = response.data;
        console.log('Test case data:', testCase);
        console.log('Automation status from API:', testCase.automationStatus);
        console.log('Tags from API:', testCase.tags);

        setTestId(testCase.testCaseId);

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
          automationStatus: testCase.automationStatus || 'MANUAL_ONLY', // Use automationStatus from response or default to MANUAL_ONLY
          testType: testCase.typeOfTestCase || 'SMOKE', // Use typeOfTestCase from response or default to SMOKE
        };

        console.log('Setting form values:', formValues);
        reset(formValues);

        // Update tags if they exist
        if (testCase.tags && Array.isArray(testCase.tags)) {
          console.log('Setting tags:', testCase.tags);
          setTags(testCase.tags);
        } else {
          // Reset tags to empty array if none exist
          setTags([]);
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
                  <SelectItem value="passed">Passed</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                  <SelectItem value="blocked">Blocked</SelectItem>
                  <SelectItem value="retest">Retest</SelectItem>
                  <SelectItem value="skipped">Skipped</SelectItem>
                  <SelectItem value="untested">Untested</SelectItem>
                  <SelectItem value="inProgress">In Progress</SelectItem>
                  <SelectItem value="toDo">To Do</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="px-4">
              <label className="block mb-1 text-xs font-medium text-gray-600">
                Owner
              </label>
              <Select defaultValue="myself">
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Myself (Ranjan Kumar)" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="myself">Myself (Ranjan Kumar)</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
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
              <Select
                value={automationStatus}
                onValueChange={(value) => setValue('automationStatus', value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="Select Automation Status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="NOT_AUTOMATED">Not Automated</SelectItem>
                  <SelectItem value="IN_PROGRESS">In Progress</SelectItem>
                  <SelectItem value="AUTOMATED">Automated</SelectItem>
                  <SelectItem value="NEEDS_UPDATE">Needs Update</SelectItem>
                  <SelectItem value="BLOCKED">Blocked</SelectItem>
                  <SelectItem value="DEPRECATED">Deprecated</SelectItem>
                  <SelectItem value="MANUAL_ONLY">Manual Only</SelectItem>
                </SelectContent>
              </Select>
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

            <div className="px-4">
              <label className="block mb-1 text-xs font-medium text-gray-600">
                Setup your requirement management tool
              </label>
              <div className="flex gap-2 mt-2">
                <Button
                  variant="outline"
                  className="flex items-center gap-2 px-3 py-2"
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
