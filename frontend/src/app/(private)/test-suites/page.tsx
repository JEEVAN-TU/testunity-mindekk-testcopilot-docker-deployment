'use client';

import { CustomBreadcrumb } from '@/components/custom';
import { CustomDialog } from '@/components/custom/CustomDialog';
import { DeleteDialog } from '@/components/custom/deleteDialog';
import Loader from '@/components/custom/loder';
import ActionDropdown from '@/components/ui/ActionDropdown';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { InputWithIcons } from '@/components/ui/Input-with-Icons';
import { Table } from '@/components/ui/table';
import { TableBody } from '@/components/ui/table';
import { TableCell } from '@/components/ui/table';
import { TableHead } from '@/components/ui/table';
import { TableHeader } from '@/components/ui/table';
import { TableRow } from '@/components/ui/table';
import { Tooltip } from '@/components/ui/tooltip';
import { TooltipContent } from '@/components/ui/tooltip';
import { TooltipTrigger } from '@/components/ui/tooltip';
import { getTestCaseTypeDisplayValue } from '@/constant/commonConstent';
import { closeApiRequest } from '@/utils/api-resolver/api';
import { isCurrentUserProjectAdmin } from '@/utils/permissions';
import { getCurrentProjectId } from '@/utils/userUtils';
import { Separator } from '@radix-ui/react-separator';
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
  Edit,
  Eye,
  ListFilter,
  Loader2,
  MoreHorizontalIcon,
  Search,
  Trash2,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useState } from 'react';
import { toast } from 'sonner';
import FilterTestSuiteTestCases from './filterTestSuiteTestCases';
import TablePagination from './TablePagination';
import TestSuitesTopBar from './testSuitesTopBart';
import {
  FilterFormData,
  LocalTestSuite,
  RemoveTestCaseFromTestSuiteResponse,
  RemoveTestCasePayload,
  SingleTestSuiteResponse,
  TestCase,
  TestCaseStatus,
  TestCasesState,
  TestSuiteResponse,
  TestSuiteWithCaseSummariesResponse,
  deleteTestSuiteResponse,
} from './testSuiteTypes';
import TestCaseDetails from './viewTestCaseDetails';

// Status badge styling for each status type
const statusBadgeStyles: Record<
  TestCaseStatus,
  { bg: string; text: string; border: string }
> = {
  Passed: {
    bg: 'bg-green-50',
    text: 'text-green-600',
    border: 'border-green-200',
  },
  Failed: { bg: 'bg-red-50', text: 'text-red-600', border: 'border-red-200' },
  Blocked: {
    bg: 'bg-purple-50',
    text: 'text-purple-600',
    border: 'border-purple-200',
  },
  Skipped: {
    bg: 'bg-gray-50',
    text: 'text-gray-600',
    border: 'border-gray-200',
  },
  pending: {
    bg: 'bg-yellow-50',
    text: 'text-yellow-600',
    border: 'border-yellow-200',
  },
  Todo: { bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-200' },
};

// Priority badge styling
const priorityBadgeStyles: Record<
  string,
  { bg: string; text: string; border: string }
> = {
  high: { bg: 'bg-red-50', text: 'text-red-500', border: 'border-red-200' },
  medium: {
    bg: 'bg-orange-50',
    text: 'text-orange-500',
    border: 'border-orange-200',
  },
  low: {
    bg: 'bg-green-50',
    text: 'text-green-500',
    border: 'border-green-200',
  },
  default: {
    bg: 'bg-purple-50',
    text: 'text-purple-600',
    border: 'border-purple-200',
  },
};

// Column definitions for TanStack Table
// Function to create columns with the view handler and remove handler

const createColumns = (
  viewHandler: (testId: string, testSuiteId: string) => void,
  removeHandler: (payload: RemoveTestCasePayload) => void,
  canEditDelete: boolean
): ColumnDef<TestCase>[] => [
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
    enableSorting: true,
    enableHiding: true,
    size: 50, // Fixed width for checkbox column
  },
  {
    accessorKey: 'id',
    header: 'ID',
    cell: ({ row }) => (
      <span
        className="font-mono text-sm cursor-pointer hover:text-[#7F56D9]"
        onClick={() => viewHandler(row.original._id, row.original.testSuiteId)}
      >
        {row.original.id}
      </span>
    ),
    size: 100, // Fixed width for ID column
  },
  {
    accessorKey: 'title',
    header: 'Title',
    cell: ({ row }) => (
      <Tooltip>
        <TooltipTrigger asChild>
          <div className="max-w-[200px]">
            <span
              className="text-[#181D27] font-sans text-sm leading-snug tracking-normal font-medium cursor-pointer hover:text-[#7F56D9] block truncate"
              onClick={() =>
                viewHandler(row.original._id, row.original.testSuiteId)
              }
            >
              {row.original.title}
            </span>
          </div>
        </TooltipTrigger>
        <TooltipContent>
          <p className="max-w-xs break-words">{row.original.title}</p>
        </TooltipContent>
      </Tooltip>
    ),
    size: 200, // Fixed width for title column
  },
  {
    accessorKey: 'priority',
    header: 'Priority',
    cell: ({ row }) => {
      const priority = row.original.priority;
      const priorityKey = priority?.toLowerCase() || 'default';
      const { bg, text, border } =
        priorityBadgeStyles[priorityKey] || priorityBadgeStyles.default;

      return (
        <div className="flex justify-center items-center w-full">
          <Badge
            variant="outline"
            className={`${bg} ${text} ${border} px-3 py-1 text-xs font-medium min-w-[80px] text-center whitespace-nowrap`}
          >
            {priority || 'Default'}
          </Badge>
        </div>
      );
    },
    size: 100, // Fixed width for priority column
  },
  {
    accessorKey: 'assignedTo',
    header: 'Assigned to',
    cell: ({ row }) => (
      <div className="flex justify-center items-center w-full">
        <span className="text-xs font-medium text-center">
          {row.original.assignedTo || 'Not Assigned'}
        </span>
      </div>
    ),
    size: 120, // Fixed width for assigned to column
  },
  {
    accessorKey: 'type',
    header: 'Type',

    cell: ({ row }) => (
      <div className="flex justify-center items-center w-full">
        <span className="text-xs font-medium text-center">
          {getTestCaseTypeDisplayValue(row.original.type) || 'Unknown'}
        </span>
      </div>
    ),
    size: 100, // Fixed width for type column
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => {
      const status = row.original.status;
      const { bg, text, border } = statusBadgeStyles[status];

      return (
        <div className="flex justify-center items-center w-full">
          <Badge
            variant="outline"
            className={`${bg} ${text} ${border} px-3 py-1 text-xs font-medium min-w-[80px] text-center whitespace-nowrap`}
          >
            {status}
          </Badge>
        </div>
      );
    },
    size: 100, // Fixed width for status column
  },
  {
    id: 'actions',
    cell: ({ row }) => {
      const actionItems = [
        {
          label: 'View Test Case',
          icon: <Eye className="text-muted-foreground" />,
          onClick: () =>
            viewHandler(row.original._id, row.original.testSuiteId),
        },
      ];

      // Only add 'Remove From Suite' action if user has permission
      if (canEditDelete) {
        actionItems.push({
          label: 'Remove From Suite',
          icon: <Trash2 className="text-muted-foreground" />,
          onClick: () => {
            removeHandler({
              testSuiteId: row.original.testSuiteId,
              testCaseId: row.original._id,
            });
          },
        });
      }

      return (
        <div className="flex justify-center">
          <ActionDropdown
            items={actionItems}
            triggerIcon={<MoreHorizontalIcon />}
            buttonClass="flex items-center justify-center p-0 m-0 h-auto bg-transparent shadow-none"
          />
        </div>
      );
    },
    size: 70, // Fixed width for actions column
  },
];

// Custom CSS for table alignment

const tableStyles = `
  .test-suite-table th {
    text-align: center !important;
  }
  
  .test-suite-table th:nth-child(2),
  .test-suite-table td:nth-child(2) {
    text-align: left !important;
  }
  
  .test-suite-table th:nth-child(3),
  .test-suite-table td:nth-child(3) {
    text-align: left !important;
  }
  
  .test-suite-table th:nth-child(4),
  .test-suite-table td:nth-child(4) {
    text-align: center !important;
  }
  
  .test-suite-table th:nth-child(5),
  .test-suite-table td:nth-child(5) {
    text-align: center !important;
  }
  
  .test-suite-table th:nth-child(6),
  .test-suite-table td:nth-child(6) {
    text-align: center !important;
  }
  
  .test-suite-table th:nth-child(7),
  .test-suite-table td:nth-child(7) {
    text-align: center !important;
  }
`;

export default function TestSuites() {
  const [canEditDelete, setCanEditDelete] = useState<boolean>(false);

  const [suites, setSuites] = useState<LocalTestSuite[]>([]);
  const [selectedId, setSelectedId] = useState<string | number>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [loadingTestCases, setLoadingTestCases] = useState<boolean>(false);
  const [paginationLoading, setPaginationLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [openViewTestCaseModal, setOpenViewTestCaseModal] =
    useState<boolean>(false);
  const [testCases, setTestCases] = useState<TestCasesState>({});
  const [newSuiteName, setNewSuiteName] = useState('');
  const [openCraeteSuiteDailog, SetOpenCraeteSuiteDailog] = useState<boolean>();
  const [openDeleteTestSuiteModal, setOpenDeleteTestSuiteModal] =
    useState<boolean>(false);
  const [deletTestSuiteId, setdeletTestSuiteId] = useState<string | number>('');
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [editTestSuiteId, setEditTestSuiteId] = useState<string | number>('');
  const [savingTestSuite, setSavingTestSuite] = useState<boolean>(false);
  const [testCaseIdForView, setTestCaseIdForView] = useState<string>('');
  const [testSuiteIdForView, setTestSuiteIdForView] = useState<string>('');
  const [searchValue, setSearchValue] = React.useState<string>('');
  const [isSearching, setIsSearching] = React.useState(false);
  const [searchLoading, setSearchLoading] = React.useState(false);
  const [activeFilters, setActiveFilters] = useState<FilterFormData | null>(
    null
  );
  const [isFilterActive, setIsFilterActive] = React.useState(false);
  const [deletingTestSuite, setDeletingTestSuite] = useState(false);
  const [totalrows, setTotalrows] = useState(0);
  const [openRemoveFromSuiteModal, setOpenRemoveFromSuiteModal] =
    useState<boolean>(false);
  const [removePayload, setRemovePayload] =
    useState<RemoveTestCasePayload | null>(null);
  const [removingFromSuite, setRemovingFromSuite] = useState(false);

  // TanStack Table state
  const [rowSelection, setRowSelection] = React.useState({});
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

  // Server pagination state
  const [serverPagination, setServerPagination] = React.useState({
    totalItems: 0, // totalCount in the API response
    totalPages: 0, // totalPages in the API response
    currentPage: 1, // currentPage in the API response
    itemsPerPage: 10, // pageSize in the API response
    hasNextPage: false, // Derived from currentPage < totalPages
    hasPreviousPage: false, // Derived from currentPage > 1
  });

  const router = useRouter();
  // Guard: If no active project, redirect to onboarding
  useEffect(() => {
    const projectId = getCurrentProjectId();
    if (!projectId) {
      router.replace('/onboarding');
    }
  }, [router]);
  const itemsPerPage = 10;

  // Function to refresh test suites (used in multiple places)
  const refreshTestSuites = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const projectId = getCurrentProjectId();
      if (!projectId) {
        throw new Error('No project selected');
      }

      const response = await closeApiRequest<{
        success: boolean;
        data: Array<{ id: string; title: string }>;
      }>({
        method: 'get',
        url: '/api/v1/testSuits/getAllTestSuites',
        headers: {
          'project-id': projectId,
        },
      });

      if (!response.success) {
        throw new Error('Failed to fetch test suites');
      }

      // Transform the response data to LocalTestSuite[]
      const localSuites = response.data.map((suite) => ({
        id: suite.id,
        name: suite.title,
        completed: 0, // Default value, update if you have actual completion data
        total: 0, // Default value, update if you have actual total test cases count
      }));

      setSuites(localSuites);
    } catch (err) {
      console.error('Error refreshing test suites:', err);
      setError('Failed to refresh test suites. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  // Fetch test suites on component mount
  useEffect(() => {
    const initializeData = async () => {
      try {
        setLoading(true);
        await refreshTestSuites();
      } catch (error) {
        console.error('Failed to initialize test suites:', error);
        setError('Failed to load test suites. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    initializeData();
  }, [refreshTestSuites]);

  // Update selected suite when suites are loaded or changed
  useEffect(() => {
    if (suites.length > 0 && !selectedId) {
      setSelectedId(suites[0].id);
    }
  }, [suites, selectedId, refreshTestSuites]);

  const debounce = <A extends unknown[], R>(
    func: (...args: A) => R,
    delay: number
  ) => {
    let timeoutId: NodeJS.Timeout;

    return (...args: A) => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        // Intentionally ignore the return value; debounce only delays invocation
        func(...args);
      }, delay);
    };
  };

  const fetchTestCasesForSuite = useCallback(
    async (
      suiteId: string | number,
      searchTerm = '',
      filters?: FilterFormData,
      page = 1,
      limit = itemsPerPage
    ) => {
      if (!suiteId) return;

      // Only set these loading states if pagination loading and search loading are not active
      if (!paginationLoading && !searchLoading) {
        setLoadingTestCases(true);
      }

      // Always reset isSearching when the function completes
      const shouldResetIsSearching = isSearching;

      try {
        // Build query parameters
        const queryParams = new URLSearchParams();

        // Add pagination parameters
        queryParams.append('page', page.toString());
        queryParams.append('limit', limit.toString());

        // Add search term if provided
        if (searchTerm) {
          queryParams.append('search', searchTerm);
        }

        // Add filter parameters if provided
        if (filters) {
          // Add priority filter
          if (filters.priority) {
            queryParams.append('priority', filters.priority);
          }

          // Add typeOfTestCase filter
          if (filters.typeOfTestCase && filters.typeOfTestCase.length > 0) {
            queryParams.append(
              'typeOfTestCase',
              filters.typeOfTestCase.join(',')
            );
          }

          // Add status filter
          if (filters.status && filters.status.length > 0) {
            queryParams.append('status', filters.status.join(','));
          }

          // Add assignedTo filter
          if (filters.assignedToId) {
            queryParams.append('assignedTo', filters.assignedToId);
          }

          // Add createdWithin filter
          if (filters.createdWithin) {
            queryParams.append('createdWithin', filters.createdWithin);
          }
        }

        // Get project ID from local storage
        const projectId = getCurrentProjectId();
        if (projectId) {
          queryParams.append('projectId', projectId);
        }

        const queryString = queryParams.toString();
        const apiPrefix = process.env.NEXT_PUBLIC_API_PREFIX || '';
        const url = `${apiPrefix}/api/v1/testSuits/getTestSuiteWithCaseSummaries/${suiteId}${queryString ? `?${queryString}` : ''}`;
        console.log(`Fetching test cases with URL: ${url}`);

        const response =
          await closeApiRequest<TestSuiteWithCaseSummariesResponse>({
            method: 'get',
            url,
            headers: { 'Content-Type': 'application/json' },
          });

        if (response && response.success && response.data) {
          setTotalrows(response?.data?.totalCases || 0);
          const { testCases: caseSummaries } = response.data;

          const transformedTestCases = caseSummaries.map((tc) => {
            let status: TestCaseStatus;
            const statusLower = tc.status.toLowerCase();

            switch (statusLower) {
              case 'todo':
                status = 'Todo';
                break;
              case 'passed':
                status = 'Passed';
                break;
              case 'failed':
                status = 'Failed';
                break;
              case 'blocked':
                status = 'Blocked';
                break;
              case 'skipped':
                status = 'Skipped';
                break;
              case 'pending':
              default:
                status = 'pending';
                break;
            }

            return {
              testSuiteId: response.data.testSuiteId,
              id: tc.testCaseId,
              _id: tc._id,
              title: tc.title,
              priority: tc.priority,
              type: tc.typeOfTestCase,
              status,
              createdAt: tc.createdAt,
            };
          });

          setTestCases((prev) => ({
            ...prev,
            [suiteId]: transformedTestCases,
          }));

          setSuites((prevSuites) =>
            prevSuites.map((suite) =>
              suite.id === suiteId
                ? {
                    ...suite,
                    total: response.data.totalCases,
                    completed: response.data.executedCases,
                  }
                : suite
            )
          );

          // Update server pagination state if pagination data is available
          if (response.pagination) {
            // Map the API pagination data to our serverPagination state
            setServerPagination({
              totalItems: response.pagination.totalCount,
              totalPages: response.pagination.totalPages,
              currentPage: response.pagination.currentPage,
              itemsPerPage: response.pagination.pageSize,
              hasNextPage:
                response.pagination.currentPage <
                response.pagination.totalPages,
              hasPreviousPage: response.pagination.currentPage > 1,
            });

            // Sync the table's pagination state with server pagination
            setPagination({
              pageIndex: response.pagination.currentPage - 1, // Convert 1-based to 0-based
              pageSize: response.pagination.pageSize,
            });
          } else {
            // If no pagination data, set default values
            setServerPagination({
              totalItems: response.data.totalCases || 0,
              totalPages: Math.ceil((response.data.totalCases || 0) / limit),
              currentPage: page,
              itemsPerPage: limit,
              hasNextPage: page * limit < (response.data.totalCases || 0),
              hasPreviousPage: page > 1,
            });
          }
        }
      } catch (error) {
        console.error(`Error fetching test cases for suite ${suiteId}:`, error);
      } finally {
        // Only reset these loading states if pagination loading and search loading are not active
        // This prevents the loading spinner from disappearing during pagination or search
        if (!paginationLoading && !searchLoading) {
          setLoadingTestCases(false);
        }

        // Always reset isSearching when the function completes
        if (shouldResetIsSearching) {
          setIsSearching(false);
        }
      }
    },
    [paginationLoading, searchLoading, isSearching, itemsPerPage]
  );

  // Handle test case fetching when selectedId changes
  useEffect(() => {
    if (selectedId) {
      fetchTestCasesForSuite(
        selectedId.toString(),
        searchValue,
        activeFilters || undefined,
        serverPagination.currentPage,
        serverPagination.itemsPerPage
      );
    }
  }, [
    selectedId,
    searchValue,
    activeFilters,
    serverPagination.currentPage,
    serverPagination.itemsPerPage,
    fetchTestCasesForSuite,
  ]);

  const handalViewTestdetails = (testId: string, testSuiteId: string) => {
    setTestCaseIdForView(testId);
    setTestSuiteIdForView(testSuiteId);
    setOpenViewTestCaseModal(true);
  };
  const handleRemoveFromSuiteConfirm = ({
    testSuiteId,
    testCaseId,
  }: RemoveTestCasePayload): void => {
    setRemovePayload({ testSuiteId, testCaseId });
    setOpenRemoveFromSuiteModal(true);
  };

  const handleRemoveFromSuite = async (): Promise<void> => {
    if (!removePayload) return;

    const { testSuiteId, testCaseId } = removePayload;

    try {
      setRemovingFromSuite(true);

      // Get current test cases for the suite
      const currentTestCases = testCases[testSuiteId] || [];
      const currentPage = serverPagination.currentPage;
      const itemsPerPage = serverPagination.itemsPerPage;
      const isLastItemOnPage = currentTestCases.length === 1 && currentPage > 1;

      // Make the API call first
      await closeApiRequest<RemoveTestCaseFromTestSuiteResponse>({
        method: 'delete',
        url: `api/v1/testSuits/removeTestCasesFromTestSuite/${testSuiteId}`,
        headers: { 'Content-Type': 'application/json' },
        data: {
          testCaseIds: [testCaseId],
        },
      });

      // Update the total count in the suites list
      setSuites((prevSuites) =>
        prevSuites.map((suite) =>
          suite.id === testSuiteId
            ? { ...suite, total: Math.max(0, suite.total - 1) }
            : suite
        )
      );

      // If this was the last item on the current page, go to the previous page
      if (isLastItemOnPage) {
        const newPage = currentPage - 1;
        await fetchTestCasesForSuite(
          testSuiteId,
          '', // No search term
          undefined, // No filters
          newPage,
          itemsPerPage
        );
      } else {
        // Otherwise, just refresh the current page
        await fetchTestCasesForSuite(
          testSuiteId,
          '', // No search term
          undefined, // No filters
          currentPage,
          itemsPerPage
        );
      }

      // Show success toast and close modal
      toast.success('Test case removed successfully');
      setOpenRemoveFromSuiteModal(false);
      setRemovePayload(null);
    } catch (err) {
      console.error('Error removing test case:', err);
      toast.error('Failed to remove test case. Please try again.');

      // Refresh the current page on error
      if (selectedId === testSuiteId) {
        fetchTestCasesForSuite(
          testSuiteId,
          '',
          undefined,
          serverPagination.currentPage,
          serverPagination.itemsPerPage
        );
      }
    } finally {
      setRemovingFromSuite(false);
    }
  };

  // Initialize TanStack table
  const table = useReactTable({
    data: selectedId && testCases[selectedId] ? testCases[selectedId] : [],
    columns: createColumns(
      handalViewTestdetails,
      handleRemoveFromSuiteConfirm,
      canEditDelete
    ),
    state: {
      sorting,
      columnVisibility,
      rowSelection,
      columnFilters,
      pagination,
    },
    pageCount: serverPagination.totalPages, // Tell TanStack Table how many pages we have
    manualPagination: true, // Disable client-side pagination
    getRowId: (row) => row._id.toString(),
    onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
  });

  // Check user permissions on component mount
  useEffect(() => {
    let isMounted = true;

    const checkAdminStatus = async () => {
      try {
        const isAdmin = await isCurrentUserProjectAdmin();
        if (isMounted) {
          setCanEditDelete(isAdmin);
        }
      } catch (error) {
        console.error('Error checking admin status:', error);
        if (isMounted) {
          setCanEditDelete(false);
        }
      }
    };

    checkAdminStatus();

    return () => {
      isMounted = false;
    };
  }, []);

  const handleApplyFilter = (filters: FilterFormData) => {
    setActiveFilters(filters);

    const hasActiveFilters = Object.values(filters).some((val) =>
      Array.isArray(val) ? val.length > 0 : Boolean(val)
    );

    setIsFilterActive(hasActiveFilters);

    // Apply filters to the current test suite
    if (selectedId) {
      fetchTestCasesForSuite(selectedId, '', filters);
    }
  };

  const handleSaveTestSuite = async (): Promise<void> => {
    if (!newSuiteName.trim()) return;

    setSavingTestSuite(true);

    try {
      if (isEditMode && editTestSuiteId) {
        // Update existing test suite
        const response = await closeApiRequest<TestSuiteResponse>({
          method: 'patch',
          url: `/api/v1/testSuits/updateTestSuite/${editTestSuiteId}`,
          data: {
            title: newSuiteName,
          },
          headers: { 'Content-Type': 'application/json' },
        });

        if (response && response.data) {
          // Update the suite in the state
          setSuites((prevSuites) =>
            prevSuites.map((suite) =>
              suite.id === editTestSuiteId
                ? {
                    ...suite,
                    name: newSuiteName,
                  }
                : suite
            )
          );

          toast.success('Test suite updated successfully');
        } else {
          toast.error('Failed to update test suite');
        }
      } else {
        // Create new test suite
        const response = await closeApiRequest<SingleTestSuiteResponse>({
          method: 'post',
          url: '/api/v1/testSuits/createTestSuite',
          data: {
            title: newSuiteName,
            description: 'This is a description for the new suite.',
          },
          headers: { 'Content-Type': 'application/json' },
        });

        if (response && response.success && response.data) {
          const newSuiteData = response.data;

          const newSuite: LocalTestSuite = {
            id: newSuiteData._id,
            name: newSuiteData.title,
            completed: newSuiteData.executedCases,
            total: newSuiteData.totalCases,
          };

          setSuites((prevSuites) => [...prevSuites, newSuite]);
          setTestCases((prevTestCases) => ({
            ...prevTestCases,
            [newSuiteData._id]: [],
          }));

          // Reset filters when selecting a new test suite
          setActiveFilters(null);
          setIsFilterActive(false);
          setSearchValue('');
          setSelectedId(newSuiteData._id);

          toast.success('Test suite created successfully');
        } else {
          toast.error('Failed to create test suite');
        }
      }

      // Reset state
      setNewSuiteName('');
      setIsEditMode(false);
      setEditTestSuiteId('');
      SetOpenCraeteSuiteDailog(false);
    } catch (error) {
      console.error(
        `Error ${isEditMode ? 'updating' : 'creating'} test suite:`,
        error
      );
      toast.error(
        `An error occurred while ${isEditMode ? 'updating' : 'creating'} the test suite`
      );
    } finally {
      setSavingTestSuite(false);
    }
  };

  // Function to open the dialog for editing a test suite
  const handleEditTestSuite = (suiteId: string | number) => {
    const suite = suites.find((s) => s.id === suiteId);
    if (suite) {
      setIsEditMode(true);
      setEditTestSuiteId(suiteId);
      setNewSuiteName(suite.name);
      SetOpenCraeteSuiteDailog(true);
    }
  };

  const selectedSuite = suites.find((s) => s.id === selectedId) || suites[0];
  const hasCases =
    selectedId && testCases[selectedId] && testCases[selectedId].length > 0;

  const handleDeleteTestSuite = async () => {
    if (!deletTestSuiteId) {
      toast.error('No test suite selected for deletion');
      return;
    }

    setDeletingTestSuite(true);

    try {
      const response = await closeApiRequest<deleteTestSuiteResponse>({
        method: 'delete',
        url: `/api/v1/testSuits/deleteTestSuite/${deletTestSuiteId}`,
        headers: { 'Content-Type': 'application/json' },
      });

      if (response && response.message) {
        toast.success('Test suite deleted successfully');
        setOpenDeleteTestSuiteModal(false);
        setSuites((prevSuites) =>
          prevSuites.filter((suite) => suite.id !== deletTestSuiteId)
        );

        // If the deleted suite was the selected one, select another one if available
        if (selectedId === deletTestSuiteId) {
          const remainingSuites = suites.filter(
            (suite) => suite.id !== deletTestSuiteId
          );
          if (remainingSuites.length > 0) {
            // Reset filters when selecting a different test suite after deletion
            setActiveFilters(null);
            setIsFilterActive(false);
            setSearchValue('');
            setSelectedId(remainingSuites[0].id);
            fetchTestCasesForSuite(remainingSuites[0].id);
          } else {
            setActiveFilters(null);
            setIsFilterActive(false);
            setSearchValue('');
            setSelectedId('');
            setTestCases({});
          }
        }
      } else {
        // Show error toast with the message from the response if available
        toast.error(response?.message || 'Failed to delete test suite');
      }
    } catch (error) {
      console.error('Error deleting test suite:', error);
      toast.error('An error occurred while deleting the test suite');
    } finally {
      setDeletingTestSuite(false);
      setdeletTestSuiteId('');
    }
  };

  const debouncedSearch = React.useMemo(() => {
    return debounce(async (value: string) => {
      setSearchLoading(true);
      try {
        await fetchTestCasesForSuite(
          selectedId,
          value,
          activeFilters || undefined,
          1
        ); // Reset to first page when searching
      } finally {
        setSearchLoading(false);
        setIsSearching(false); // Make sure to reset isSearching when search is complete
      }
    }, 500);
  }, [selectedId, activeFilters, fetchTestCasesForSuite]);

  const handleSearch = (value: string) => {
    setSearchValue(value);
    setIsSearching(true);
    debouncedSearch(value);
  };

  // Handle pagination changes
  const handlePageChange = async (newPage: number) => {
    if (selectedId) {
      // Set pagination loading state
      setPaginationLoading(true);

      // Optimistically update the UI pagination state
      setServerPagination((prev) => ({
        ...prev,
        currentPage: newPage,
        hasPreviousPage: newPage > 1,
        hasNextPage: newPage < prev.totalPages,
      }));

      try {
        await fetchTestCasesForSuite(
          selectedId,
          searchValue,
          activeFilters || undefined,
          newPage,
          serverPagination.itemsPerPage
        );
      } finally {
        setPaginationLoading(false);
      }
    }
  };

  // Handle page size changes
  const handlePageSizeChange = async (newPageSize: number) => {
    if (selectedId) {
      // Set pagination loading state
      setPaginationLoading(true);

      // Optimistically update the UI pagination state
      setServerPagination((prev) => ({
        ...prev,
        currentPage: 1, // Reset to first page
        itemsPerPage: newPageSize,
        hasNextPage: prev.totalItems > newPageSize,
        hasPreviousPage: false,
      }));

      try {
        await fetchTestCasesForSuite(
          selectedId,
          searchValue,
          activeFilters || undefined,
          1, // Reset to first page when changing page size
          newPageSize
        );
      } finally {
        setPaginationLoading(false);
      }
    }
  };

  const handelNavigateToAddTestCase = () => {
    router.push(`/test-suites/${selectedId}`);
  };
  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <style>{tableStyles}</style>
      <TestSuitesTopBar />
      <div className="flex flex-1 bg-gray-50 overflow-hidden">
        <aside className="w-66 border-r border-gray-200 bg-white flex flex-col h-full border-b pb-1">
          <div className="mb-1 flex items-center justify-between px-2 pt-1">
            <h2
              className="font-sans text-sm leading-5 font-medium tracking-normal"
              style={{ color: '#717680' }}
            >
              All Test Suites
            </h2>
            {canEditDelete && (
              <Dialog
                open={openCraeteSuiteDailog}
                onOpenChange={SetOpenCraeteSuiteDailog}
              >
                <DialogTrigger asChild>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="text-xs h-[18px] py-4"
                    onClick={() => {
                      setIsEditMode(false);
                      setEditTestSuiteId('');
                      setNewSuiteName('');
                    }}
                  >
                    Create Test Suite
                  </Button>
                </DialogTrigger>

                <DialogContent className="h-[226px] w-[500px] rounded-xl">
                  <DialogHeader>
                    <DialogTitle className="text-lg leading-[1.75rem] font-semibold tracking-normal">
                      {isEditMode ? 'Edit Test Suite' : 'Create New Test Suite'}
                    </DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <label className="text-sm font-medium">
                      Title <span className="text-[#7F56D9]">*</span>
                    </label>
                    <Input
                      value={newSuiteName}
                      onChange={(e) => setNewSuiteName(e.target.value)}
                      placeholder="Enter suite name"
                      className="mt-2"
                    />
                  </div>
                  <div className="flex w-full gap-4">
                    <Button
                      type="button"
                      variant="outline"
                      className="flex-1"
                      onClick={() => {
                        SetOpenCraeteSuiteDailog(false);
                        setIsEditMode(false);
                        setEditTestSuiteId('');
                        setNewSuiteName('');
                      }}
                      disabled={savingTestSuite}
                    >
                      Cancel
                    </Button>
                    <Button
                      variant={'secondary'}
                      className="flex-1 bg-[#7E22CE] hover:bg-[#6C1BB2]"
                      onClick={handleSaveTestSuite}
                      disabled={savingTestSuite || !newSuiteName.trim()}
                    >
                      {savingTestSuite ? (
                        <>
                          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                          {isEditMode ? 'Updating...' : 'Creating...'}
                        </>
                      ) : isEditMode ? (
                        'Update'
                      ) : (
                        'Create'
                      )}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </div>

          <div className="overflow-y-auto flex-1 pb-4">
            <ul className="m-0 w-full list-none p-0">
              {loading ? (
                <div className="flex justify-center items-center w-full h-full py-4">
                  <Loader size="small" />
                </div>
              ) : error ? (
                <div className="p-4 text-center">
                  <p className="text-sm text-red-500">{error}</p>
                  <Button
                    variant="outline"
                    size="sm"
                    className="mt-2"
                    onClick={() => refreshTestSuites()}
                  >
                    Retry
                  </Button>
                </div>
              ) : suites.length === 0 ? (
                <div className="p-4 text-center">
                  <p className="text-sm text-gray-500">No test suites found.</p>
                  <p className="mt-1 text-xs text-gray-400">
                    Create your first test suite to get started.
                  </p>
                </div>
              ) : (
                suites.map((suite, index) => (
                  <div key={suite.id} className="border-t-1">
                    <li
                      onClick={() => {
                        // If selecting a different test suite, reset filters
                        if (suite.id !== selectedId) {
                          setActiveFilters(null);
                          setIsFilterActive(false);
                          setSearchValue('');
                          setSelectedId(suite.id);
                          // Fetch test cases for the selected suite with pagination
                          fetchTestCasesForSuite(
                            suite.id,
                            '', // No search term
                            undefined, // No filters
                            1, // Start at page 1
                            serverPagination.itemsPerPage // Use current page size
                          );
                        }
                      }}
                      className={`flex cursor-pointer items-center justify-between hover:bg-gray-50 ${
                        suite.id === selectedId ? 'bg-gray-100' : ''
                      }`}
                    >
                      <p className="px-4 text-sm text-gray-800">{suite.name}</p>
                      <div className="flex items-center gap-2 px-4">
                        <p className="text-sm text-gray-500">{suite.total}</p>
                        <div onClick={(e) => e.stopPropagation()}>
                          <ActionDropdown
                            items={[
                              {
                                label: 'View Test Suites',
                                icon: <Eye className="text-muted-foreground" />,
                                onClick: () => {
                                  // If selecting a different test suite, reset filters
                                  if (suite.id !== selectedId) {
                                    setActiveFilters(null);
                                    setIsFilterActive(false);
                                    setSearchValue('');
                                    setSelectedId(suite.id);
                                    // Fetch test cases for the selected suite with pagination
                                    fetchTestCasesForSuite(
                                      suite.id,
                                      '', // No search term
                                      undefined, // No filters
                                      1, // Start at page 1
                                      serverPagination.itemsPerPage // Use current page size
                                    );
                                  }
                                },
                              },
                              {
                                label: 'Edit Test Suites',
                                icon: (
                                  <Edit className="text-muted-foreground" />
                                ),
                                onClick: () => {
                                  SetOpenCraeteSuiteDailog(true);
                                  handleEditTestSuite(suite?.id);
                                },
                              },
                              {
                                label: 'Delete',
                                icon: (
                                  <Trash2 className="text-muted-foreground" />
                                ),
                                onClick: () => {
                                  setOpenDeleteTestSuiteModal(true);
                                  setdeletTestSuiteId(suite?.id);
                                },
                              },
                            ]}
                            triggerIcon={
                              <MoreHorizontalIcon className="h-4 w-4" />
                            }
                          />
                        </div>
                      </div>
                    </li>
                    {index < suites.length - 1 && (
                      <Separator className="w-full" />
                    )}
                  </div>
                ))
              )}
            </ul>
          </div>
        </aside>
        <main className="flex-1 p-0 flex flex-col h-full overflow-hidden">
          <CustomBreadcrumb
            items={[
              { label: 'Test Suites', isCurrentPage: true },
              ...(selectedSuite?.name
                ? [{ label: selectedSuite.name, isCurrentPage: true }]
                : []),
            ]}
            className="p-2 bg-white"
          />
          <div className="border-t border-gray-200"></div>
          {loading ? (
            <div className="flex flex-1 flex-col items-center justify-center">
              <div className="flex justify-center items-center w-full h-full py-4">
                <Loader size="small" />
              </div>
            </div>
          ) : error ? (
            <div className="flex flex-1 flex-col items-center justify-center">
              <p className="mb-4 text-red-500">{error}</p>
              <Button variant="outline" onClick={() => refreshTestSuites()}>
                Retry
              </Button>
            </div>
          ) : suites.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center">
              <p className="mb-4 text-gray-500">No test suites found.</p>
              <Button
                variant="outline"
                onClick={() => SetOpenCraeteSuiteDailog(true)}
              >
                Create Test Suite
              </Button>
            </div>
          ) : (
            <>
              <div className="flex items-center justify-between px-4 py-2">
                <div className="flex items-center gap-2">
                  <h1 className="text-xl font-semibold">
                    {selectedSuite?.name || 'Select a Test Suite'}
                  </h1>
                  {/* <HelpCircle className="h-4 w-4 text-gray-400" /> */}
                </div>
                <div className="flex space-x-2">
                  <Button
                    variant="secondary"
                    onClick={handelNavigateToAddTestCase}
                  >
                    Add Test Case
                  </Button>
                </div>
              </div>

              <div className="px-4 py-2 flex items-center space-x-2">
                <div className="flex-1">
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
                    disabled={searchLoading}
                  />
                </div>
                <FilterTestSuiteTestCases
                  trigger={
                    <Button
                      variant="outline"
                      size="lg"
                      className="flex items-center gap-1 text-sm leading-5 font-semibold whitespace-nowrap"
                    >
                      <ListFilter className="h-4 w-4" />
                      {isFilterActive && (
                        <Badge
                          variant="outline"
                          className="ml-1 bg-purple-100 text-purple-700"
                        >
                          Active
                        </Badge>
                      )}
                    </Button>
                  }
                  activeFilters={activeFilters}
                  onApplyFilter={handleApplyFilter}
                />
              </div>

              <div className="mx-4">
                {!selectedId ? (
                  <div className="flex flex-col rounded-md border border-gray-300 shadow-sm overflow-hidden h-[calc(100vh-200px)]">
                    <div className="flex-1 flex flex-col items-center justify-center">
                      <p className="mb-4 text-gray-500">
                        Please select a test suite from the sidebar.
                      </p>
                    </div>
                    <div className="py-4 bg-white border-t border-gray-200 h-[60px] flex items-center">
                      <div className="text-center text-sm text-gray-500 w-full">
                        No test suite selected
                      </div>
                    </div>
                  </div>
                ) : loadingTestCases ? (
                  <div className="flex flex-col rounded-md border border-gray-300 shadow-sm overflow-hidden h-[calc(100vh-200px)]">
                    <div className="flex-1 flex flex-col items-center justify-center">
                      <div className="mb-4 text-gray-500">
                        <Loader size="small" />
                      </div>
                    </div>
                  </div>
                ) : hasCases ? (
                  <div className="flex flex-col rounded-md border border-gray-300 shadow-sm overflow-hidden h-[calc(100vh-200px)]">
                    {/* Table container - This will re-render when table data changes */}
                    <div className="flex-1 overflow-auto">
                      <div className="relative min-h-[450px]">
                        {paginationLoading && (
                          <div className="absolute inset-0 z-20 bg-white bg-opacity-60 flex items-center justify-center">
                            <Loader2 className="h-6 w-6 animate-spin text-purple-600" />
                          </div>
                        )}
                        <React.Fragment key="table-container">
                          <Table className="test-suite-table min-w-[600px] overflow-hidden bg-white md:min-w-full w-full">
                            <TableHeader className="sticky top-0 z-10">
                              {table.getHeaderGroups().map((headerGroup) => (
                                <TableRow key={headerGroup.id}>
                                  {headerGroup.headers.map((header) => (
                                    <TableHead
                                      key={header.id}
                                      className="bg-[#FAFAFA] py-3 text-sm"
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
                              {paginationLoading || searchLoading ? (
                                <TableRow>
                                  <TableCell
                                    colSpan={table.getAllColumns().length}
                                    className="h-64"
                                  >
                                    <div className="flex flex-col items-center justify-center h-full">
                                      <Loader />
                                      <p className="mt-4 text-gray-500">
                                        {searchLoading
                                          ? 'Searching...'
                                          : 'Loading data...'}
                                      </p>
                                    </div>
                                  </TableCell>
                                </TableRow>
                              ) : table.getRowModel().rows.length ? (
                                <AnimatePresence>
                                  {table.getRowModel().rows.map((row) => (
                                    <motion.tr
                                      key={row.id}
                                      layout
                                      initial={{ opacity: 0, height: 0 }}
                                      animate={{ opacity: 1, height: 'auto' }}
                                      exit={{ opacity: 0, height: 0 }}
                                      transition={{
                                        duration: 0.3,
                                        ease: 'easeInOut',
                                      }}
                                      className="hover:bg-gray-50 data-[state=selected]:bg-purple-50 border-b border-gray-200 transition-colors"
                                    >
                                      {row.getVisibleCells().map((cell) => (
                                        <TableCell
                                          key={cell.id}
                                          className="py-3"
                                        >
                                          {flexRender(
                                            cell.column.columnDef.cell,
                                            cell.getContext()
                                          )}
                                        </TableCell>
                                      ))}
                                    </motion.tr>
                                  ))}
                                </AnimatePresence>
                              ) : (
                                <TableRow>
                                  <TableCell
                                    colSpan={table.getAllColumns().length}
                                    className="text-center"
                                  >
                                    No test cases found in this suite.
                                  </TableCell>
                                </TableRow>
                              )}
                            </TableBody>
                          </Table>
                        </React.Fragment>
                      </div>
                    </div>

                    {/* Memoized Pagination Component */}
                    <TablePagination
                      itemCount={
                        table.getFilteredSelectedRowModel().rows.length
                      }
                      totalItems={serverPagination.totalItems}
                      currentPage={serverPagination.currentPage}
                      totalPages={serverPagination.totalPages}
                      itemsPerPage={serverPagination.itemsPerPage}
                      hasPreviousPage={serverPagination.hasPreviousPage}
                      hasNextPage={serverPagination.hasNextPage}
                      isLoading={paginationLoading}
                      onPageChange={handlePageChange}
                      onPageSizeChange={handlePageSizeChange}
                      totalCurrentItemsCount={totalrows}
                    />
                  </div>
                ) : (
                  <div className="flex flex-col rounded-md border border-gray-300 shadow-sm overflow-hidden h-[calc(100vh-200px)]">
                    {/* Table container - This will re-render when table data changes */}
                    <div className="flex-1 overflow-auto">
                      <div className="relative min-h-[450px]">
                        <React.Fragment key="table-container">
                          <Table className="test-suite-table min-w-[600px] overflow-hidden bg-white md:min-w-full w-full">
                            <TableHeader className="sticky top-0 z-10">
                              {table.getHeaderGroups().map((headerGroup) => (
                                <TableRow key={headerGroup.id}>
                                  {headerGroup.headers.map((header) => (
                                    <TableHead
                                      key={header.id}
                                      className="bg-[#FAFAFA] py-3 text-sm"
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
                              {paginationLoading || searchLoading ? (
                                <TableRow>
                                  <TableCell
                                    colSpan={table.getAllColumns().length}
                                    className="h-64"
                                  >
                                    <div className="flex flex-col items-center justify-center h-full">
                                      <Loader />
                                      <p className="mt-4 text-gray-500">
                                        {searchLoading
                                          ? 'Searching...'
                                          : 'Loading data...'}
                                      </p>
                                    </div>
                                  </TableCell>
                                </TableRow>
                              ) : (
                                <TableRow>
                                  <TableCell
                                    colSpan={table.getAllColumns().length}
                                    className="h-64 text-center"
                                  >
                                    <div className="flex flex-col items-center justify-center h-full gap-4">
                                      <p className="text-gray-500">
                                        No test cases found in this suite.
                                      </p>
                                      <Button
                                        variant="outline"
                                        onClick={handelNavigateToAddTestCase}
                                      >
                                        Add Test Case
                                      </Button>
                                    </div>
                                  </TableCell>
                                </TableRow>
                              )}
                            </TableBody>
                          </Table>
                        </React.Fragment>
                      </div>
                    </div>

                    {/* Memoized Pagination Component for empty state */}
                    <TablePagination
                      itemCount={0}
                      totalCurrentItemsCount={0}
                      totalItems={0}
                      currentPage={1}
                      totalPages={1}
                      itemsPerPage={serverPagination.itemsPerPage}
                      hasPreviousPage={false}
                      hasNextPage={false}
                      isLoading={false}
                      onPageChange={handlePageChange}
                      onPageSizeChange={handlePageSizeChange}
                    />
                  </div>
                )}
              </div>
            </>
          )}
        </main>
        {openViewTestCaseModal && testCaseIdForView && testSuiteIdForView && (
          <CustomDialog
            open={openViewTestCaseModal}
            setOpen={setOpenViewTestCaseModal}
            isTriggerButton={true}
            className="h-[90vh] !max-h-none w-[95vw] !max-w-none p-0 pt-2"
          >
            <TestCaseDetails
              key={`${testCaseIdForView}-${Date.now()}`} // This will force a remount when the test case changes
              instantUpdateTestCaseTable={fetchTestCasesForSuite}
              testCaseIdForView={testCaseIdForView}
              testSuiteIdForView={testSuiteIdForView}
              setOpenViewTestCaseModal={setOpenViewTestCaseModal}
            />
          </CustomDialog>
        )}
        {openDeleteTestSuiteModal && (
          <DeleteDialog
            openDeleteModal={openDeleteTestSuiteModal}
            onOpenChange={setOpenDeleteTestSuiteModal}
            onDelete={handleDeleteTestSuite}
            title="Delete Test Suite"
            description="Are you sure you want to delete this Test Suite? This action cannot be undone"
            isLoading={deletingTestSuite}
          />
        )}
        {openRemoveFromSuiteModal && (
          <DeleteDialog
            openDeleteModal={openRemoveFromSuiteModal}
            onOpenChange={setOpenRemoveFromSuiteModal}
            onDelete={handleRemoveFromSuite}
            title="Remove Test Case from Suite"
            description="Are you sure you want to remove this test case from the suite? This action cannot be undone"
            isLoading={removingFromSuite}
          />
        )}
      </div>
    </div>
  );
}
