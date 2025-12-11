/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import {
  ColumnDef,
  ColumnFiltersState,
  SortingState,
  VisibilityState,
  flexRender,
  getCoreRowModel,
  getFacetedRowModel,
  getFacetedUniqueValues,
  getFilteredRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  Copy,
  Edit,
  MoreHorizontalIcon,
  Search,
  Trash2,
} from 'lucide-react';
import { useSearchParams } from 'next/navigation';
import * as React from 'react';
import { z } from 'zod';

import { DeleteDialog } from '@/components/custom/deleteDialog';
import ActionDropdown from '@/components/ui/ActionDropdown';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { openApiRequest } from '@/utils/api-resolver/api';
import { getUserId } from '@/utils/userUtils';
import Link from 'next/link';
import { toast } from 'sonner';
import {
  ApiResponse,
  TestRun,
  defaultTestRunItem,
  testRunSchema,
} from './testRunTypes';

import { CustomTabs } from '@/components/custom/customTabs';
import Loader from '@/components/custom/loder';
import { InputWithIcons } from '@/components/ui/Input-with-Icons';
import { isCurrentUserProjectAdmin } from '@/utils/permissions';
import { Filter } from 'lucide-react';
import CreateTestRunForm, { FormValues } from './createTestRunForm';
import { formatTestSuitesForEdit } from './helper';
import TestRunAdvancedFilterPanel, {
  FilterFormData,
} from './testRunAdvancedFilterPanel';

interface DeleteTestRunResponse {
  message: string;
}

interface TestRunTableProps {
  refreshTrigger?: boolean;
}

const columns = (
  setOpenDeleteModal: React.Dispatch<React.SetStateAction<boolean>>,
  setRowSelection: React.Dispatch<React.SetStateAction<TestRun>>,
  setEditTestRunModal: React.Dispatch<React.SetStateAction<boolean>>,
  handleCloneTestRun: (testRun: TestRun) => void
): ColumnDef<z.infer<typeof testRunSchema>>[] => {
  return [
    {
      id: 'select',
      header: ({ table }) => (
        <Checkbox
          checked={
            table.getIsAllPageRowsSelected() ||
            (table.getIsSomePageRowsSelected() && 'indeterminate')
          }
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
          aria-label="Select all"
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
        />
      ),
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: 'id',
      header: 'ID',
      cell: ({ row }) => (
        <span className="text-sm font-medium text-gray-900 font-mono">
          {row.original.testRunId}
        </span>
      ),
    },
    {
      accessorKey: 'title',
      header: 'Title',
      cell: ({ row }) => (
        <div className="flex max-w-[250px] flex-col space-y-1">
          <Link
            href={`/test-run/${row.original._id}`}
            className="font-medium text-sm leading-tight text-gray-900 hover:text-[#5A3EA1] hover:underline transition-colors"
          >
            {row.original.title}
          </Link>
          <span className="text-xs text-gray-500 line-clamp-2 leading-relaxed">
            {row.original.description}
          </span>
        </div>
      ),
    },
    {
      accessorKey: 'testPlanId',
      header: 'Test Plan',
      cell: ({ row }) => (
        <div className="flex max-w-[200px] flex-col space-y-1">
          <span className="text-sm font-medium text-gray-900">
            {row.original.testPlanId?.testPlanId || 'N/A'}
          </span>
          <span className="text-xs text-gray-500 line-clamp-2 leading-relaxed">
            {row.original.testPlanId?.title || 'No test plan assigned'}
          </span>
        </div>
      ),
    },
    {
      accessorKey: 'typeOfRun',
      header: 'Type of Run',
      cell: ({ row }) => {
        // Safely get typeOfRun as an array and clean the values
        const typeOfRun = Array.isArray(row.original.typeOfRun)
          ? [...row.original.typeOfRun]
          : row.original.typeOfRun
            ? [row.original.typeOfRun]
            : [];

        // Process and clean the type values
        const validTypes = typeOfRun
          .filter(Boolean)
          .map((type: any) =>
            typeof type === 'string' ? type.trim() : String(type)
          )
          .filter((type) => type.length > 0);

        return (
          <div className="flex flex-wrap gap-1">
            {validTypes.length > 0 ? (
              validTypes.map((type: string) => (
                <span
                  key={type}
                  className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-100 text-indigo-800"
                  title={`Test Run Type: ${type}`}
                >
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </span>
              ))
            ) : (
              <span
                className="text-sm text-gray-500 italic"
                title="No type specified"
              >
                Not specified
              </span>
            )}
          </div>
        );
      },
    },
    {
      accessorKey: 'TotalNumberOfTest',
      header: 'Total Tests',
      cell: ({ row }) => (
        <span className="text-sm font-medium text-gray-900">
          {row.original.testCaseCount}
        </span>
      ),
    },
    {
      accessorKey: 'Assign To',
      header: 'Assign To',
      cell: ({ row }) => (
        <span className="text-sm text-gray-700">
          {row.original.createdBy.name}
        </span>
      ),
    },
    {
      accessorKey: 'progress',
      header: 'Progress',
      cell: ({ row }) => {
        return (
          <div className="w-full max-w-[120px] space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-gray-600">
                {row.original.progress}%
              </span>
            </div>
            <div className="relative h-2 w-full overflow-hidden rounded-full bg-gray-200">
              <div
                className="h-full bg-gradient-to-r from-[#7F56D9] to-[#9F7AEA] transition-all duration-300 ease-in-out"
                style={{ width: `${row.original.progress}%` }}
              />
            </div>
          </div>
        );
      },
    },
    {
      id: 'actions',
      header: '',
      cell: ({ row }) => {
        const items = [
          {
            label: 'Clone Run',
            icon: <Copy className="text-muted-foreground" />,
            onClick: () => {
              handleCloneTestRun(row.original as TestRun);
            },
          },
          {
            label: 'Edit Test Run',
            icon: <Edit className="text-muted-foreground" />,
            onClick: () => {
              setEditTestRunModal(true);
              setRowSelection(row.original as TestRun);
            },
          },
          {
            label: 'Delete',
            icon: <Trash2 className="text-muted-foreground" />,
            onClick: () => {
              setOpenDeleteModal(true);
              setRowSelection(row.original as TestRun);
            },
          },
        ];

        return (
          <ActionDropdown items={items} triggerIcon={<MoreHorizontalIcon />} />
        );
      },
    },
  ];
};

export default function TestRunTable({ refreshTrigger }: TestRunTableProps) {
  const [data, setData] = React.useState<TestRun[]>([]);
  const [rowSelection, setRowSelection] =
    React.useState<TestRun>(defaultTestRunItem);
  const [tableRowSelection, setTableRowSelection] = React.useState({});
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({});
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    []
  );
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [pagination, setPagination] = React.useState({
    pageIndex: 0,
    pageSize: 10,
  });
  // Add state for API pagination data
  const [apiPagination, setApiPagination] = React.useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
  });
  const [openDeleteModal, setOpenDeleteModal] = React.useState(false);
  const [activeFilters, setActiveFilters] =
    React.useState<FilterFormData | null>(null);
  const [isFilterActive, setIsFilterActive] = React.useState(false);
  const [searchValue, setSearchValue] = React.useState<string>('');
  const [isLoading, setIsLoading] = React.useState(true); // Start with loading state
  const [isSearching, setIsSearching] = React.useState(false); // Add state for search loading indicator
  const [currentTab, setCurrentTab] = React.useState<string>('');
  // Single abort controller to manage API requests
  const abortControllerRef = React.useRef<AbortController | null>(null);
  const searchParams = useSearchParams();
  const [openEditTestRunModal, setEditTestRunModal] =
    React.useState<boolean>(false);
  const [EditTestRundata, setEditTestRunData] = React.useState<FormValues>();

  React.useEffect(() => {
    const checkAdminPermission = async () => {
      try {
        await isCurrentUserProjectAdmin();
        // Removed unused state variables
      } catch (error) {
        console.error('Error checking admin permissions:', error);
      }
    };

    checkAdminPermission();
  }, []);

  const debounce = <T extends (...args: any[]) => any>(
    func: T,
    delay: number
  ) => {
    let timeoutId: NodeJS.Timeout;

    return (...args: Parameters<T>) => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        func(...args);
      }, delay);
    };
  };

  // Check if URL has filter parameters on client side
  React.useEffect(() => {
    setIsFilterActive(window.location.search !== '');
  }, []);

  const buildApiUrl = React.useCallback(
    (
      filters?: FilterFormData,
      search?: string,
      tabState?: string,
      page: number = 1,
      limit: number = 10
    ) => {
      const hasFilters =
        filters &&
        Object.values(filters).some((val) =>
          Array.isArray(val) ? val.length > 0 : Boolean(val)
        );

      const hasSearch = search && search.trim() !== '';

      let url = `api/v1/testRun/getTestRun?page=${page}&limit=${limit}`;

      if (hasSearch) {
        url += `&search=${encodeURIComponent(search.trim())}`;
      }

      if (tabState) {
        url += `&state=${tabState}`;
      }

      if (!filters || !hasFilters) return url;
      if (filters.status && filters.status.length > 0) {
        // Send each status as a separate parameter
        filters.status.forEach((status) => {
          url += `&status=${encodeURIComponent(status)}`;
        });
      }

      if (filters.typeOfRun && filters.typeOfRun.length > 0) {
        url += `&typeOfRun=${filters.typeOfRun.join(',')}`;
      }

      if (filters.assignedToId) {
        url += `&assignedToId=${filters.assignedToId}`;
      }

      if (filters.createdById) {
        url += `&createdById=${filters.createdById}`;
      }

      if (filters.createdWithin) {
        url += `&createdWithin=${filters.createdWithin}`;
      }

      return url;
    },
    []
  );

  const getFiltersFromUrl = React.useCallback((): FilterFormData | null => {
    if (!searchParams.toString()) return null;

    return {
      // Update this part to handle status as an array
      status: searchParams.get('status')?.split(',').filter(Boolean) || [],
      typeOfRun:
        searchParams.get('typeOfRun')?.split(',').filter(Boolean) || [],
      assignedToId: searchParams.get('assignedToId') || '',
      createdById: searchParams.get('createdById') || '',
      createdWithin: searchParams.get('createdWithin') || '',
    };
  }, [searchParams]);

  const handleApplyFilter = (filters: FilterFormData) => {
    console.log('Applying filters');
    setActiveFilters(filters);

    const hasActiveFilters = Object.values(filters).some((val) =>
      Array.isArray(val) ? val.length > 0 : Boolean(val)
    );

    setIsFilterActive(hasActiveFilters);

    // Clear table selection when applying filters
    setTableRowSelection({});

    // Reset API pagination when applying filters
    setApiPagination({
      currentPage: 1,
      totalPages: 1,
      totalItems: 0,
    });

    // Cancel any in-progress API requests
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Create a new abort controller for this request
    abortControllerRef.current = new AbortController();

    // Fetch data with filters (always start from page 1)
    getTestPlanList(
      filters,
      searchValue,
      currentTab,
      false,
      abortControllerRef.current!.signal,
      1, // Reset to page 1 when applying filters
      pagination.pageSize
    );
  };

  const getTestPlanList = React.useCallback(
    async (
      filters?: FilterFormData,
      search?: string,
      tabStatus?: string,
      isTabChange: boolean = false,
      abortSignal?: AbortSignal,
      page?: number,
      limit?: number
    ) => {
      // Generate a unique request ID for this call
      const requestId = Date.now();

      // Cancel any pending requests
      if (abortControllerRef.current) {
        abortControllerRef.current.abort('New request started');
      }

      // Create a new AbortController for this request
      abortControllerRef.current = new AbortController();
      const signal = abortControllerRef.current.signal;

      // If an abort signal was provided, listen to it
      if (abortSignal) {
        abortSignal.addEventListener('abort', () => {
          if (!signal.aborted) {
            abortControllerRef.current?.abort(abortSignal.reason);
          }
        });
      }

      const urlFilters = getFiltersFromUrl();
      const filtersToUse = filters || urlFilters || undefined;
      const searchToUse = search !== undefined ? search : searchValue;
      const statusToUse = tabStatus !== undefined ? tabStatus : currentTab;
      const pageToUse = page !== undefined ? page : apiPagination.currentPage;
      const limitToUse = limit !== undefined ? limit : pagination.pageSize;

      // Only clear data if this is a new search or filter, not for pagination
      if (!isTabChange && !page && !limit) {
        setData([]);
      }

      try {
        setIsLoading(true);

        const apiUrl = buildApiUrl(
          filtersToUse,
          searchToUse,
          statusToUse,
          pageToUse,
          limitToUse
        );

        const response = await openApiRequest<ApiResponse>({
          method: 'get',
          url: apiUrl,
          headers: { 'Content-Type': 'application/json' },
          signal: signal,
        });

        // Check if this response is still relevant
        if (signal.aborted) {
          console.log(`Request ${requestId} was aborted, ignoring response`);
          return;
        }

        if (response?.status === 200 && response?.data) {
          setData((prevData) => {
            const newData =
              pageToUse > 1
                ? [...prevData, ...response.data.data]
                : response.data.data;

            // Debug log the data being set
            console.log('Setting test runs data:', {
              prevDataLength: prevData.length,
              newDataLength: newData.length,
              firstItem: newData[0]
                ? {
                    id: newData[0]._id,
                    title: newData[0].title,
                    typeOfRun: newData[0].typeOfRun,
                  }
                : null,
            });

            return newData;
          });

          setApiPagination({
            currentPage: response.data.currentPage,
            totalPages: response.data.totalPages,
            totalItems: response.data.total,
          });

          setPagination({
            pageIndex: response.data.currentPage - 1,
            pageSize: limitToUse,
          });

          console.log(
            `[${requestId}] Fetched ${response.data.data.length} items for tab: ${statusToUse || 'All Runs'}, page ${response.data.currentPage} of ${response.data.totalPages}`
          );
        } else {
          throw new Error(
            response?.data?.message || 'Failed to fetch test plans'
          );
        }
      } catch (error: any) {
        // Ignore aborted requests
        if (
          error.name === 'AbortError' ||
          error.message?.includes('canceled')
        ) {
          console.log(`[${requestId}] Request was aborted`);
          return;
        }
        // Check if this is an abort error (user switched tabs)
        if (error instanceof DOMException && error.name === 'AbortError') {
          console.log('Request was aborted due to tab switch');
          return;
        }

        // Handle authentication errors
        if (
          error?.response?.status === 401 ||
          error?.response?.status === 403
        ) {
          // The error will be handled by the API interceptor
          console.error('Authentication error:', error.message);
          return;
        }

        // Handle other errors
        console.error('Error fetching test runs:', error);

        // Only show toast for non-authentication errors
        if (
          error?.response?.status !== 401 &&
          error?.response?.status !== 403
        ) {
          toast.error(
            error?.response?.data?.message || 'Failed to fetch test runs'
          );
        }
      } finally {
        setIsLoading(false);
        setIsSearching(false); // Reset searching state when API call completes
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [buildApiUrl, getFiltersFromUrl, setIsSearching, refreshTrigger]
  );

  // Initial data fetch when component mounts or tab changes
  React.useEffect(() => {
    // Set loading state to true immediately when component mounts or dependencies change
    setIsLoading(true);

    // Cancel any in-progress API requests
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Create a new abort controller for this request
    abortControllerRef.current = new AbortController();

    // Initial data fetch
    getTestPlanList(
      undefined,
      searchValue,
      currentTab,
      false,
      abortControllerRef.current!.signal,
      1, // Start with page 1
      pagination.pageSize
    );

    // Cleanup function to abort any pending requests when component unmounts or dependencies change
    return () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [
    getTestPlanList,
    currentTab,
    searchValue,
    pagination.pageSize,
    refreshTrigger,
  ]);

  // Effect to update edit form when row selection changes
  React.useEffect(() => {
    if (rowSelection?._id) {
      const editTestSuite = formatTestSuitesForEdit(rowSelection.testSuites);
      setEditTestRunData({
        testRunId: rowSelection._id,
        title: rowSelection?.title,
        description: rowSelection?.description,
        tags: rowSelection.tags,
        state: [rowSelection.state],
        configurations: rowSelection.configurations,
        assignTo: rowSelection?.assignedTo?._id
          ? [rowSelection.assignedTo._id]
          : [],
        bugTrackingTool: [rowSelection.bugTrackingTool],
        testSuites: editTestSuite,
        assignToTestPlanId: rowSelection?.testPlanId?._id,
        typeOfRun: rowSelection.typeOfRun || [],
        operatingSystem: [],
        browser: [],
      });
    }
  }, [rowSelection]);

  React.useEffect(() => {
    const handleUrlChange = () => {
      const urlFilters = getFiltersFromUrl();
      if (urlFilters) {
        setActiveFilters(urlFilters);
        // Reset pagination when URL changes
        setApiPagination({
          currentPage: 1,
          totalPages: 1,
          totalItems: 0,
        });
        getTestPlanList(
          urlFilters,
          undefined,
          undefined,
          false,
          undefined,
          1,
          pagination.pageSize
        );
      }
    };

    window.addEventListener('popstate', handleUrlChange);

    return () => {
      window.removeEventListener('popstate', handleUrlChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDelete = async () => {
    try {
      // First, optimistically remove the item from the UI for immediate feedback
      const deletedItemId = rowSelection?._id;

      // Create a temporary copy of the data without the deleted item
      const updatedData = data.filter((item) => item._id !== deletedItemId);

      // Update the UI immediately (optimistic update)
      setData(updatedData);

      // Close the modal right away for better UX
      setOpenDeleteModal(false);

      // Show a loading toast
      const loadingToast = toast.loading('Deleting test run...');

      // Then make the API call
      const response = await openApiRequest<DeleteTestRunResponse>({
        method: 'delete',
        url: `/api/v1/testRun/deleteTestRun/${deletedItemId}`,
        headers: { 'Content-Type': 'application/json' },
      });

      // Dismiss the loading toast
      toast.dismiss(loadingToast);

      if (response?.status === 200 && response?.data.message) {
        // Success - the item is already removed from the UI
        toast.success('Test run deleted successfully');

        // Clear any table selection
        setTableRowSelection({});

        // Refetch data from API to pull in items from subsequent pages
        // This ensures the rows-per-page count is maintained after deletion
        const filters = activeFilters === null ? undefined : activeFilters;
        getTestPlanList(
          filters,
          searchValue,
          currentTab,
          false,
          undefined,
          1, // Reset to page 1 to get fresh data
          pagination.pageSize
        );
      } else {
        // If the deletion failed, revert the optimistic update
        toast.error('Failed to delete Test Run');
        // Restore the deleted item in the local state
        setData((prevData) => {
          // Check if the item is already in the array to avoid duplicates
          const itemExists = prevData.some(
            (item) => item._id === rowSelection._id
          );
          if (!itemExists) {
            return [...prevData, rowSelection];
          }
          return prevData;
        });
      }
    } catch (error) {
      console.error('Error deleting test run:', error);
      toast.error('An error occurred while deleting the test run');
      // Restore the deleted item in the local state
      setData((prevData) => {
        // Check if the item is already in the array to avoid duplicates
        const itemExists = prevData.some(
          (item) => item._id === rowSelection._id
        );
        if (!itemExists) {
          return [...prevData, rowSelection];
        }
        return prevData;
      });
    }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const debouncedSearch = React.useCallback(
    debounce((value: string) => {
      const filters = activeFilters === null ? undefined : activeFilters;

      // Set loading state to true immediately
      setIsLoading(true);

      // Clear the table selection when searching
      setTableRowSelection({});

      // Reset API pagination when searching
      setApiPagination({
        currentPage: 1,
        totalPages: 1,
        totalItems: 0,
      });

      // Cancel any in-progress API requests
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      // Create a new abort controller for this request
      abortControllerRef.current = new AbortController();

      // Use the search value or empty string if trimmed value is empty
      const searchValue = value.trim() ? value : '';
      getTestPlanList(
        filters,
        searchValue,
        currentTab,
        false,
        abortControllerRef.current!.signal,
        1, // Always start from page 1 when searching
        pagination.pageSize
      );
    }, 500),
    [activeFilters, getTestPlanList, currentTab]
  );

  const handleSearch = (value: string) => {
    setSearchValue(value);
    setIsSearching(true); // Set searching state to true when search starts
    debouncedSearch(value);
  };

  const handleTestRunSuccess = React.useCallback(
    (testRun: any, isEdit: boolean = false) => {
      // For create operations, add optimistic update
      if (testRun && !isEdit) {
        // This is a create operation - add the new item optimistically
        const optimisticTestRun = {
          ...testRun,
          _id: testRun._id || `temp-${Date.now()}`,
          testRunId: testRun.testRunId || `TR-${Date.now()}`,
          createdBy: testRun.createdBy || { name: 'You' },
          testSuites: testRun.testSuites || [],
          // Add a temporary flag to identify optimistic updates
          __isOptimistic: true,
        };

        // Add the new test run to the beginning of the data array for immediate feedback
        setData((prevData) => [optimisticTestRun, ...prevData]);

        // Show a success toast
        toast.success('Test run created! Refreshing table...', {
          duration: 2000,
        });
      } else if (isEdit) {
        // For edit operations, show success toast
        toast.success('Test run updated! Refreshing table...', {
          duration: 2000,
        });
      }

      // Then refresh the table data to get the real updated data
      // Cancel any in-progress API requests
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      // Create a new abort controller for this request
      abortControllerRef.current = new AbortController();
      const currentController = abortControllerRef.current;

      // Small delay to let users see the optimistic update
      setTimeout(
        () => {
          // Refresh data while maintaining current filters and page
          getTestPlanList(
            activeFilters || undefined,
            searchValue,
            currentTab,
            false,
            currentController.signal,
            1, // Reset to page 1 to ensure new item is visible
            pagination.pageSize
          );
        },
        isEdit ? 100 : 500
      ); // Shorter delay for edits, longer for creates to show optimistic update
    },
    [
      getTestPlanList,
      activeFilters,
      searchValue,
      currentTab,
      pagination.pageSize,
    ]
  );

  // Function to handle cloning a test run
  const handleCloneTestRun = React.useCallback(
    async (testRunToClone: TestRun) => {
      try {
        // Show loading toast
        const loadingToast = toast.loading('Cloning test run...');

        // Get current user ID
        const userId = getUserId();

        // Create the clone payload (matching the API format from createTestRunForm)
        const clonePayload = {
          title: `Copy of ${testRunToClone.title}`,
          description: testRunToClone.description || '',
          tag: testRunToClone.tags || [],
          testSuites:
            testRunToClone.testSuites?.map((suite) => ({
              testSuiteId: suite.suiteId._id,
              selectedTestCaseIds:
                suite.testCases?.map((testCase) => testCase.testCaseId) || [],
            })) || [],
          configurations: testRunToClone.configurations || [],
          bugTrackingTool: testRunToClone.bugTrackingTool || '',
          state: testRunToClone.state || 'active',
          assignedTo: userId, // Assign to current user
          createdBy: userId,
          status: 'new',
        };

        // Make API call to create the cloned test run
        const response = await openApiRequest<any>({
          method: 'post',
          url: '/api/v1/testRun/createTestRun',
          headers: { 'Content-Type': 'application/json' },
          data: clonePayload,
        });

        // Dismiss loading toast
        toast.dismiss(loadingToast);

        if (response?.status === 200 || response?.status === 201) {
          // Success - handle the cloned test run
          toast.success('Test run cloned successfully!');

          // Call handleTestRunSuccess to update the table with the new cloned test run
          handleTestRunSuccess(response.data, false);
        } else {
          toast.error('Failed to clone test run');
          console.error('Clone API error:', response);
        }
      } catch (error) {
        console.error('Error cloning test run:', error);
        toast.error('An error occurred while cloning the test run');
      }
    },
    [handleTestRunSuccess]
  );

  // Initialize the table after all callback functions are defined
  const table = useReactTable({
    data,
    columns: columns(
      setOpenDeleteModal,
      setRowSelection,
      setEditTestRunModal,
      handleCloneTestRun
    ),
    state: {
      sorting,
      columnVisibility,
      rowSelection: tableRowSelection,
      columnFilters,
      // We're still tracking pagination state but not using the built-in pagination model
      pagination: {
        pageIndex: apiPagination.currentPage - 1, // Convert 1-based to 0-based
        pageSize: pagination.pageSize,
      },
    },
    getRowId: (row) => row._id,
    onRowSelectionChange: setTableRowSelection,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    // We're handling pagination manually through API calls
    // so we don't need the table to handle pagination changes
    // onPaginationChange: setPagination,
    manualPagination: true, // Tell the table we're handling pagination manually
    pageCount: apiPagination.totalPages, // Set the total number of pages
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    // Don't use the built-in pagination model since we're handling it through the API
    // getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
  });

  const handleTabChange = (val: string) => {
    console.log('Tab changed to:', val);

    // Set loading state to true immediately
    setIsLoading(true);

    // Clear existing data to show loader
    setData([]);

    // Cancel any in-progress API requests
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
    }

    // Create a new abort controller for this request
    abortControllerRef.current = new AbortController();

    // Update current tab immediately
    setCurrentTab(val);

    // Reset API pagination when changing tabs
    setApiPagination({
      currentPage: 1,
      totalPages: 1,
      totalItems: 0,
    });

    // Reset table pagination when changing tabs
    setPagination({
      pageIndex: 0,
      pageSize: pagination.pageSize, // Keep the current page size
    });

    // Clear existing data before fetching new data
    setData([]);
    setTableRowSelection({});

    // Fetch test plans with the new tab status (always start from page 1)
    getTestPlanList(
      activeFilters || undefined,
      searchValue,
      val,
      true,
      abortControllerRef.current!.signal,
      1, // Reset to page 1
      pagination.pageSize // Keep current page size
    );
  };

  return (
    <div className="space-y-4 pt-4 h-full flex flex-col">
      <CustomTabs
        options={[
          { label: 'Active Run', value: 'active' },
          { label: 'Closed Runs', value: 'closed' },
        ]}
        defaultValue={currentTab || 'active'}
        onTabChange={handleTabChange}
      />

      <div className="flex w-full items-center gap-2.5 px-4 flex-shrink-0">
        <div className="flex-grow">
          <InputWithIcons
            className="h-10 w-full bg-white"
            placeholder="Search Test case by title|ID"
            leftIcon={<Search className="h-4 w-4 text-gray-400" />}
            rightIcon={
              isSearching ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-500 border-t-transparent" />
              ) : null
            }
            value={searchValue}
            onChangeValue={handleSearch}
          />
        </div>
        <TestRunAdvancedFilterPanel
          trigger={
            <Button
              variant="outline"
              size="lg"
              className="flex items-center gap-1 text-sm leading-5 font-semibold"
            >
              <Filter className="h-4 w-4" />
              <span>Filters</span>
              {isFilterActive && (
                <Badge className="ml-1 bg-purple-100 text-purple-700">
                  Active
                </Badge>
              )}
            </Button>
          }
          onApplyFilter={handleApplyFilter}
        />
      </div>
      <div className="mx-4 rounded-md border bg-white shadow-sm flex-1 flex flex-col overflow-hidden">
        <div className="relative flex h-full max-h-[calc(100vh-245px)] min-h-[545px] flex-col overflow-hidden">
          {/* Loading State - Always on top with higher z-index */}
          {isLoading && (
            <div className="absolute inset-0 z-[9999] bg-white/90 backdrop-blur-sm flex items-center justify-center">
              <Loader size="small" />
            </div>
          )}

          {/* Table Container with Proper Scrolling */}
          <div className="flex-1 overflow-auto custom-scrollbar">
            <Table className="relative w-full min-w-[700px]">
              <TableHeader className="sticky top-0 z-10 bg-white shadow-xs">
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <TableHead
                        key={header.id}
                        className="bg-[#FAFAFA] px-4 py-3 text-sm font-medium text-gray-700 whitespace-nowrap"
                      >
                        {flexRender(
                          header.column.columnDef.header,
                          header.getContext()
                        )}
                      </TableHead>
                    ))}
                  </TableRow>
                ))}
              </TableHeader>

              <TableBody>
                {table.getRowModel().rows.length > 0 ? (
                  <AnimatePresence mode="popLayout">
                    {table.getRowModel().rows.map((row, index) => {
                      const isOptimistic = (row.original as any).__isOptimistic;
                      const isNewItem = index === 0 && isOptimistic;

                      return (
                        <motion.tr
                          key={row.original._id}
                          layout
                          initial={{
                            opacity: 0,
                            height: 0,
                            scale: isNewItem ? 0.95 : 1,
                            backgroundColor: isNewItem
                              ? '#f0f9ff'
                              : 'transparent',
                          }}
                          animate={{
                            opacity: 1,
                            height: 'auto',
                            scale: 1,
                            backgroundColor: 'transparent',
                          }}
                          exit={{ opacity: 0, height: 0, scale: 0.95 }}
                          transition={{
                            duration: isNewItem ? 0.5 : 0.3,
                            ease: 'easeInOut',
                            backgroundColor: { duration: 2, delay: 0.5 },
                          }}
                          className={`
                          hover:bg-gray-50 data-[state=selected]:bg-purple-50 border-b border-gray-100 transition-colors
                          ${isOptimistic ? 'ring-2 ring-blue-200 ring-opacity-50' : ''}
                        `}
                        >
                          {row.getVisibleCells().map((cell) => (
                            <TableCell
                              key={cell.id}
                              className="px-4 py-1 text-sm"
                            >
                              {flexRender(
                                cell.column.columnDef.cell,
                                cell.getContext()
                              )}
                            </TableCell>
                          ))}
                        </motion.tr>
                      );
                    })}
                  </AnimatePresence>
                ) : (
                  !isLoading && (
                    <TableRow>
                      <TableCell
                        colSpan={
                          table.getHeaderGroups()[0]?.headers.length || 7
                        }
                        className="h-[300px] px-4 py-8 text-center"
                      >
                        <div className="flex flex-col items-center justify-center space-y-3">
                          <div className="h-12 w-12 rounded-full bg-gray-100 flex items-center justify-center">
                            <Search className="h-6 w-6 text-gray-400" />
                          </div>
                          <div className="text-gray-500 text-lg font-medium">
                            No test runs found
                          </div>
                          <div className="text-gray-400 text-sm">
                            Try adjusting your search or filters
                          </div>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        {/* Pagination Footer - Always visible at bottom */}
        <div className="flex items-center justify-between border-t border-gray-200 bg-white px-4 py-3">
          <div className="text-muted-foreground text-sm">
            {table.getFilteredSelectedRowModel().rows.length} of{' '}
            {apiPagination.totalItems} total items
          </div>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 sm:gap-6">
            <div className="flex items-center gap-2">
              <Label className="text-sm font-medium">Rows per page</Label>
              <Select
                value={`${pagination.pageSize}`}
                onValueChange={(value) => {
                  const newPageSize = Number(value);
                  // Cancel any in-progress API requests
                  if (abortControllerRef.current) {
                    abortControllerRef.current.abort();
                  }

                  // Create a new abort controller for this request
                  abortControllerRef.current = new AbortController();

                  // Fetch data with new page size
                  getTestPlanList(
                    activeFilters || undefined,
                    searchValue,
                    currentTab,
                    false,
                    abortControllerRef.current!.signal,
                    1, // Reset to first page when changing page size
                    newPageSize
                  );
                }}
              >
                <SelectTrigger className="w-20 h-8">
                  <SelectValue placeholder={pagination.pageSize} />
                </SelectTrigger>
                <SelectContent>
                  {[10, 20, 30, 40, 50].map((pageSize) => (
                    <SelectItem key={pageSize} value={`${pageSize}`}>
                      {pageSize}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (apiPagination.currentPage > 1) {
                    // Cancel any in-progress API requests
                    if (abortControllerRef.current) {
                      abortControllerRef.current.abort();
                    }

                    // Create a new abort controller for this request
                    abortControllerRef.current = new AbortController();

                    // Fetch previous page
                    getTestPlanList(
                      activeFilters || undefined,
                      searchValue,
                      currentTab,
                      false,
                      abortControllerRef.current!.signal,
                      apiPagination.currentPage - 1,
                      pagination.pageSize
                    );
                  }
                }}
                disabled={apiPagination.currentPage <= 1}
                className="h-8 w-8 p-0"
              >
                <ChevronLeftIcon className="h-4 w-4" />
              </Button>
              <span className="mx-2 text-sm font-medium text-gray-700 whitespace-nowrap">
                Page {apiPagination.currentPage} of {apiPagination.totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  if (apiPagination.currentPage < apiPagination.totalPages) {
                    // Cancel any in-progress API requests
                    if (abortControllerRef.current) {
                      abortControllerRef.current.abort();
                    }

                    // Create a new abort controller for this request
                    abortControllerRef.current = new AbortController();

                    // Fetch next page
                    getTestPlanList(
                      activeFilters || undefined,
                      searchValue,
                      currentTab,
                      false,
                      abortControllerRef.current.signal,
                      apiPagination.currentPage + 1,
                      pagination.pageSize
                    );
                  }
                }}
                disabled={apiPagination.currentPage >= apiPagination.totalPages}
                className="h-8 w-8 p-0"
              >
                <ChevronRightIcon className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
      <DeleteDialog
        openDeleteModal={openDeleteModal}
        onOpenChange={setOpenDeleteModal}
        onDelete={handleDelete}
        title="Delete Test Run"
        description="Are you sure you want to delete this Test Run? This action cannot be undone."
      />

      {openEditTestRunModal && EditTestRundata && (
        <CreateTestRunForm
          isOpen={openEditTestRunModal}
          closeModal={setEditTestRunModal}
          initialData={EditTestRundata}
          isEdit={true}
          onSuccess={(testRun) => handleTestRunSuccess(testRun, true)}
        />
      )}
    </div>
  );
}
