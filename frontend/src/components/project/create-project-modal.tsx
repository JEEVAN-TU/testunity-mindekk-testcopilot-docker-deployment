'use client';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { closeApiRequest } from '@/utils/api-resolver/api';
import { getUserId } from '@/utils/userUtils';
import { Loader2 } from 'lucide-react';
import React from 'react';
import { Controller, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { EmailTagInput } from '../ui/emailTagInput';

// Define testing types
// const testingTypes = [
//   'Unit Testing',
//   'Integration Testing',
//   'E2E Testing',
//   'Performance Testing',
//   'Security Testing',
//   'API Testing'
// ]

interface CreateProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
}
interface CreateProjectResponse {
  success: boolean;
  message?: string;
}

interface FormValues {
  title: string;
  members: string[];
  //   testingTypes: string[]
}

export function CreateProjectModal({
  isOpen,
  onClose,
}: CreateProjectModalProps) {
  const [isCreating, setIsCreating] = React.useState(false);

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
    reset,
  } = useForm<FormValues>({
    defaultValues: {
      title: '',
      members: [],
      //   testingTypes: []
    },
  });

  // Reset form when modal opens/closes
  React.useEffect(() => {
    if (!isOpen) {
      reset();
    }
  }, [isOpen, reset]);

  const onFormSubmit = async (data: FormValues) => {
    const userId = getUserId();
    try {
      setIsCreating(true);

      const projectData = {
        title: data.title,
        createdBy: userId,
        members: data.members,
      };

      const response = await closeApiRequest<CreateProjectResponse>({
        method: 'post',
        url: '/api/v1/projects/createProject',
        headers: { 'Content-Type': 'application/json' },
        data: projectData,
      });

      if (response.success) {
        toast.success('Project created successfully!');
        onClose();
      } else {
        toast.error(response.message || 'Failed to create project');
      }
    } catch (error) {
      console.error('Error creating project:', error);
      setIsCreating(false);
    } finally {
      setIsCreating(false);
      onClose();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        className="sm:max-w-[400px]"
        onPointerDownOutside={(e) => e.preventDefault()}
      >
        <DialogHeader>
          <DialogTitle>Create New Project</DialogTitle>
        </DialogHeader>

        <form
          id="create-project-form"
          onSubmit={handleSubmit(onFormSubmit)}
          className="space-y-4"
          onClick={(e) => e.stopPropagation()}
        >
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
              autoFocus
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
            <div onClick={(e) => e.stopPropagation()}>
              <Controller
                name="members"
                control={control}
                render={({ field }) => (
                  <EmailTagInput
                    value={field.value}
                    onChange={field.onChange}
                    placeholder="Add team members by email..."
                    error={errors.members?.message}
                    preventEventBubbling={true}
                  />
                )}
              />
            </div>
            <p className="text-xs text-gray-500 mt-1">
              Enter email addresses and press Enter to add multiple team members
            </p>
          </div>

          {/* Testing Type */}
          {/* <div className="space-y-1.5">
            <Label
              htmlFor="testing-type"
              className="text-sm font-medium text-gray-800"
            >
              Testing Type
            </Label>
            <div onClick={(e) => e.stopPropagation()}>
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
                    preventEventBubbling={true}
                  />
                )}
              />
            </div>
            {errors.testingTypes && (
              <p className="text-xs text-red-500 mt-1">
                {errors.testingTypes.message}
              </p>
            )}
          </div> */}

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
      </DialogContent>
    </Dialog>
  );
}
