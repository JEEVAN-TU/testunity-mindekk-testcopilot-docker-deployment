'use client';

import { ListFilter, X, XIcon } from 'lucide-react';
import * as React from 'react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
} from '@/components/ui/drawer';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// Define filter state interface
export interface FilterState {
  assignedToId: string;
  priority: string;
  typeOfTestCase: string;
  status: string;
  createdWithin: string;
  testSuiteId: string;
}

interface TestCaseFilterProps {
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
  filters: FilterState;
  setFilters: React.Dispatch<React.SetStateAction<FilterState>>;
  onApplyFilters: () => void;
  onResetFilters: () => void;
  testSuites?: TestSuite[];
  users?: User[];
}

interface User {
  _id: string;
  name: string;
}

interface TestSuite {
  _id: string;
  title: string;
}

export function TestCaseFilter({
  isOpen,
  onOpenChange,
  filters,
  setFilters,
  onApplyFilters,
  onResetFilters,
  testSuites = [],
  users = [],
}: TestCaseFilterProps) {
  // Using props for testSuites and users instead of fetching them

  return (
    <Drawer open={isOpen} onOpenChange={onOpenChange} direction="right">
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
          <form id="filter-form" className="flex flex-col gap-4">
            {/* Test Suite Filter */}
            <div>
              <label className="text-sm font-medium">Test Suite</label>
              <Select
                value={filters.testSuiteId}
                onValueChange={(value) =>
                  setFilters((prev) => ({ ...prev, testSuiteId: value }))
                }
              >
                <SelectTrigger className="mt-1 w-full">
                  <SelectValue placeholder="Select a test suite" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Test Suites</SelectItem>
                  {testSuites.map((suite) => (
                    <SelectItem key={suite._id} value={suite._id}>
                      {suite.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Status Filter */}
            <div>
              <label className="text-sm font-medium">Status</label>
              <Select
                value={filters.status}
                onValueChange={(value) =>
                  setFilters((prev) => ({ ...prev, status: value }))
                }
              >
                <SelectTrigger className="mt-1 w-full">
                  <SelectValue placeholder="Select status" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Statuses</SelectItem>
                  <SelectItem value="passed">Passed</SelectItem>
                  <SelectItem value="failed">Failed</SelectItem>
                  <SelectItem value="pending">Pending</SelectItem>
                  <SelectItem value="blocked">Blocked</SelectItem>
                  <SelectItem value="toDo">To Do</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Assigned To Filter */}
            <div>
              <label className="text-sm font-medium">Created by</label>
              <Select
                value={filters.assignedToId}
                onValueChange={(value) =>
                  setFilters((prev) => ({ ...prev, assignedToId: value }))
                }
              >
                <SelectTrigger className="mt-1 w-full">
                  <SelectValue placeholder="Select user" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Users</SelectItem>
                  {users.map((user) => (
                    <SelectItem key={user._id} value={user._id}>
                      {user.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Priority Filter */}
            <div>
              <label className="text-sm font-medium">Priority</label>
              <Select
                value={filters.priority}
                onValueChange={(value) =>
                  setFilters((prev) => ({ ...prev, priority: value }))
                }
              >
                <SelectTrigger className="mt-1 w-full">
                  <SelectValue placeholder="Select priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Priorities</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="medium">Medium</SelectItem>
                  <SelectItem value="low">Low</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Type of Test Case Filter */}
            {/* <div>
              <label className="text-sm font-medium">Type of Test Case</label>
              <Select
                value={filters.typeOfTestCase}
                onValueChange={(value) =>
                  setFilters((prev) => ({ ...prev, typeOfTestCase: value }))
                }
              >
                <SelectTrigger className="mt-1 w-full">
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Types</SelectItem>
                  <SelectItem value="functional">Functional</SelectItem>
                  <SelectItem value="performance">Performance</SelectItem>
                  <SelectItem value="security">Security</SelectItem>
                  <SelectItem value="usability">Usability</SelectItem>
                  <SelectItem value="regression">Regression</SelectItem>
                  <SelectItem value="integration">Integration</SelectItem>
                  <SelectItem value="reduce">Reduce</SelectItem>
                </SelectContent>
              </Select>
            </div> */}

            {/* Created Within Filter */}
            <div>
              <label className="text-sm font-medium">Created Within</label>
              <Select
                value={filters.createdWithin}
                onValueChange={(value) =>
                  setFilters((prev) => ({ ...prev, createdWithin: value }))
                }
              >
                <SelectTrigger className="mt-1 w-full">
                  <SelectValue placeholder="Select time period" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Any Time</SelectItem>
                  <SelectItem value="today">Today</SelectItem>
                  <SelectItem value="yesterday">Yesterday</SelectItem>
                  <SelectItem value="last7days">Last 7 Days</SelectItem>
                  <SelectItem value="last30days">Last 30 Days</SelectItem>
                  <SelectItem value="thisMonth">This Month</SelectItem>
                  <SelectItem value="lastMonth">Last Month</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </form>
        </div>

        <DrawerFooter className="flex flex-row justify-between gap-2 px-4">
          <DrawerClose asChild>
            <Button
              variant="outline"
              type="button"
              className="flex-1"
              onClick={() => {
                // First reset the filters
                onResetFilters();
              }}
            >
              Reset
            </Button>
          </DrawerClose>
          <Button
            variant="secondary"
            type="button"
            className="flex-1"
            onClick={() => {
              onApplyFilters();
              document
                .querySelector('.drawer-close')
                ?.dispatchEvent(new MouseEvent('click'));
            }}
          >
            Apply
          </Button>
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
}

// Component to display active filters
export function ActiveFilters({
  filters,
  testSuites,
  users,
  onRemoveFilter,
  onClearAll,
}: {
  filters: FilterState;
  testSuites: { _id: string; title: string }[];
  users: { _id: string; name: string }[];
  onRemoveFilter: (key: keyof FilterState) => void;
  onClearAll: () => void;
}) {
  const hasActiveFilters = Object.values(filters).some(
    (value) => value !== 'all'
  );

  if (!hasActiveFilters) return null;

  return (
    <div className="mx-4 mb-2 flex flex-wrap gap-2">
      {filters.testSuiteId !== 'all' &&
        testSuites.find((s) => s._id === filters.testSuiteId) && (
          <Badge variant="secondary" className="flex items-center gap-1">
            <span>
              Test Suite:{' '}
              {testSuites.find((s) => s._id === filters.testSuiteId)?.title}
            </span>
            <XIcon
              className="h-3 w-3 cursor-pointer"
              onClick={() => onRemoveFilter('testSuiteId')}
            />
          </Badge>
        )}

      {filters.status !== 'all' && (
        <Badge variant="secondary" className="flex items-center gap-1">
          <span>
            Status:{' '}
            {filters.status.charAt(0).toUpperCase() + filters.status.slice(1)}
          </span>
          <XIcon
            className="h-3 w-3 cursor-pointer"
            onClick={() => onRemoveFilter('status')}
          />
        </Badge>
      )}

      {filters.assignedToId !== 'all' &&
        users.find((u) => u._id === filters.assignedToId) && (
          <Badge variant="secondary" className="flex items-center gap-1">
            <span>
              Assigned To:{' '}
              {users.find((u) => u._id === filters.assignedToId)?.name}
            </span>
            <XIcon
              className="h-3 w-3 cursor-pointer"
              onClick={() => onRemoveFilter('assignedToId')}
            />
          </Badge>
        )}

      {filters.priority !== 'all' && (
        <Badge variant="secondary" className="flex items-center gap-1">
          <span>
            Priority:{' '}
            {filters.priority.charAt(0).toUpperCase() +
              filters.priority.slice(1)}
          </span>
          <XIcon
            className="h-3 w-3 cursor-pointer"
            onClick={() => onRemoveFilter('priority')}
          />
        </Badge>
      )}

      {filters.typeOfTestCase !== 'all' && (
        <Badge variant="secondary" className="flex items-center gap-1">
          <span>
            Type:{' '}
            {filters.typeOfTestCase.charAt(0).toUpperCase() +
              filters.typeOfTestCase.slice(1)}
          </span>
          <XIcon
            className="h-3 w-3 cursor-pointer"
            onClick={() => onRemoveFilter('typeOfTestCase')}
          />
        </Badge>
      )}

      {filters.createdWithin !== 'all' && (
        <Badge variant="secondary" className="flex items-center gap-1">
          <span>
            Created: {filters.createdWithin.replace(/([A-Z])/g, ' $1').trim()}
          </span>
          <XIcon
            className="h-3 w-3 cursor-pointer"
            onClick={() => onRemoveFilter('createdWithin')}
          />
        </Badge>
      )}

      <Button
        variant="ghost"
        size="sm"
        className="h-6 px-2 text-xs"
        onClick={onClearAll}
      >
        Clear All
      </Button>
    </div>
  );
}

// Filter button component
export function FilterButton({
  onClick,
  hasFilters,
  // filterCount
}: {
  onClick: () => void;
  hasFilters: boolean;
  filterCount?: number;
}) {
  return (
    <Button
      variant="outline"
      onClick={onClick}
      className="h-10 flex items-center gap-1 text-sm leading-5 font-semibold px-3"
    >
      <ListFilter className="h-4 w-4" />
      {/* <span>Filters</span> */}
      {hasFilters && (
        <Badge className="ml-1 bg-purple-100 text-purple-700">Active</Badge>
      )}
    </Button>
  );
}
