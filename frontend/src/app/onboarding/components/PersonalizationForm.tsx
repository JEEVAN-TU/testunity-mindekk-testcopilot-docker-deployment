/* eslint-disable react/no-unescaped-entities */
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { TagInput } from '@/components/ui/tagInput';
import { closeApiRequest } from '@/utils/api-resolver/api';
import { getUserId } from '@/utils/userUtils';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';

interface PersonalizationFormProps {
  onNext: () => void;
}

// Define the form data structure
interface PersonalizationFormData {
  primaryRole: string;
  testingFocus: string;
  integrations: string[];
  referralSource: string;
}

// API response type
interface PersonalizationResponse {
  success: boolean;
  message: string;
}

const integrations = [
  'Jira',
  'GitHub',
  'Slack',
  'Notion',
  'Azure DevOps',
  'TestRail',
];

export default function PersonalizationForm({
  onNext,
}: PersonalizationFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Initialize React Hook Form
  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<PersonalizationFormData>({
    defaultValues: {
      primaryRole: '',
      testingFocus: '',
      integrations: [],
      referralSource: '',
    },
  });

  // Handle form submission
  const onSubmit = async (data: PersonalizationFormData) => {
    setIsSubmitting(true);

    try {
      // Get user ID using our utility function
      const userId = getUserId();

      if (!userId) {
        console.error('User ID not found');
        toast.error('User ID not found. Please try again later.');
        setIsSubmitting(false);
        return;
      }

      // console.log("RESPONSE", response)
      console.log(
        'RESPONSE',
        JSON.stringify({
          primaryRole: data.primaryRole,
          testingFocus: data.testingFocus,
          integrations: data.integrations,
          referralSource: data.referralSource,
        })
      );
      const response = await closeApiRequest<PersonalizationResponse>({
        method: 'patch',
        url: `/api/v1/user/updateUserPersonalization/${userId}`,
        headers: { 'Content-Type': 'application/json' },
        data: {
          primaryRole: data.primaryRole,
          testingFocus: data.testingFocus,
          integrations: data.integrations,
          referralSource: data.referralSource,
        },
      });
      if (response?.message) {
        toast.success(
          response.message || 'Personalization updated successfully'
        );
        onNext(); // Move to the next step
      } else {
        toast.error(response.message || 'Failed to update personalization');
      }
    } catch (error) {
      console.error('Error updating personalization:', error);
      toast.error('An error occurred while updating personalization');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="h-full flex flex-col p-6 items-center justify-start pt-16">
      <div className="w-[450px] space-y-4">
        <div className="text-left mb-3">
          <h2 className="text-xl font-semibold text-gray-900">
            Personalization
          </h2>
          <p className="text-gray-600 mt-1 text-sm">
            Help us personalize your experience with TestBuddy.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Primary Role */}
          <div className="space-y-1.5">
            <Label htmlFor="role" className="text-sm font-medium text-gray-800">
              What's your primary role?
            </Label>
            <Controller
              name="primaryRole"
              control={control}
              rules={{ required: 'Please select your role' }}
              render={({ field }) => (
                <Select onValueChange={field.onChange} value={field.value}>
                  <SelectTrigger id="role" className="w-full h-10 text-sm">
                    <SelectValue placeholder="Select your role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="qa">QA Engineer</SelectItem>
                    <SelectItem value="developer">Developer</SelectItem>
                    <SelectItem value="manager">Engineering Manager</SelectItem>
                    <SelectItem value="product">Product Manager</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
            {errors.primaryRole && (
              <p className="text-xs text-red-500 mt-1">
                {errors.primaryRole.message}
              </p>
            )}
          </div>

          {/* Testing Focus */}
          <div className="space-y-1.5">
            <Label
              htmlFor="focus"
              className="text-sm font-medium text-gray-800"
            >
              What kind of testing do you focus on?
            </Label>
            <Controller
              name="testingFocus"
              control={control}
              rules={{ required: 'Please select your testing focus' }}
              render={({ field }) => (
                <Select onValueChange={field.onChange} value={field.value}>
                  <SelectTrigger id="focus" className="w-full h-10 text-sm">
                    <SelectValue placeholder="Select testing type" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="automated">Automated Testing</SelectItem>
                    <SelectItem value="manual">Manual Testing</SelectItem>
                    <SelectItem value="performance">
                      Performance Testing
                    </SelectItem>
                    <SelectItem value="security">Security Testing</SelectItem>
                    <SelectItem value="api">API Testing</SelectItem>
                    <SelectItem value="ui">UI Testing</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
            {errors.testingFocus && (
              <p className="text-xs text-red-500 mt-1">
                {errors.testingFocus.message}
              </p>
            )}
          </div>

          {/* Integrations */}
          <div className="space-y-1.5">
            <Label
              htmlFor="integrations"
              className="text-sm font-medium text-gray-800"
            >
              What integrations do you use?
            </Label>
            <div className="relative">
              <Controller
                name="integrations"
                control={control}
                render={({ field }) => (
                  <TagInput
                    value={field.value}
                    onChange={field.onChange}
                    predefinedTags={integrations}
                    placeholder="Select integrations you use"
                  />
                )}
              />
              <div className="absolute right-3 top-1/2 transform -translate-y-1/2 pointer-events-none">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-gray-400"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </div>
            </div>
            <p className="text-xs text-gray-500 mt-1">Select all that apply</p>
          </div>

          {/* Hear About Us */}
          <div className="space-y-1.5">
            <Label
              htmlFor="referral"
              className="text-sm font-medium text-gray-800"
            >
              How did you hear about us?
            </Label>
            <Controller
              name="referralSource"
              control={control}
              rules={{ required: 'Please select how you heard about us' }}
              render={({ field }) => (
                <Select onValueChange={field.onChange} value={field.value}>
                  <SelectTrigger id="referral" className="w-full h-10 text-sm">
                    <SelectValue placeholder="Select an option" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="search">Search Engine</SelectItem>
                    <SelectItem value="social">Social Media</SelectItem>
                    <SelectItem value="friend">Colleague/Friend</SelectItem>
                    <SelectItem value="conference">Conference/Event</SelectItem>
                    <SelectItem value="blog">Blog/Article</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              )}
            />
            {errors.referralSource && (
              <p className="text-xs text-red-500 mt-1">
                {errors.referralSource.message}
              </p>
            )}
          </div>

          {/* Continue Button */}
          <div className="pt-4">
            <Button
              className="w-full h-10"
              type="submit"
              variant={'secondary'}
              disabled={isSubmitting}
            >
              {isSubmitting ? 'Saving...' : 'Continue'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
