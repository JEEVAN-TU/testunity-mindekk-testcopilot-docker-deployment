/* eslint-disable @typescript-eslint/no-unused-expressions */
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
import { TEST_STATUS, TYPE_RUN } from '@/constant/commonConstent';
import { timeRanges } from '@/constant/FilterForms';
import { useProjectMembers } from '@/hooks/useProjectMembers';
import { X } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import * as React from 'react';
import { Controller, FormProvider, useForm } from 'react-hook-form';

export interface FilterFormData {
  assignedToId: string;
  createdById: string;
  status: string[];
  typeOfRun: string[];
  createdWithin: string;
}

interface AdvancedFilterPanelProps {
  trigger: React.ReactNode;
  onApplyFilter?: (filters: FilterFormData) => void;
}

export default function TestRunAdvancedFilterPanel({
  trigger,
  onApplyFilter,
}: AdvancedFilterPanelProps): React.ReactElement {
  const searchParams = useSearchParams();
  const { data: members, loading: membersLoading } = useProjectMembers();

  const methods = useForm<FilterFormData>({
    defaultValues: {
      assignedToId: searchParams.get('assignedToId') || '',
      createdById: searchParams.get('createdById') || '',
      status: searchParams.get('status')?.split(',') || [],
      typeOfRun: searchParams.get('typeOfRun')?.split(',') || [],
      createdWithin: searchParams.get('createdWithin') || '',
    },
  });

  const { control, handleSubmit, reset } = methods;

  const assigneeOptions: Option[] = React.useMemo(() => {
    return members.map((member) => ({
      value: member._id,
      label: member.name,
    }));
  }, [members]);

  const submitFilters = (data: FilterFormData) => {
    console.log('hello', data);
    const params = new URLSearchParams(window.location.search);

    data.status.length
      ? params.set('status', data.status.join(','))
      : params.delete('status');

    data.typeOfRun.length
      ? params.set('typeOfRun', data.typeOfRun.join(','))
      : params.delete('typeOfRun');

    data.assignedToId
      ? params.set('assignedToId', data.assignedToId)
      : params.delete('assignedToId');

    data.createdById
      ? params.set('createdById', data.createdById)
      : params.delete('createdById');

    data.createdWithin
      ? params.set('createdWithin', data.createdWithin)
      : params.delete('createdWithin');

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
      createdById: '',
      status: [],
      typeOfRun: [],
      createdWithin: '',
    });

    const newUrl = window.location.pathname;
    window.history.pushState({ path: newUrl }, '', newUrl);

    onApplyFilter?.({
      assignedToId: '',
      createdById: '',
      status: [],
      typeOfRun: [],
      createdWithin: '',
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
              className="flex flex-col gap-4"
            >
              {/* Created Within */}
              <div>
                <label className="text-sm font-medium mb-2">Created</label>
                <CustomSelectInput
                  name="createdWithin"
                  control={control}
                  options={timeRanges}
                  placeholder="Select a time range"
                />
              </div>

              {/* Status */}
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

              {/* Assigned To */}
              <div>
                <label className="text-sm font-medium">Assigned to</label>
                <CustomSelectInput
                  name="assignedToId"
                  control={control}
                  options={assigneeOptions}
                  placeholder={
                    membersLoading ? 'Loading members...' : 'Select Assignee'
                  }
                  disabled={membersLoading}
                />{' '}
              </div>

              {/* Created By */}
              <div>
                <label className="text-sm font-medium">Created By</label>
                <CustomSelectInput
                  name="createdById"
                  control={control}
                  options={assigneeOptions}
                  placeholder={
                    membersLoading ? 'Loading members...' : 'Select Creator'
                  }
                  disabled={membersLoading}
                />
              </div>

              {/* Type of Run */}
              <div>
                <label className="text-sm font-medium">Type of Run</label>
                <Controller
                  name="typeOfRun"
                  control={control}
                  render={({ field }) => (
                    <TagInput
                      className="mt-1"
                      value={Array.isArray(field.value) ? field.value : []}
                      onChange={field.onChange}
                      placeholder="Filter by type"
                      predefinedTags={TYPE_RUN}
                      allowMultiple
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
