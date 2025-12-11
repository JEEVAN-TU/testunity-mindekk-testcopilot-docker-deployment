'use client';

import { Button } from '@/components/ui/button';
import { EmailTagInput } from '@/components/ui/emailTagInput';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { TagInput } from '@/components/ui/tagInput';
import { closeApiRequest } from '@/utils/api-resolver/api';
import { getUserId, setCurrentProjectId } from '@/utils/userUtils';
import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';

interface CreateNewProjectProps {
  onComplete: () => void;
  onBack: () => void;
}

// Define the form data structure
interface ProjectFormData {
  title: string;
  members: string[];
  testingTypes: string[];
}

const testingTypes = [
  'Functional',
  'UI',
  'API',
  'Performance',
  'Security',
  'Integration',
  'Unit',
  'Regression',
  'Exploratory',
  'Compatibility',
];

export default function CreateNewProject({
  onComplete,
}: CreateNewProjectProps) {
  const [isCreating, setIsCreating] = useState(false);

  // Initialize React Hook Form
  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ProjectFormData>({
    defaultValues: {
      title: '',
      members: [],
      testingTypes: testingTypes.slice(0, 2), // Pre-select first two testing types
    },
  });

  // API response type
  interface CreateProjectResponse {
    success: boolean;
    message?: string;
    data: {
      title: string;
      testingType: string[];
      createdBy: string;
      _id: string;
      createdAt: string;
      updatedAt: string;
      __v: number;
    };
    invitedMembers?: string[];
  }

  // Handle form submission
  const onSubmit = async (data: ProjectFormData) => {
    setIsCreating(true);

    try {
      // Get user ID using our utility function
      const userId = getUserId();

      if (!userId) {
        console.error('User ID not found');
        toast.error('User ID not found. Please try again later.');
        setIsCreating(false);
        return;
      }

      // Prepare the request payload
      const projectData = {
        title: data.title,
        testingType: data.testingTypes,
        createdBy: userId,
        members: data.members,
      };

      // Make the API call
      const response = await closeApiRequest<CreateProjectResponse>({
        method: 'post',
        url: '/api/v1/projects/createProject',
        headers: { 'Content-Type': 'application/json' },
        data: projectData,
      });

      if (response.success) {
        toast.success('Project created successfully!');
        setCurrentProjectId(response.data._id);
        onComplete();
      } else {
        toast.error(response.message || 'Failed to create project');
      }
    } catch (error) {
      console.error('Error creating project:', error);
      toast.error('An error occurred while creating the project');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="h-full flex flex-col p-6 items-center justify-start pt-16">
      <div className="w-[450px] space-y-4">
        <div className="text-left mb-3">
          <h2 className="text-xl font-semibold text-gray-900">
            Create a New Project
          </h2>
          <p className="text-gray-600 mt-1 text-sm">
            Some questions will help us to personalize your experience.
          </p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          {/* Project Name */}
          <div className="space-y-1.5">
            <Label
              htmlFor="project-name"
              className="text-sm font-medium text-gray-800"
            >
              Project Name <span className="text-red-500">*</span>
            </Label>
            <Input
              id="project-name"
              placeholder="eg. TestBuddy"
              className="h-10 text-sm"
              {...register('title', {
                required: 'Project name is required',
              })}
            />
            {errors.title && (
              <p className="text-xs text-red-500 mt-1">
                {errors.title.message}
              </p>
            )}
          </div>

          {/* Team Members */}
          <div className="space-y-1.5">
            <Label
              htmlFor="team-members"
              className="text-sm font-medium text-gray-800"
            >
              Team Members (Optional)
            </Label>
            <Controller
              name="members"
              control={control}
              render={({ field }) => (
                <EmailTagInput
                  value={field.value}
                  onChange={field.onChange}
                  placeholder="Add team members by email..."
                  error={errors.members?.message}
                />
              )}
            />
            <p className="text-xs text-gray-500 mt-1">
              Enter email addresses and press Enter to add multiple team members
            </p>
          </div>

          {/* Testing Type */}
          <div className="space-y-1.5">
            <Label
              htmlFor="testing-type"
              className="text-sm font-medium text-gray-800"
            >
              Testing Type
            </Label>
            <Controller
              name="testingTypes"
              control={control}
              rules={{
                validate: (value) =>
                  value.length > 0 || 'Please select at least one testing type',
              }}
              render={({ field }) => (
                <TagInput
                  value={field.value}
                  onChange={field.onChange}
                  predefinedTags={testingTypes}
                  placeholder="Select testing types"
                />
              )}
            />
            {errors.testingTypes && (
              <p className="text-xs text-red-500 mt-1">
                {errors.testingTypes.message}
              </p>
            )}
          </div>

          {/* Create Button */}
          <div className="pt-4">
            <Button
              type="submit"
              disabled={isCreating}
              variant={'secondary'}
              className="w-full h-10"
            >
              {isCreating ? (
                <>
                  <Loader2 className="mr-2 h-5 w-5 animate-spin" />
                  Creating...
                </>
              ) : (
                'Create a Project'
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
