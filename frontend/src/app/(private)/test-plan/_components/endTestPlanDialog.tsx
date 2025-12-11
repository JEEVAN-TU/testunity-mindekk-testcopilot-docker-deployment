import { CustomModal } from '@/components/custom/CustomModal';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { openApiRequest } from '@/utils/api-resolver/api';
import { format } from 'date-fns';
import Cookies from 'js-cookie';
import { CalendarIcon, Loader2 } from 'lucide-react';
import Image from 'next/image';
import * as React from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { StartTestPlanResponse } from '../[activeTestPlansId]/activeTestPlanType';

interface StartTestPlanDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  testPlanName: string;
  testPlanId: string;
  setEndStartTestPlanState: (value: string) => void;
  selectedTestPlan?: {
    startDate: string;
    endDate: string;
  };
}

interface FormValues {
  startDate: Date | undefined;
  endDate: Date | undefined;
}

interface ApiError extends Error {
  response?: {
    status?: number;
    data?: {
      success?: boolean;
      message?: string;
      [key: string]: unknown; // For any additional properties
    };
  };
}

const EndTestPlanDialog: React.FC<StartTestPlanDialogProps> = ({
  open,
  onOpenChange,
  testPlanName,
  testPlanId,
  setEndStartTestPlanState,
  selectedTestPlan,
}) => {
  const [isStartDatePopoverOpen, setStartDatePopoverOpen] =
    React.useState(false);
  const [isEndDatePopoverOpen, setEndDatePopoverOpen] = React.useState(false);
  const [isLoading, setIsLoading] = React.useState(false);
  // Initialize React Hook Form
  const form = useForm<FormValues>({
    defaultValues: {
      startDate: undefined,
      endDate: undefined,
    },
  });

  // Update form when dialog opens and selectedTestPlan is available
  React.useEffect(() => {
    if (open && selectedTestPlan) {
      const startDate = selectedTestPlan.startDate
        ? new Date(selectedTestPlan.startDate)
        : undefined;
      const endDate = selectedTestPlan.endDate
        ? new Date(selectedTestPlan.endDate)
        : undefined;

      form.setValue('startDate', startDate);
      form.setValue('endDate', endDate);
    } else if (!open) {
      // Reset form when dialog closes
      form.reset({
        startDate: undefined,
        endDate: undefined,
      });
    }
  }, [open, selectedTestPlan, form]);

  // Handle form submission
  const onSubmit = async (data: FormValues) => {
    setIsLoading(true);
    try {
      const userCookie = Cookies.get('user');
      if (!userCookie) {
        toast.error('User authentication error. Please log in again.');
        setIsLoading(false);
        return;
      }

      const response = await openApiRequest<StartTestPlanResponse>({
        method: 'post',
        url: `/api/v1/testPlan/endTestPlan${testPlanId}`,
        data: { ...data },
        headers: { 'Content-Type': 'application/json' },
      });

      if (response?.status === 200 && response.data.success) {
        toast.success('Test plan ended successfully');
        setEndStartTestPlanState('completed');
        onOpenChange(false);
      } else if (response?.status === 403) {
        toast.error('You do not have permission to end this test plan');
      } else {
        toast.error('Failed to end test plan. Please try again.');
      }
    } catch (error: unknown) {
      console.error('Error ending test plan:', error);
      const apiError = error as ApiError;
      if (apiError?.response?.status === 403) {
        toast.error('You do not have permission to end this test plan');
      } else {
        toast.error('Failed to end test plan. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const modalFooter = (
    <div className="flex w-full gap-4">
      <Button
        type="button"
        variant="outline"
        className="flex-1"
        onClick={() => onOpenChange(false)}
      >
        Cancel
      </Button>
      <Button
        type="submit"
        variant={'secondary'}
        form="create-test-plan-form" // Link the button to the form
        className="flex-1"
        disabled={isLoading}
      >
        {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        {isLoading ? 'Ending...' : 'End'}
      </Button>
    </div>
  );

  return (
    <CustomModal
      isOpen={open}
      onClose={() => onOpenChange(false)}
      title="End Test Plan"
      footer={modalFooter}
      height="270px"
      width="500px"
    >
      <Form {...form}>
        <p className="text-muted-foreground text-base">{testPlanName}</p>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          id="create-test-plan-form"
          className="mt-6 grid gap-6"
        >
          <div className="grid grid-cols-2 gap-4">
            <FormField
              control={form.control}
              name="startDate"
              rules={{
                required: 'Start date is required',
              }}
              render={({ field }) => (
                <FormItem className="flex flex-col gap-2">
                  <FormLabel className="text-foreground text-sm font-medium">
                    Start Date
                  </FormLabel>
                  <Popover
                    open={isStartDatePopoverOpen}
                    onOpenChange={setStartDatePopoverOpen}
                  >
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          type="button"
                          variant="outline"
                          className={cn(
                            'w-full justify-start text-left font-normal',
                            !field.value && 'text-muted-foreground'
                          )}
                          onClick={(e) => {
                            e.stopPropagation();
                            setStartDatePopoverOpen(!isStartDatePopoverOpen);
                          }}
                        >
                          {field.value
                            ? format(field.value, 'PPP')
                            : 'Select date'}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent
                      align="start"
                      className="w-auto p-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={(date) => {
                          field.onChange(date);
                          setStartDatePopoverOpen(false); // Close the popover
                        }}
                        initialFocus
                        disabled={(date) =>
                          date < new Date(new Date().setHours(0, 0, 0, 0))
                        }
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="endDate"
              rules={{
                required: 'End date is required',
              }}
              render={({ field }) => (
                <FormItem className="flex flex-col gap-2">
                  <FormLabel className="text-foreground text-sm font-medium">
                    End Date
                  </FormLabel>
                  <Popover
                    open={isEndDatePopoverOpen}
                    onOpenChange={setEndDatePopoverOpen}
                  >
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          type="button"
                          variant="outline"
                          className={cn(
                            'w-full justify-start text-left font-normal',
                            !field.value && 'text-muted-foreground'
                          )}
                          onClick={(e) => {
                            e.stopPropagation();
                            setEndDatePopoverOpen(!isEndDatePopoverOpen);
                          }}
                        >
                          {field.value
                            ? format(field.value, 'PPP')
                            : 'Select date'}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent
                      align="start"
                      className="w-auto p-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={(date) => {
                          field.onChange(date);
                          setEndDatePopoverOpen(false); // Close the popover
                        }}
                        initialFocus
                        disabled={(date) =>
                          date < new Date(new Date().setHours(0, 0, 0, 0))
                        }
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div className="alert alert-warning flex w-full items-center justify-center rounded-lg border border-gray-200 bg-amber-50 p-4 text-amber-900">
            <div className="flex w-full max-w-lg items-center gap-3">
              <Image
                src="/icon/alert.svg"
                alt="Alert icon"
                width={20}
                height={20}
                className="flex-shrink-0"
              />
              <div className="flex-1 text-sm text-amber-900">
                You will be able to track all the test cases once you have
                started this Test Plan.
              </div>
            </div>
          </div>
        </form>
      </Form>
    </CustomModal>
  );
};

export default EndTestPlanDialog;
