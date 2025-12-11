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
import { closeApiRequest } from '@/utils/api-resolver/api';
import { getCurrentUser } from '@/utils/userUtils';
import { Trash2 } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { useFieldArray, useForm } from 'react-hook-form';
import { toast } from 'sonner';

interface CreateManualTestCaseProps {
  onClose?: () => void;
  onRefresh?: () => void;
}

export default function CreateManualTestCase({
  onClose,
  onRefresh,
}: CreateManualTestCaseProps) {
  const [tags, setTags] = useState<string[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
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
  const [isSubmitting, setIsSubmitting] = useState(false);
  // const assigneeOptions: Option[] = useMemo(() => {
  //   return members.map((member) => ({
  //     value: member._id,
  //     label: member.name,
  //   }));
  // }, [members]);
  interface FormValues {
    title: string;
    description: string;
    preCondition: string;
    expectedResult: string;
    steps: { text: string }[];
    priority: string;
    status: string;
    automationStatus: string;
    testType: string;
    assignedToId: string;
  }

  const {
    control,
    register,
    handleSubmit,
    reset,
    setValue,
    watch,
    getValues,
    // formState: { errors },
  } = useForm<FormValues>({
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
      assignedToId: '',
    },
  });

  const { fields, append, remove } = useFieldArray({
    control,
    name: 'steps',
  });

  const isMounted = useRef(true);

  // Reset isGenerating on mount and cleanup on unmount
  useEffect(() => {
    setIsGenerating(false); // Reset state on mount
    return () => {
      isMounted.current = false;
    };
  }, []);

  // const safeSetIsGenerating = (value: boolean) => {
  //   if (isMounted.current) {
  //     setIsGenerating(value);
  //   }
  // };

  const applyAITestCase = async (aiData: {
    title?: string;
    description?: string;
    preConditions?: string[];
    testSteps?: Array<{ step: string }>;
    expectedResult?: string;
    priority?: 'Low' | 'Medium' | 'High' | string;
    tags?: string[];
  }) => {
    try {
      // Ensure we have valid data
      if (!aiData) {
        throw new Error('No AI data provided');
      }

      // Format preConditions as a single string if it's an array
      const preConditionText = Array.isArray(aiData.preConditions)
        ? aiData.preConditions.join('\n')
        : aiData.preConditions || '';

      // Format testSteps to match our steps format
      const steps = (
        Array.isArray(aiData.testSteps)
          ? aiData.testSteps.map((item) => ({ text: item.step }))
          : []
      ) as { text: string }[];

      // Reset the form with the new values
      reset({
        ...getValues(),
        title: aiData.title || getValues('title'),
        description: aiData.description || '',
        preCondition: preConditionText,
        expectedResult: aiData.expectedResult || '',
        priority:
          (aiData.priority?.toLowerCase() as 'low' | 'medium' | 'high') ||
          'medium',
        steps: steps.length > 0 ? steps : [{ text: '' }],
      });

      // Wait for the next render cycle
      await new Promise((resolve) => setTimeout(resolve, 0));

      // Handle steps if they exist
      if (steps.length > 0) {
        // Remove all existing steps
        remove(undefined);

        // Add all steps with a small delay between each
        for (let i = 0; i < steps.length; i++) {
          if (i === 0) {
            setValue('steps.0.text', steps[i].text);
          } else {
            await new Promise((resolve) => setTimeout(resolve, 10));
            append({ text: steps[i].text });
          }
        }
      }

      // Update tags if they exist and are an array
      if (Array.isArray(aiData.tags) && aiData.tags.length > 0) {
        setTags((prevTags) => [...new Set([...prevTags, ...aiData.tags!])]);
      }

      toast.success('AI-generated test case applied!');
    } catch (error) {
      console.error('Error applying AI test case:', error);
      toast.error('Failed to apply AI-generated test case');
    }
  };

  const handleAIGenerate = async () => {
    console.log('=== handleAIGenerate START ===');

    // Prevent multiple clicks
    if (isGenerating) return;

    const title = getValues('title')?.trim();
    if (!title) {
      toast.error('Please enter a title first');
      return;
    }

    try {
      // Set loading state
      setIsGenerating(true);

      // Use the API utility for better error handling and base URL management
      const data = await closeApiRequest<{
        success: boolean;
        data?: unknown;
        error?: string;
        message?: string;
      }>({
        method: 'post',
        url: '/api/v1/ai/test-cases/generate',
        headers: { 'Content-Type': 'application/json' },
        data: { title },
      });

      if (data.success && data.data) {
        await applyAITestCase(data.data);
        toast.success('Test case generated!');
      } else {
        throw new Error(
          data.error || data.message || 'Failed to generate test case'
        );
      }
    } catch (error) {
      console.error('Error generating test case:', error);
      let errorMessage = 'Something went wrong';

      if (error instanceof Error) {
        if (
          error.message.includes('timeout') ||
          error.message.includes('TIMEOUT')
        ) {
          errorMessage =
            'Request timed out. The AI service is taking longer than expected. Please try again.';
        } else if (
          error.message.includes('502') ||
          error.message.includes('Bad Gateway')
        ) {
          errorMessage =
            'AI service is temporarily unavailable. Please try again in a moment.';
        } else if (
          error.message.includes('OPENAI_API_KEY') ||
          error.message.includes('API key')
        ) {
          errorMessage =
            'AI service is not configured. Please contact support.';
        } else {
          errorMessage = error.message;
        }
      }

      toast.error(errorMessage);
    } finally {
      // Ensure loading state is always reset
      setIsGenerating(false);
    }
  };

  // Watch form values for select components
  const status = watch('status');
  const priority = watch('priority');
  const testType = watch('testType');
  const automationStatus = watch('automationStatus');
  // const assignedToId = watch('assignedToId');

  const onSubmit = async (data: FormValues) => {
    try {
      // Validate required fields
      if (!data.title.trim()) {
        toast.error('Title is required');
        return;
      }
      if (!data.description.trim()) {
        toast.error('Description is required');
        return;
      }
      if (!data.preCondition.trim()) {
        toast.error('Pre-condition is required');
        return;
      }
      if (!data.expectedResult.trim()) {
        toast.error('Expected result is required');
        return;
      }

      // Set loading state
      setIsSubmitting(true);

      console.log('Form data being submitted:', data);
      console.log('Current tags:', tags);

      const formattedSteps = data.steps
        .filter((step) => step.text.trim() !== '') // Filter out empty steps
        .map((step) => ({
          stepDescription: step.text,
        }));

      const expectedResultArray = data.expectedResult
        .split('\n')
        .filter((line) => line.trim() !== '');

      const currentUser = getCurrentUser();
      if (!currentUser?._id) {
        toast.error('User not authenticated. Please log in again.');
        return;
      }

      const payload = {
        title: data.title,
        description: data.description || '',
        status: data.status,
        state: 'new', // Default state for new test cases
        automationStatus: data.automationStatus || 'NOT_AUTOMATED',
        priority: data.priority || 'medium',
        typeOfTestCase: data.testType,
        preCondition: data.preCondition || '',
        steps: formattedSteps,
        expectedResult: expectedResultArray,
        attachments: [], // Empty array as file upload is disabled
        tags: tags || [],
        createdBy: currentUser._id,
        assignedTo: data.assignedToId || undefined, // Backend expects 'assignedTo', not 'assignedToId'
      };

      // Show loading toast
      const loadingToast = toast.loading('Creating test case...');

      const response = await closeApiRequest<{
        success: boolean;
        message: string;
        // data?: any;
      }>({
        method: 'post',
        url: '/api/v1/testCases/createManualTestCase',
        headers: { 'Content-Type': 'application/json' },
        data: payload,
      });

      // Dismiss loading toast
      toast.dismiss(loadingToast);

      // Handle response
      if (response && response.success) {
        // Show success toast
        toast.success(response.message || 'Test case created successfully');

        // Log the created test case data if available
        // if (response.data) {
        //   console.log('Created test case:', response.data);
        // }

        // Reset form
        reset();
        setTags([]);

        // Close the modal first
        if (onClose) {
          onClose();
        }

        // Refresh the test case table after a small delay to ensure modal is closed
        setTimeout(() => {
          if (onRefresh) {
            onRefresh();
          }
        }, 100);
      } else {
        // Show error toast
        toast.error(response?.message || 'Failed to create test case');
      }

      setIsSubmitting(false);
    } catch (error) {
      // Dismiss loading toast if it exists
      toast.dismiss();

      // Show error toast with more specific message
      const errorMessage =
        error instanceof Error
          ? error.message
          : 'An error occurred while creating the test case';
      toast.error(errorMessage);

      console.error('Error creating test case:', error);
      setIsSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col h-full w-full overflow-hidden">
      <form
        onSubmit={handleSubmit(onSubmit)}
        className="flex md:flex-row h-full w-full overflow-hidden"
      >
        {/* Main Section */}
        <div className="flex-1 w-full space-y-4 p-6 overflow-y-auto overflow-x-hidden">
          <div className="flex items-center gap-2">
            <div className="flex-1">
              <label className="block mb-1 text-sm font-medium text-gray-700">
                Title *
              </label>
              <Input
                placeholder="eg: Login into Platform"
                {...register('title', { required: true })}
              />
            </div>
          </div>

          <div>
            <div className="flex justify-between items-center">
              <label className="block mb-1 text-sm font-medium text-gray-700">
                Description *
              </label>
              {/* buttons */}
              <div className="flex items-center gap-x-3 mb-1">
                <button
                  // type="button"
                  // variant="outline"

                  className={`flex items-center text-base p-0 text-[#7F56D9] cursor-pointer font-medium ${isGenerating ? 'opacity-70' : ''}`}
                  onClick={handleAIGenerate}
                  disabled={isGenerating}
                >
                  {isGenerating ? (
                    <>
                      <div className="h-4 w-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
                      <span>Generating...</span>
                    </>
                  ) : (
                    <>
                      <Image
                        src="/icon/ai.svg"
                        alt="ai-icon"
                        width={20}
                        height={20}
                      />
                      <span>Write with AI</span>
                    </>
                  )}
                </button>
                <span
                  className="italic text-gray-600 text-xs size-4 rounded-full cursor-pointer p-0 border-1 bg-[#F9F5FF] flex justify-center items-center"
                  title="AI generates test cases with steps, pre-conditions, priority, tags and expected results from your title."
                >
                  i
                </span>
              </div>
            </div>
            <Textarea
              placeholder="Enter a description..."
              className="w-full max-w-full"
              {...register('description', { required: true })}
            />
          </div>

          <div>
            <label className="block mb-1 text-sm font-medium text-gray-700">
              Pre-condition *
            </label>
            <Textarea
              placeholder="Enter a description..."
              className="w-full max-w-full"
              {...register('preCondition', { required: true })}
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
                  disabled={fields.length === 1}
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
                <Image src="/icon/add-icon.svg" width={18} height={18} alt="" />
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
              {...register('expectedResult', { required: true })}
            />
          </div>
        </div>

        {/* Sidebar with aside */}
        <aside className="w-[320px] min-w-[320px] border-l bg-gray-50 flex flex-col h-full">
          <div className="flex-1 pt-6 space-y-4 overflow-y-auto overflow-x-hidden">
            <div className="px-4">
              <label className="block mb-1 text-xs font-medium text-gray-600">
                Status
              </label>
              <Select
                value={status}
                onValueChange={(value) => setValue('status', value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="To Do" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="toDo">To Do</SelectItem>
                </SelectContent>
              </Select>
            </div>
            {/* 
            <div className="px-4">
              <label className="block mb-1 text-xs font-medium text-gray-600">
                Owner
              </label>
              <CustomSelectInput
                name="assignedToId"
                control={control}
                options={assigneeOptions}
                placeholder={
                  membersLoading ? 'Loading members...' : 'Select Assignee'
                }
                disabled={membersLoading}
              />
            </div> */}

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
                  <SelectValue placeholder="SMOKE" />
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
                  <SelectValue placeholder="Not Automated" />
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
                  <span className="bg-blue-100 text-blue-600 px-3 py-1 rounded-full text-xs font-medium shadow-sm">
                    Coming Soon
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Fixed bottom buttons */}
          <div className="w-full flex gap-2 p-4 bg-white border-t border-gray-200 shrink-0">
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
              {isSubmitting ? 'Creating...' : 'Create'}
            </Button>
          </div>
        </aside>
      </form>
    </div>
  );
}
