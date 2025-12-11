'use client';

import { CustomSelectInput } from '@/components/custom/CustomSelect';
import { Button } from '@/components/ui/button';
import { Option } from '@/components/ui/customSelect';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer';
import { TagInput } from '@/components/ui/tagInput';
import {
  priorityOptions,
  timeRanges,
  typeOfTestCase,
} from '@/constant/FilterForms';
import { TEST_STATUS } from '@/constant/commonConstent';
import { X } from 'lucide-react';
import React from 'react';
import { Controller, useForm } from 'react-hook-form';

export interface FormData {
  assignedToId: string;
  priority?: string[];
  typeOfTestCase?: string[];
  status?: string[];
  createdWithin: string;
}

interface FilterSidePanelProps {
  trigger: React.ReactNode;
  setIsOpen: (isOpen: boolean) => void;
  isOpen: boolean;
  onApplyFilters?: (filters: FormData) => void;
  onResetFilters?: () => void;
  initialFilters?: FormData;
}

const ASSIGNE_TO: Option[] = [
  { value: '1', label: 'Roshan' },
  { value: '2', label: 'Shashi M' },
];

export default function FilterSidePanel({
  trigger,
  setIsOpen,
  isOpen,
  onApplyFilters,
  onResetFilters,
  initialFilters,
}: FilterSidePanelProps) {
  const defaultValues = {
    assignedToId: '',
    priority: [],
    typeOfTestCase: [],
    status: [],
    createdWithin: '',
  };

  const { handleSubmit, control, reset } = useForm<FormData>({
    defaultValues: initialFilters || defaultValues,
  });

  // Update form values when initialFilters change
  React.useEffect(() => {
    if (initialFilters) {
      reset(initialFilters);
    }
  }, [initialFilters, reset]);

  const onSubmit = async (data: FormData) => {
    if (onApplyFilters) {
      onApplyFilters(data);
    }
    setIsOpen(false);
  };

  const handleReset = () => {
    // Reset the form to default values
    reset(defaultValues);

    if (onResetFilters) {
      onResetFilters();
    }

    setIsOpen(false);
  };

  return (
    <Drawer direction="right" open={isOpen} onOpenChange={setIsOpen}>
      <DrawerTrigger asChild>{trigger}</DrawerTrigger>

      <DrawerContent className="w-full max-w-sm">
        <div className="border-b border-gray-200">
          <DrawerHeader className="h-[40px] rounded-sm bg-[#FAFAFA] p-[10px]">
            <div className="flex w-full items-center justify-between">
              <DrawerTitle className="font-family-body text-sm leading-[20px] font-medium tracking-[0%]">
                Filters
              </DrawerTitle>
              <DrawerClose className="inline-flex items-center rounded-sm opacity-70 hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-none">
                <X className="h-4 w-4" />
              </DrawerClose>
            </div>
          </DrawerHeader>
        </div>

        <div className="flex flex-col gap-4 p-4">
          <form
            id="filter-form"
            onSubmit={handleSubmit(onSubmit)}
            className="flex flex-col gap-4"
          >
            <div>
              <label className="text-sm font-medium mb-2">Created</label>
              <CustomSelectInput
                name="createdWithin"
                control={control}
                options={timeRanges}
                placeholder="Select a time range"
              />
            </div>

            <div>
              <label className="text-sm font-medium">Status of Test Case</label>
              <Controller
                name="status"
                control={control}
                render={({ field }) => (
                  <TagInput
                    className="mt-1"
                    value={Array.isArray(field.value) ? field.value : []}
                    onChange={field.onChange}
                    placeholder="Filter by Test Case status"
                    predefinedTags={TEST_STATUS}
                  />
                )}
              />
            </div>

            <div>
              <label className="text-sm font-medium">Assigned To</label>
              <CustomSelectInput
                name="assignedToId"
                control={control}
                options={ASSIGNE_TO}
                placeholder="Select Assignee"
              />
            </div>

            <div>
              <label className="text-sm font-medium">Priority</label>
              <Controller
                name="priority"
                control={control}
                render={({ field }) => (
                  <TagInput
                    className="mt-1"
                    value={Array.isArray(field.value) ? field.value : []}
                    onChange={field.onChange}
                    placeholder="Filter by Test Case status"
                    predefinedTags={priorityOptions}
                  />
                )}
              />
            </div>

            <div>
              <label className="text-sm font-medium">Type of Test Cases</label>
              <Controller
                name="typeOfTestCase"
                control={control}
                render={({ field }) => (
                  <TagInput
                    className="mt-1"
                    value={Array.isArray(field.value) ? field.value : []}
                    onChange={field.onChange}
                    placeholder="Filter by Test Case status"
                    predefinedTags={typeOfTestCase}
                  />
                )}
              />
            </div>
          </form>
        </div>

        <DrawerFooter className="flex flex-row justify-between gap-2 px-4">
          <Button
            variant="outline"
            type="button"
            className="flex-1"
            onClick={handleReset}
          >
            Reset
          </Button>
          <Button
            variant="secondary"
            form="filter-form"
            type="submit"
            className="flex-1 bg-[#7E22CE] hover:bg-[#6C1BB2]"
          >
            Apply
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
