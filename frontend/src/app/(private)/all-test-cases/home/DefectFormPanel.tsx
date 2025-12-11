import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { closeApiRequest } from '@/utils/api-resolver/api';
import { zodResolver } from '@hookform/resolvers/zod';
import { Clock, X } from 'lucide-react';
import React from 'react';
import { SubmitHandler, useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';
import { AddDefectResponse, Step } from '../allTestCaseTypes';

// Define the schema for form validation
const defectFormSchema = z.object({
  title: z.string().min(1, { message: 'Defect title is required' }),
  actualResult: z.string().min(1, { message: 'Actual result is required' }),
  milestone: z.string().min(1, { message: 'Milestone is required' }),
  severity: z.string().min(1, { message: 'Severity is required' }),
  timeSpent: z.string().optional(),
  assignee: z.string().min(1, { message: 'Assignee is required' }),
  createAnother: z.boolean().default(false),
});

// Define the type for our form inputs
type DefectFormInputs = z.infer<typeof defectFormSchema>;

// Define the props for our component
interface DefectFormPanelProps {
  selectedStep: Step | null;
  onClose: () => void;
  status: 'failed' | 'blocked' | 'skipped' | 'invalid';
  testCaseId: string;
  onDefectAdded: (updatedStep: Step) => void;
}

export const DefectFormPanel: React.FC<DefectFormPanelProps> = ({
  selectedStep,
  onClose,
  status,
  testCaseId,
  onDefectAdded,
}) => {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setValue,
    watch,
  } = useForm<DefectFormInputs>({
    resolver: zodResolver(defectFormSchema),
    defaultValues: {
      title: selectedStep?.defect?.title || '',
      actualResult:
        selectedStep?.defect?.actualResult || selectedStep?.actualResult || '',
      milestone: selectedStep?.defect?.milestone || 'Release 1.1',
      severity: selectedStep?.defect?.severity || 'critical',
      timeSpent: selectedStep?.defect?.timeSpent || '',
      assignee: selectedStep?.defect?.assignee || 'Ravikant',
      createAnother: false,
    },
  });

  // Get status variant styling
  const getStatusVariant = (status: string) => {
    const variants = {
      failed: { base: 'bg-red-100 text-red-700', label: 'Failed' },
      blocked: { base: 'bg-yellow-100 text-yellow-700', label: 'Blocked' },
      skipped: { base: 'bg-slate-100 text-slate-700', label: 'Skipped' },
      invalid: { base: 'bg-purple-100 text-purple-700', label: 'Invalid' },
    };
    return variants[status as keyof typeof variants] || variants.failed;
  };

  const statusVariant = getStatusVariant(status);

  // Handle form submission
  const onSubmit: SubmitHandler<DefectFormInputs> = async (data) => {
    if (!selectedStep) return;

    try {
      const response = await closeApiRequest<AddDefectResponse>({
        method: 'post',
        url: `/api/v1/testCaseUnderTestRunRouter/addDefectToStep/${testCaseId}`,
        data: {
          defectData: {
            title: data.title,
            actualResult: data.actualResult,
            milestone: data.milestone,
            severity: data.severity,
            timeSpent: data.timeSpent,
            assignee: data.assignee,
          },
          stepId: selectedStep._id,
          status: status,
        },
        headers: { 'Content-Type': 'application/json' },
      });

      // Log the response to debug
      console.log('API Response:', response);

      // Check if we got a response (assume success if we get any response without errors)
      if (response) {
        toast.success(response.message || 'Defect added successfully');

        // Update the step if response contains step data
        if (response.step) {
          onDefectAdded(response.step);
        }

        // If create another is checked, reset form but don't close
        if (data.createAnother) {
          setValue('title', '');
          setValue('actualResult', '');
        } else {
          onClose();
        }
      } else {
        toast.error('Failed to add defect - no response received');
      }
    } catch (error) {
      console.error('Error adding defect:', error);
      toast.error('An error occurred while adding the defect');
    }
  };

  return (
    <div className="fixed top-0 right-0 z-50 h-full w-[270px] bg-white shadow-xl border-l border-gray-200 flex flex-col">
      {/* Header */}
      <div className="flex items-center justify-between p-3 border-b">
        <h2 className="text-sm font-semibold text-gray-700">Add Result</h2>
        <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
          <X className="w-4 h-4 cursor-pointer" />
        </button>
      </div>

      {/* Step Description */}
      {selectedStep && (
        <div className="px-4 pt-3 pb-1 border-b">
          <p className="text-xs text-gray-500">Step:</p>
          <p className="text-sm font-medium text-gray-700 line-clamp-2">
            {selectedStep.stepDescription}
          </p>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col h-full">
        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 text-sm text-gray-600 space-y-4">
          {/* Status Badge */}
          <div className="flex space-x-2">
            <Badge
              variant={status === 'failed' ? 'destructive' : 'outline'}
              className={`px-2 py-1 text-xs ${status !== 'failed' ? statusVariant.base : ''}`}
            >
              {status === 'failed' && '× '}
              {status === 'blocked' && '⊘ '}
              {statusVariant.label}
            </Badge>
          </div>

          {/* Time Spent */}
          <div className="flex flex-col space-y-1">
            <Label htmlFor="timeSpent" className="text-xs font-medium">
              Time Spent
            </Label>
            <div className="relative">
              <Clock className="absolute left-2 top-1/2 -translate-y-1/2 opacity-50 w-3 h-3" />
              <Input
                id="timeSpent"
                placeholder="HH:MM:SS"
                className={`pl-8 h-8 text-sm w-full ${errors.timeSpent ? 'border-red-500' : ''}`}
                {...register('timeSpent')}
              />
            </div>
          </div>

          {/* Defect Title */}
          <div className="flex flex-col space-y-1">
            <Label htmlFor="title" className="text-xs font-medium">
              Defect title <span className="text-red-500">*</span>
            </Label>
            <Input
              id="title"
              placeholder="Enter defect title"
              className={`h-8 text-sm w-full ${errors.title ? 'border-red-500' : ''}`}
              {...register('title')}
            />
            {errors.title && (
              <p className="text-xs text-red-500">{errors.title.message}</p>
            )}
          </div>

          {/* Actual Results */}
          <div className="flex flex-col space-y-1">
            <Label htmlFor="actualResult" className="text-xs font-medium">
              Actual results <span className="text-red-500">*</span>
            </Label>
            <Input
              id="actualResult"
              placeholder="Error not resolving"
              className={`h-8 text-sm w-full ${errors.actualResult ? 'border-red-500' : ''}`}
              {...register('actualResult')}
            />
            {errors.actualResult && (
              <p className="text-xs text-red-500">
                {errors.actualResult.message}
              </p>
            )}
          </div>

          {/* Milestone */}
          <div className="flex flex-col space-y-1">
            <Label htmlFor="milestone" className="text-xs font-medium">
              Milestone <span className="text-red-500">*</span>
            </Label>
            <Select
              defaultValue={selectedStep?.defect?.milestone || 'Release 1.1'}
              onValueChange={(value) => setValue('milestone', value)}
            >
              <SelectTrigger
                id="milestone"
                className={`h-8 text-sm w-full ${errors.milestone ? 'border-red-500' : ''}`}
              >
                <SelectValue placeholder="Release 1.1" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Release 1.1">Release 1.1</SelectItem>
                <SelectItem value="Release 1.2">Release 1.2</SelectItem>
                <SelectItem value="Release 2.0">Release 2.0</SelectItem>
                <SelectItem value="Milestone 1">Milestone 1</SelectItem>
              </SelectContent>
            </Select>
            {errors.milestone && (
              <p className="text-xs text-red-500">{errors.milestone.message}</p>
            )}
          </div>

          {/* Severity */}
          <div className="flex flex-col space-y-1">
            <Label htmlFor="severity" className="text-xs font-medium">
              Severity <span className="text-red-500">*</span>
            </Label>
            <Select
              defaultValue={selectedStep?.defect?.severity || 'critical'}
              onValueChange={(value) => setValue('severity', value)}
            >
              <SelectTrigger
                id="severity"
                className={`h-8 text-sm w-full ${errors.severity ? 'border-red-500' : ''}`}
              >
                <SelectValue placeholder="Blocker" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="critical">Blocker</SelectItem>
                <SelectItem value="high">High</SelectItem>
                <SelectItem value="medium">Medium</SelectItem>
                <SelectItem value="low">Low</SelectItem>
              </SelectContent>
            </Select>
            {errors.severity && (
              <p className="text-xs text-red-500">{errors.severity.message}</p>
            )}
          </div>

          {/* Assignee */}
          <div className="flex flex-col space-y-1">
            <Label htmlFor="assignee" className="text-xs font-medium">
              Assignee <span className="text-red-500">*</span>
            </Label>
            <Select
              defaultValue={selectedStep?.defect?.assignee || 'Ravikant'}
              onValueChange={(value) => setValue('assignee', value)}
            >
              <SelectTrigger
                id="assignee"
                className={`h-8 text-sm w-full ${errors.assignee ? 'border-red-500' : ''}`}
              >
                <SelectValue placeholder="Ravikant" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Ravikant">Ravikant</SelectItem>
                <SelectItem value="John">John</SelectItem>
                <SelectItem value="Sarah">Sarah</SelectItem>
                <SelectItem value="developer@example.com">
                  developer@example.com
                </SelectItem>
              </SelectContent>
            </Select>
            {errors.assignee && (
              <p className="text-xs text-red-500">{errors.assignee.message}</p>
            )}
          </div>

          {/* Create Another Defect */}
          <div className="flex items-center space-x-2">
            <Checkbox
              id="createAnother"
              checked={watch('createAnother')}
              onCheckedChange={(checked) =>
                setValue('createAnother', checked as boolean)
              }
            />
            <Label htmlFor="createAnother" className="text-sm">
              Create Another Defect
            </Label>
          </div>
        </div>

        {/* Footer Buttons (fixed at bottom) */}
        <div className="p-4 border-t flex space-x-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={onClose}
            disabled={isSubmitting}
          >
            Cancel
          </Button>
          <Button
            type="submit"
            variant="secondary"
            size="sm"
            className="flex-1"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Adding...' : 'Add Defect'}
          </Button>
        </div>
      </form>
    </div>
  );
};
