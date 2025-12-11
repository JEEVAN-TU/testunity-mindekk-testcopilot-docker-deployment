'use client';

import { CustomSelectInput, Option } from '@/components/custom/CustomSelect';
import { Button } from '@/components/ui/button';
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
import { TEST_STATUS } from '@/constant/commonConstent';
import { timeRanges, typeOfTestCase } from '@/constant/FilterForms';
import { X } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import * as React from 'react';
import { useEffect } from 'react';
import { Controller, FormProvider, useForm } from 'react-hook-form';

const ASSIGNE_TO: Option[] = [
  { value: '1', label: 'Roshan' },
  { value: '2', label: 'Shashi M' },
];

interface FilterFormData {
  assignedToId: string;
  priority?: string;
  typeOfTestCase?: string[];
  status?: string[];
  createdWithin: string;
}
interface AdvancedFilterPanelProps {
  trigger: React.ReactNode;
  onApplyFilter?: (filters: FilterFormData) => void;
  activeFilters: FilterFormData | null;
}

export default function FilterTestSuiteTestCases({
  trigger,
  onApplyFilter,
  activeFilters,
}: AdvancedFilterPanelProps): React.ReactElement {
  const searchParams = useSearchParams();

  const methods = useForm<FilterFormData>({
    defaultValues: {
      assignedToId: searchParams.get('assignedTo') || '',
      status: searchParams.get('status')?.split(',') || [],
      typeOfTestCase: searchParams.get('typeOfTestCase')?.split(',') || [],
      priority: searchParams.get('priority') || '',
      createdWithin: searchParams.get('createdWithin') || '',
    },
  });

  const { control, handleSubmit, reset } = methods;

  // Reset form when activeFilters is null (when changing test suites)
  useEffect(() => {
    if (activeFilters === null) {
      reset({
        assignedToId: '',
        status: [],
        typeOfTestCase: [],
        createdWithin: '',
        priority: '',
      });
    }
  }, [activeFilters, reset]);

  const submitFilters = (data: FilterFormData) => {
    console.log('Submitting filters:', data);
    const params = new URLSearchParams(window.location.search);

    // Handle status filter
    if (data.status && data.status.length) {
      params.set('status', data.status.join(','));
    } else {
      params.delete('status');
    }

    // Handle typeOfTestCase filter
    if (data.typeOfTestCase && data.typeOfTestCase.length) {
      params.set('typeOfTestCase', data.typeOfTestCase.join(','));
    } else {
      params.delete('typeOfTestCase');
    }

    // Handle priority filter
    if (data.priority) {
      params.set('priority', data.priority);
    } else {
      params.delete('priority');
    }

    // Handle assignedTo filter
    if (data.assignedToId) {
      params.set('assignedTo', data.assignedToId);
    } else {
      params.delete('assignedTo');
    }

    // Handle createdWithin filter
    if (data.createdWithin) {
      params.set('createdWithin', data.createdWithin);
    } else {
      params.delete('createdWithin');
    }

    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.pushState({ path: newUrl }, '', newUrl);

    onApplyFilter?.(data);
    document
      .querySelector('.drawer-close')
      ?.dispatchEvent(new MouseEvent('click'));
  };

  const resetFilters = () => {
    reset({
      assignedToId: '',
      status: [],
      typeOfTestCase: [],
      createdWithin: '',
      priority: '',
    });

    const newUrl = window.location.pathname;
    window.history.pushState({ path: newUrl }, '', newUrl);

    onApplyFilter?.({
      assignedToId: '',
      status: [],
      typeOfTestCase: [],
      createdWithin: '',
      priority: '',
    });

    document
      .querySelector('.drawer-close')
      ?.dispatchEvent(new MouseEvent('click'));
  };

  return (
    <Drawer direction="right">
      <DrawerTrigger asChild>{trigger}</DrawerTrigger>

      <DrawerContent className="w-full max-w-sm">
        <div className="border-b border-gray-200">
          <DrawerHeader className="h-[40px] rounded-sm bg-[#FAFAFA] p-[10px]">
            <div className="flex w-full items-center justify-between">
              <DrawerTitle className="text-sm font-medium">Filters</DrawerTitle>
              <DrawerClose className="inline-flex items-center rounded-sm opacity-70 hover:opacity-100 focus:ring-2 focus:ring-offset-2 focus:outline-none">
                <X className="h-4 w-4" />
              </DrawerClose>
            </div>
          </DrawerHeader>
        </div>

        <FormProvider {...methods}>
          <div className="flex flex-col gap-4 p-4">
            <form
              id="filter-form"
              onSubmit={handleSubmit(submitFilters)}
              className="space-y-4"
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
                <label className="text-sm font-medium">
                  Status of Test Case
                </label>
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
                <CustomSelectInput
                  name="priority"
                  control={control}
                  options={[
                    { value: 'low', label: 'Low' },
                    { value: 'medium', label: 'Medium' },
                    { value: 'high', label: 'High' },
                  ]}
                  placeholder="Select priority"
                  className="mt-1"
                />
              </div>

              <div>
                <label className="text-sm font-medium">Test Type</label>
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
        </FormProvider>
        <DrawerFooter className="flex flex-row justify-between gap-2 px-4">
          <DrawerClose asChild>
            <Button
              variant="outline"
              type="button"
              className="flex-1"
              onClick={resetFilters}
            >
              Reset
            </Button>
          </DrawerClose>
          <Button
            variant="secondary"
            form="filter-form"
            type="submit"
            className="flex-1"
            onClick={handleSubmit(submitFilters)}
          >
            Apply
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}
