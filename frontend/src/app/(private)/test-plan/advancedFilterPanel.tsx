'use client';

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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { TagInput } from '@/components/ui/tagInput';
import { PREDEFINED_TAGS } from '@/constant/commonConstent';
import { useProjectMembers } from '@/hooks/useProjectMembers';
import { X } from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import * as React from 'react';
import { Controller, FormProvider, useForm } from 'react-hook-form';

export interface FilterFormData {
  tags: string[];
  createdTime: string;
  createdBy: string;
  daysLeft: string;
  overdueDays: string;
}

interface AdvancedFilterPanelProps {
  trigger: React.ReactNode;
  onApplyFilter?: (filters: FilterFormData) => void;
}

export default function AdvancedFilterPanel({
  trigger,
  onApplyFilter,
}: AdvancedFilterPanelProps): React.ReactElement {
  const [isOpen, setIsOpen] = React.useState(false);
  const searchParams = useSearchParams();
  const { data: projectMembers, loading: membersLoading } = useProjectMembers();

  const methods = useForm<FilterFormData>({
    defaultValues: {
      tags: searchParams.get('tags')?.split(',').filter(Boolean) || [],
      createdTime: searchParams.get('createdTime') || '',
      createdBy: searchParams.get('createdBy') || '',
      daysLeft: searchParams.get('daysLeft') || '',
      overdueDays: searchParams.get('overdueDays') || '',
    },
  });
  const { control, handleSubmit, reset } = methods;

  const submitFilters = (data: FilterFormData) => {
    console.log('Filter data', data);

    const params = new URLSearchParams(window.location.search);

    if (data.tags.length > 0) {
      params.set('tags', data.tags.join(','));
    } else {
      params.delete('tags');
    }

    if (data.createdTime) {
      params.set('createdTime', data.createdTime);
    } else {
      params.delete('createdTime');
    }

    if (data.createdBy) {
      params.set('createdBy', data.createdBy);
    } else {
      params.delete('createdBy');
    }

    if (data.daysLeft) {
      params.set('daysLeft', data.daysLeft);
    } else {
      params.delete('daysLeft');
    }

    if (data.overdueDays) {
      params.set('overdueDays', data.overdueDays);
    } else {
      params.delete('overdueDays');
    }

    const newUrl = `${window.location.pathname}?${params.toString()}`;
    window.history.pushState({ path: newUrl }, '', newUrl);

    if (onApplyFilter) {
      onApplyFilter(data);
    }
    
    // Close the drawer
    setIsOpen(false);
  };

  const resetFilters = () => {
    reset({
      tags: [],
      createdTime: '',
      createdBy: '',
      daysLeft: '',
      overdueDays: '',
    });

    const newUrl = window.location.pathname;
    window.history.pushState({ path: newUrl }, '', newUrl);

    if (onApplyFilter) {
      onApplyFilter({
        tags: [],
        createdTime: '',
        createdBy: '',
        daysLeft: '',
        overdueDays: '',
      });
    }
    
    // Close the drawer
    setIsOpen(false);
  };

  return (
    <Drawer open={isOpen} onOpenChange={setIsOpen} direction="right">
      <DrawerTrigger asChild>
        <div onClick={() => setIsOpen(true)}>
          {trigger}
        </div>
      </DrawerTrigger>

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

        <FormProvider {...methods}>
          <div className="flex flex-col gap-4 p-4">
            <form
              id="filter-form"
              onSubmit={handleSubmit(submitFilters)}
              className="flex flex-col gap-4"
            >
              {/* Tags */}
              <div>
                <label className="text-sm font-medium">Tags</label>
                <Controller
                  name="tags"
                  control={control}
                  render={({ field }) => (
                    <TagInput
                      className="mt-1"
                      value={field.value}
                      onChange={field.onChange}
                      placeholder="Filter by Tags..."
                      predefinedTags={PREDEFINED_TAGS}
                    />
                  )}
                />
              </div>

              {/* Created Time */}
              <div>
                <label className="text-sm font-medium">Created Time</label>
                <Controller
                  name="createdTime"
                  control={control}
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className="mt-1 w-full">
                        <SelectValue placeholder="Select time range" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="today">Today</SelectItem>
                        <SelectItem value="week">This Week</SelectItem>
                        <SelectItem value="month">This Month</SelectItem>
                        <SelectItem value="year">This Year</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              {/* Created By */}
              <div>
                <label className="text-sm font-medium">Created By</label>
                <Controller
                  name="createdBy"
                  control={control}
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className="mt-1 w-full">
                        <SelectValue
                          placeholder={
                            membersLoading
                              ? 'Loading users...'
                              : 'Select creator'
                          }
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {membersLoading ? (
                          <SelectItem value="loading" disabled>
                            Loading project members...
                          </SelectItem>
                        ) : (
                          <>
                            <SelectItem value="current-user">Assigned to me</SelectItem>
                            {projectMembers.map((member) => (
                              <SelectItem key={member._id} value={member._id || 'unknown'}>
                                {member.name || 'Unknown User'}
                              </SelectItem>
                            ))}
                          </>
                        )}
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              {/* Days Left */}
              <div>
                <label className="text-sm font-medium">Days Left</label>
                <Controller
                  name="daysLeft"
                  control={control}
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className="mt-1 w-full">
                        <SelectValue placeholder="Select days remaining" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 day</SelectItem>
                        <SelectItem value="3">Less than 3 days</SelectItem>
                        <SelectItem value="7">Less than 7 days</SelectItem>
                        <SelectItem value="14">Less than 14 days</SelectItem>
                        <SelectItem value="30">Less than 30 days</SelectItem>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>

              {/* Overdue Days */}
              <div>
                <label className="text-sm font-medium">Overdue Days</label>
                <Controller
                  name="overdueDays"
                  control={control}
                  render={({ field }) => (
                    <Select value={field.value} onValueChange={field.onChange}>
                      <SelectTrigger className="mt-1 w-full">
                        <SelectValue placeholder="Select overdue days" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="0">Not overdue</SelectItem>
                        <SelectItem value="1">1 day overdue</SelectItem>
                        <SelectItem value="3">3 days overdue</SelectItem>
                        <SelectItem value="7">7 days overdue</SelectItem>
                        <SelectItem value="14">14+ days overdue</SelectItem>
                      </SelectContent>
                    </Select>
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
