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
  getPaginationRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { AnimatePresence, motion } from 'framer-motion';
import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  Edit,
  FileDown,
  ListCheck,
  MoreHorizontalIcon,
  PlayIcon,
  Search,
  Trash2,
} from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import * as React from 'react';
import { z } from 'zod';

import { CustomTabs } from '@/components/custom/customTabs';
import { DeleteDialog } from '@/components/custom/deleteDialog';
import Loader from '@/components/custom/loder';
import ActionDropdown from '@/components/ui/ActionDropdown';
import { InputWithIcons } from '@/components/ui/Input-with-Icons';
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
import { formatDateToReadable } from '@/lib/formatDateToReadable';
import { openApiRequest } from '@/utils/api-resolver/api';
import { isCurrentUserProjectAdmin } from '@/utils/permissions';
import { getCurrentProjectId } from '@/utils/userUtils';
import { Filter } from 'lucide-react';
import { toast } from 'sonner';
import CreateTestPlanModal from './CreateTestPlanModal';
import EndTestPlanDialog from './_components/endTestPlanDialog';
import StartTestPlanDialog from './_components/startTestPlanDialog';
import AdvancedFilterPanel, { FilterFormData } from './advancedFilterPanel';
import { TestPlanItem, TestPlanListResponse } from './testPlanTypes';

// const checkEditPermission = async (): Promise<boolean> => {
//   try {
//     const projectId = getCurrentProjectId();
//     if (!projectId) {
//       console.error('No project ID found');
//       return false;
//     }

//     // Check if user is admin in the current project
//     return await isCurrentUserProjectAdmin();
//   } catch (error) {
//     console.error('Error checking edit permission:', error);
//     return false;
//   }
// };

export const testPlanItemSchema = z.object({
  _id: z.string(),
  testPlanId: z.string(),
  title: z.string(),
  description: z.string(),
  startDate: z.string().datetime(), // ISO date string
  endDate: z.string().datetime(), // ISO date string
  status: z.enum(['active', 'inactive']).or(z.string()), // allows exact values or any string
  tags: z.array(z.string()),
  attachments: z.array(z.string().url()),
  createdBy: z.object({
    _id: z.string(),
    name: z.string(),
    email: z.string().email(),
  }),
  createdAt: z.string().datetime(), // ISO date string
  updatedAt: z.string().datetime(), // ISO date string
  progress: z.number(),
  __v: z.number(),
});

const columns = (
  setOpenDeleteModal: React.Dispatch<React.SetStateAction<boolean>>,
  setRowSelection: React.Dispatch<React.SetStateAction<TestPlanItem>>,
  setIsEdit: React.Dispatch<React.SetStateAction<boolean>>,
  setOpenEditModal: React.Dispatch<React.SetStateAction<boolean>>,
  setOpenStartTestPlanDialog: React.Dispatch<React.SetStateAction<boolean>>,
  setOpenEndTestPlanDialog: React.Dispatch<React.SetStateAction<boolean>>,
  setSelectedTestPlan: React.Dispatch<React.SetStateAction<TestPlanItem>>,
  router: ReturnType<typeof useRouter>,
  hasEditPermission: boolean
): ColumnDef<z.infer<typeof testPlanItemSchema>>[] => [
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
      <div onClick={(e) => e.stopPropagation()}>
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
          aria-label="Select row"
          onClick={(e) => e.stopPropagation()}
        />
      </div>
    ),
    enableSorting: false,
    enableHiding: false,
  },
  {
    accessorKey: 'id',
    header: 'ID',
    cell: ({ row }) => (
      <span className="font-sans text-sm leading-snug font-medium tracking-normal text-gray-900">
        <span className="font-family-body leading-text-sm text-sm font-medium tracking-[0%]">
          {row.original.testPlanId}
        </span>
      </span>
    ),
  },
  {
    accessorKey: 'title',
    header: 'Title',
    cell: ({ row }) => (
      <div className="flex max-w-[200px] flex-col">
        <span className="font-sans text-sm leading-snug font-medium tracking-normal text-gray-900">
          {row.original.title}
        </span>
        <span className="font-family-body leading-text-sm overflow-hidden text-sm font-normal tracking-[0%] text-ellipsis whitespace-nowrap text-gray-500">
          {row.original.description}
        </span>
      </div>
    ),
  },
  {
    accessorKey: 'duration',
    header: 'Duration',
    cell: ({ row }) => {
      const status = row.original.status?.toLowerCase();
      const { startDate, endDate } = row.original;

      // Helper function to calculate remaining days from current date to end date
      const getRemainingDaysFromToday = (endDateStr: string) => {
        if (!endDateStr) return 0;

        try {
          const today = new Date();
          const end = new Date(endDateStr);

          // Normalize dates to start of day for accurate day difference
          const todayStart = new Date(today);
          todayStart.setHours(0, 0, 0, 0);

          const endDateStart = new Date(end);
          endDateStart.setHours(0, 0, 0, 0);

          const diffTime = endDateStart.getTime() - todayStart.getTime();
          return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        } catch (_error) {
          console.error('Error calculating days difference:', _error);
          return 0;
        }
      };

      const daysFromToday = getRemainingDaysFromToday(endDate);

      return (
        <div className="flex items-center space-x-2 text-[#535862]">
          {/* Always show start date - end date */}
          <div className="flex flex-row font-sans text-sm leading-snug font-normal tracking-normal">
            <span>{formatDateToReadable(startDate)}</span>
            <span className="mx-1">-</span>
            <span>{formatDateToReadable(endDate)}</span>
          </div>

          {/* Only show the status badge for 'active' status */}
          {status === 'active' && endDate && (
            <div
              className={`px-2 py-1 rounded-md text-xs font-medium ${
                daysFromToday < 0
                  ? 'bg-red-100 text-red-700'
                  : 'bg-green-100 text-purple-700'
              }`}
            >
              {daysFromToday < 0
                ? `overdue ${Math.abs(daysFromToday)} days`
                : `${daysFromToday} days left`}
            </div>
          )}
        </div>
      );
    },
  },
  {
    accessorKey: 'tags',
    header: 'Tags',
    cell: ({ row }) => {
      const tags = row.original.tags;
      const visibleTags = tags.slice(0, 1);
      const remainingCount = tags.length - visibleTags.length;

      const getTagColor = (index: number) => {
        const colorPairs = [
          { bg: 'bg-blue-100', text: 'text-blue-700' },
          { bg: 'bg-green-100', text: 'text-green-700' },
          { bg: 'bg-purple-100', text: 'text-purple-700' },
          { bg: 'bg-pink-100', text: 'text-pink-700' },
          { bg: 'bg-yellow-100', text: 'text-yellow-700' },
          { bg: 'bg-red-100', text: 'text-red-700' },
          { bg: 'bg-indigo-100', text: 'text-indigo-700' },
          { bg: 'bg-teal-100', text: 'text-teal-700' },
          { bg: 'bg-orange-100', text: 'text-orange-700' },
          { bg: 'bg-cyan-100', text: 'text-cyan-700' },
        ];

        const colorIndex = index % colorPairs.length;
        return colorPairs[colorIndex];
      };
      return (
        <div className="flex flex-wrap gap-2">
          {visibleTags.map((tag, index) => {
            const { bg, text } = getTagColor(index);
            return (
              <Badge key={tag} variant="outline" className={`${bg} ${text}`}>
                {tag}
              </Badge>
            );
          })}
          {remainingCount > 0 && (
            <Badge variant="outline" className="bg-purple-100 text-blue-700">
              +{remainingCount}
            </Badge>
          )}
        </div>
      );
    },
  },
  {
    accessorKey: 'owner',
    header: 'Owner',
    cell: ({ row }) => (
      <div className="flex items-center gap-2 text-sm">
        <span className="font-family-body leading-text-sm text-sm font-normal tracking-[0%]">
          {row.original?.createdBy?.name || '--'}
        </span>
      </div>
    ),
  },
  {
    accessorKey: 'progress',
    header: 'Progress',
    cell: ({ row }) => {
      // const progress = row.original.progress
      return (
        <div className="w-full max-w-[150px]">
          <div className="mb-1 flex items-center justify-between">
            <span className="text-xs text-gray-600">
              {row.original.progress}%
            </span>
          </div>
          <div className="relative h-2 w-full overflow-hidden rounded-full bg-gray-200">
            <div
              className="h-full flex-1 bg-[#7F56D9] transition-all"
              style={{ width: `${row.original.progress}%` }}
            />
          </div>
        </div>
      );
    },
  },
  {
    id: 'status',
    header: 'Status',
    cell: ({ row }) => {
      const status = row.original.status?.toLowerCase() || 'inactive';

      // Button configurations based on status
      const buttonConfig = {
        inactive: {
          label: 'Start',
          icon: <PlayIcon className="size-4" />,
          onClick: () => {
            setSelectedTestPlan(row.original);
            setOpenStartTestPlanDialog(true);
          },
          className: 'hover:bg-gray-50',
        },
        active: {
          label: 'End',
          icon: <CheckIcon className="size-4" />,
          onClick: () => {
            setSelectedTestPlan(row.original);
            setOpenEndTestPlanDialog(true);
            // Handle end test plan action
          },
          className: 'hover:bg-gray-50',
        },
        completed: {
          label: 'Completed',
          icon: <ListCheck className="size-4" />,
          onClick: () => {
            // View completed test plan
          },
          className: 'bg-gray-100 cursor-default',
        },
        archived: {
          label: 'Archived',
          icon: null,
          onClick: () => {
            // View archived test plan
          },
          className: 'bg-gray-100 cursor-default',
        },
      };

      // Get the configuration for the current status or default to inactive
      const config = buttonConfig[status] || buttonConfig.inactive;
      const hasPermission = hasEditPermission;

      return (
        <div className="flex items-center gap-2 justify-center">
          <Button
            variant="outline"
            size="sm"
            className={`flex w-28 items-center justify-center gap-1 ${config.className}`}
            onClick={config.onClick}
            disabled={
              status === 'completed' ||
              status === 'archived' ||
              (status === 'active' && !hasPermission) ||
              (status === 'inactive' && !hasPermission)
            }
          >
            {config.icon}
            <span>{config.label}</span>
          </Button>
        </div>
      );
    },
    size: 120, // Fixed width for Status column
  },
  {
    id: 'actions',
    header: '',
    cell: ({ row }) => {
      const items = [
        {
          label: 'View Test Plan',
          icon: <FileDown className="text-muted-foreground" />,
          onClick: () => router.push(`/test-plan/${row.original._id}`),
        },
        {
          label: 'Edit Test Plan',
          icon: <Edit className="text-muted-foreground" />,
          onClick: () => {
            setRowSelection({ ...row.original });
            setIsEdit(true);
            setOpenEditModal(true);
          },
        },
        {
          label: 'Delete',
          icon: <Trash2 className="text-muted-foreground" />,
          onClick: () => {
            setOpenDeleteModal(true);
            setRowSelection(row.original);
          },
        },
      ].filter(Boolean); // Remove any undefined items

      return (
        <ActionDropdown items={items} triggerIcon={<MoreHorizontalIcon />} />
      );
    },
  },
];
const defaultTestPlanItem: TestPlanItem = {
  _id: '',
  testPlanId: '',
  title: '',
  description: '',
  startDate: '',
  endDate: '',
  status: 'inactive',
  tags: [],
  attachments: [],
  createdBy: {
    _id: '',
    name: '',
    email: '',
  },
  createdAt: '',
  updatedAt: '',
  progress: 0,
  __v: 0,
};

export interface TestPlanTableRef {
  refreshData: () => void;
}

const TestPlanTable = React.forwardRef<TestPlanTableRef>((props, ref) => {
  const [data, setData] = React.useState<TestPlanItem[]>([]);
  const [rowSelection, setRowSelection] = React.useState({});
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({});
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    []
  );
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [hasEditPermission, setHasEditPermission] = React.useState(false);
  const [pagination, setPagination] = React.useState({
    pageIndex: 0,
    pageSize: 10,
  });
  // const [totalItems, setTotalItems] = React.useState(0);
  const [apiPagination, setApiPagination] = React.useState({
    currentPage: 1,
    totalPages: 1,
    totalItems: 0,
  });
  const [openDeleteModal, setOpenDeleteModal] = React.useState(false);
  const [selectedRows, setSelectedRows] =
    React.useState<TestPlanItem>(defaultTestPlanItem);
  const [, setIsEdit] = React.useState<boolean>(false);
  const [openEditModal, setOpenEditModal] = React.useState<boolean>(false);
  const [activeFilters, setActiveFilters] =
    React.useState<FilterFormData | null>(null);
  const [isFilterActive, setIsFilterActive] = React.useState(false);
  const [searchValue, setSearchValue] = React.useState<string>('');
  const [isSearching, setIsSearching] = React.useState(false);
  const [isTabLoading, setIsTabLoading] = React.useState(false);
  const [currentTab, setCurrentTab] = React.useState<string>('');
  const searchParams = useSearchParams();
  const router = useRouter();

  // Expose refreshData method to parent component
  React.useImperativeHandle(ref, () => ({
    refreshData: () => {
      getTestPlanList();
    },
  }));

  // State for Start and End Test Plan dialogs
  const [openStartTestPlanDialog, setOpenStartTestPlanDialog] =
    React.useState(false);
  const [openEndTestPlanDialog, setOpenEndTestPlanDialog] =
    React.useState(false);
  const [selectedTestPlan, setSelectedTestPlan] =
    React.useState<TestPlanItem>(defaultTestPlanItem);

  // Function to update test plan status in the data array
  const setEndStartTestPlanState = React.useCallback(
    (value: string) => {
      setData((prevData) =>
        prevData.map((item) =>
          item._id === selectedTestPlan._id ? { ...item, status: value } : item
        )
      );
    },
    [selectedTestPlan._id]
  );

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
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

  const table = useReactTable({
    data,
    columns: columns(
      setOpenDeleteModal,
      setSelectedRows,
      setIsEdit,
      setOpenEditModal,
      setOpenStartTestPlanDialog,
      setOpenEndTestPlanDialog,
      setSelectedTestPlan,
      router,
      hasEditPermission
    ),
    state: {
      sorting,
      columnVisibility,
      rowSelection,
      columnFilters,
      pagination,
    },
    getRowId: (row) => row.testPlanId.toString(),
    onRowSelectionChange: setRowSelection,
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange: (updatedPagination) => {
      // Only update local pagination state, but don't fetch data here
      // Data fetching is handled by the pagination controls
      setPagination(updatedPagination);
    },
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
  });

  const buildApiUrl = React.useCallback(
    (
      filters?: FilterFormData,
      search?: string,
      status?: string,
      page?: number,
      pageSize?: number
    ) => {
      const hasFilters =
        filters &&
        Object.values(filters).some((val) =>
          Array.isArray(val) ? val.length > 0 : Boolean(val)
        );

      const hasSearch = search && search.trim() !== '';
      // Use the explicitly passed status parameter, don't fall back to currentTab here
      // This ensures we're using the exact status that was passed to the function
      const tabStatus = status;

      // Use provided page and pageSize or default values
      const currentPage = page !== undefined ? page + 1 : 1; // API uses 1-based indexing
      const currentLimit = pageSize !== undefined ? pageSize : 10;

      let url = `/api/v1/testPlan/getFilteredTestPlans?page=${currentPage}&limit=${currentLimit}`;

      // Add status parameter based on the current tab
      if (tabStatus) {
        // Map the tab value to the correct status parameter
        const statusValue = tabStatus === 'complited' ? 'completed' : tabStatus;
        url += `&status=${statusValue}`;
        // Status parameter added to URL
      } else {
        // No status parameter added to URL
      }

      if (hasSearch) {
        url += `&search=${encodeURIComponent(search.trim())}`;
      }

      if (!filters || !hasFilters) return url;

      if (filters.tags && filters.tags.length > 0) {
        url += `&tags=${filters.tags.join(',')}`;
      }

      if (filters.createdTime) {
        url += `&createdTime=${filters.createdTime}`;
      }

      if (filters.createdBy) {
        url += `&createdBy=${filters.createdBy}`;
      }

      if (filters.daysLeft) {
        url += `&daysLeft=${filters.daysLeft}`;
      }

      if (filters.overdueDays) {
        url += `&overdueDays=${filters.overdueDays}`;
      }

      return url;
    },
    []
  );

  const getFiltersFromUrl = React.useCallback((): FilterFormData | null => {
    if (!searchParams.toString()) return null;

    return {
      tags: searchParams.get('tags')?.split(',').filter(Boolean) || [],
      createdTime: searchParams.get('createdTime') || '',
      createdBy: searchParams.get('createdBy') || '',
      daysLeft: searchParams.get('daysLeft') || '',
      overdueDays: searchParams.get('overdueDays') || '',
    };
  }, [searchParams]);

  const handleApplyFilter = (filters: FilterFormData) => {
    // Applying filters
    setActiveFilters(filters);

    const hasActiveFilters = Object.values(filters).some((val) =>
      Array.isArray(val) ? val.length > 0 : Boolean(val)
    );

    setIsFilterActive(hasActiveFilters);

    // Reset pagination when applying filters
    setPagination({
      pageIndex: 0,
      pageSize: pagination.pageSize,
    });

    // Reset API pagination
    setApiPagination({
      currentPage: 1,
      totalPages: 1,
      totalItems: 0,
    });

    // Use setTimeout to ensure state updates have completed
    setTimeout(() => {
      // Pass the current tab value to maintain tab context when applying filters
      getTestPlanList(
        filters,
        searchValue,
        currentTab,
        false,
        0,
        pagination.pageSize
      );
    }, 0);
  };

  const getTestPlanList = React.useCallback(
    async (
      filters?: FilterFormData,
      search?: string,
      status?: string,
      isTabChange?: boolean,
      page?: number,
      pageSize?: number
    ) => {
      const urlFilters = getFiltersFromUrl();
      const filtersToUse = filters || urlFilters || undefined;
      const searchToUse = search !== undefined ? search : searchValue;

      // If status is explicitly provided (like during tab changes), use it directly
      // Otherwise fall back to currentTab state
      const statusToUse = status !== undefined ? status : currentTab;

      // Fetching test plans with status

      const apiUrl = buildApiUrl(
        filtersToUse,
        searchToUse,
        statusToUse,
        page,
        pageSize
      );

      try {
        // Set appropriate loading state based on the action
        if (isTabChange) {
          setIsTabLoading(true);
        } else {
          setIsSearching(true);
        }

        const response = await openApiRequest<TestPlanListResponse>({
          method: 'get',
          url: apiUrl,
          headers: { 'Content-Type': 'application/json' },
        });

        if (response?.status === 200 && response?.data.success) {
          setData(response.data.data);
          // Update pagination information if available in the response
          if (response.data.pagination) {
            const totalPages = response.data.pagination.totalPages || 0;
            const totalItems = response.data.pagination.total || 0;
            const currentApiPage = response.data.pagination.page || 1;

            // Set total pages and items
            // setTotalItems(totalItems);

            // Update apiPagination state for UI display
            setApiPagination({
              currentPage: currentApiPage,
              totalPages: totalPages,
              totalItems: totalItems,
            });

            // Log pagination info for debugging
            // Pagination info processed

            // Make sure our local pagination state matches what the API returned
            // API uses 1-based indexing, so we subtract 1 for our 0-based indexing
            const apiPageIndex = currentApiPage - 1;

            // Only update if there's a mismatch to avoid infinite loops
            if (pagination.pageIndex !== apiPageIndex && apiPageIndex >= 0) {
              // Adjusting pagination state
              setPagination({
                ...pagination,
                pageIndex: apiPageIndex,
              });
            }

            // If current page is greater than total pages, go back to the last valid page
            if (pagination.pageIndex >= totalPages && totalPages > 0) {
              const lastValidPage = totalPages - 1;
              // Adjusting to valid page

              setPagination({
                ...pagination,
                pageIndex: lastValidPage,
              });

              // Refetch with the corrected page
              setTimeout(() => {
                getTestPlanList(
                  activeFilters || undefined,
                  searchValue,
                  currentTab,
                  false,
                  lastValidPage,
                  pagination.pageSize
                );
              }, 0);
            }
          }

          // Data fetched successfully
        } else {
          toast.error('Failed to fetch test plans');
          console.error('API error:', response?.data);
        }
      } catch (error) {
        console.error('Error fetching test plans:', error);
        toast.error('An error occurred while fetching test plans');
      } finally {
        setIsSearching(false);
        setIsTabLoading(false);
      }
    },
    // Stable dependencies that won't cause unnecessary re-renders
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [buildApiUrl]
  );

  // Only fetch data once on initial load
  React.useEffect(() => {
    // Initial data fetch with default parameters
    // Use the current tab value for the initial fetch to ensure consistency
    getTestPlanList(undefined, undefined, currentTab, false, 0, 10);
    // Initial data fetch
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  React.useEffect(() => {
    const handleUrlChange = () => {
      const urlFilters = getFiltersFromUrl();
      if (urlFilters) {
        setActiveFilters(urlFilters);
        getTestPlanList(urlFilters);
      }
    };

    window.addEventListener('popstate', handleUrlChange);

    return () => {
      window.removeEventListener('popstate', handleUrlChange);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDelete = async () => {
    const response = await openApiRequest<TestPlanListResponse>({
      method: 'delete',
      url: `/api/v1/testPlan/deleteTestPlan${selectedRows?._id}`,
      headers: { 'Content-Type': 'application/json' },
    });

    if (response?.status === 200 && response?.data.success) {
      // Remove the deleted row from the data array
      setData(data.filter((item) => item._id !== selectedRows?._id));
      toast.success('Test plan deleted successfully');
      setOpenDeleteModal(false);
    } else {
      toast.error('Failed to delete Test Plan');
    }
  };

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const debouncedSearch = React.useCallback(
    debounce((value: string) => {
      // Convert null to undefined to match the expected type
      const filters = activeFilters === null ? undefined : activeFilters;

      // Reset pagination when searching
      setPagination({
        pageIndex: 0,
        pageSize: pagination.pageSize,
      });

      // Reset API pagination
      setApiPagination({
        currentPage: 1,
        totalPages: 1,
        totalItems: 0,
      });

      // Searching with current tab

      // Use setTimeout to ensure state updates have completed
      setTimeout(() => {
        if (!value.trim()) {
          // Pass the current tab value to maintain tab context during search
          getTestPlanList(
            filters,
            '',
            currentTab,
            false,
            0,
            pagination.pageSize
          );
        } else {
          // Pass the current tab value to maintain tab context during search
          getTestPlanList(
            filters,
            value,
            currentTab,
            false,
            0,
            pagination.pageSize
          );
        }
      }, 0);
    }, 500),

    [activeFilters, currentTab] // Add currentTab as a dependency
  );

  const handleSearch = (value: string) => {
    setSearchValue(value);
    debouncedSearch(value);
  };

  const handleTabChange = (val: string) => {
    // Tab changed

    // Reset pagination when changing tabs
    setPagination({
      pageIndex: 0,
      pageSize: pagination.pageSize, // Keep current page size
    });

    // Reset API pagination
    setApiPagination({
      currentPage: 1,
      totalPages: 1,
      totalItems: 0,
    });

    // Set the current tab state
    setCurrentTab(val);

    // Use setTimeout to ensure state updates have completed
    setTimeout(() => {
      // Fetch test plans with the new tab status, indicating this is a tab change
      // Always use the passed tab value (val) directly instead of relying on currentTab state
      getTestPlanList(
        activeFilters || undefined,
        searchValue,
        val,
        true,
        0, // Reset to first page
        10
      );
    }, 0);
  };

  // Check edit permission on component mount
  React.useEffect(() => {
    let isMounted = true;

    const checkPermission = async () => {
      try {
        const projectId = getCurrentProjectId();
        if (!projectId) {
          console.error('No project ID found');
          return false;
        }

        const isAdmin = await isCurrentUserProjectAdmin();
        if (isMounted) {
          setHasEditPermission(isAdmin);
        }
        return isAdmin;
      } catch (error) {
        console.error('Error checking edit permission:', error);
        if (isMounted) {
          setHasEditPermission(false);
        }
        return false;
      }
    };

    checkPermission();

    return () => {
      isMounted = false;
    };
  }, []);

  return (
    <div className="space-y-4 pt-4">
      <CustomTabs
        options={[
          { label: 'All Plans', value: '' },
          { label: 'Completed Plans', value: 'complited' },
        ]}
        defaultValue={currentTab || ''}
        onTabChange={handleTabChange}
      />
      <div className="flex w-full items-center gap-2.5 px-4">
        <div className="flex-grow">
          <InputWithIcons
            className="h-10 w-full bg-white"
            placeholder="Search Test case by title|ID"
            leftIcon={<Search className="h-4 w-4 text-gray-400" />}
            rightIcon={
              isSearching && !isTabLoading ? (
                <div className="scale-50 transform origin-center">
                  <Loader />
                </div>
              ) : null
            }
            value={searchValue}
            onChangeValue={handleSearch}
          />
        </div>
        <AdvancedFilterPanel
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
      <div className="mx-4 overflow-x-auto rounded-md border">
        <div className="w-full overflow-x-auto">
          <div className="h-[550px] overflow-y-auto relative">
            {(isTabLoading || isSearching) && (
              <div className="absolute inset-0 z-20 bg-white bg-opacity-80">
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                  <Loader size="small" />
                </div>
              </div>
            )}
            <Table className="min-w-[600px] overflow-hidden rounded-t-md bg-white shadow-md md:min-w-full">
              <TableHeader className="sticky top-0 z-10">
                {table.getHeaderGroups().map((headerGroup) => (
                  <TableRow key={headerGroup.id}>
                    {headerGroup.headers.map((header) => (
                      <TableHead
                        key={header.id}
                        className="bg-[#FAFAFA] py-1 text-sm"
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
                {table.getRowModel().rows.length ? (
                  <AnimatePresence mode="popLayout">
                    {table.getRowModel().rows.map((row) => (
                      <motion.tr
                        key={row.original._id}
                        layout
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: 'auto' }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{
                          duration: 0.3,
                          ease: 'easeInOut',
                        }}
                        tabIndex={0}
                        role="row"
                        aria-label={`Test plan ${row.original.title}`}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            router.push(`/test-plan/${row.original._id}`);
                          }
                        }}
                        onClick={(e) => {
                          // Don't navigate if the click was on the dropdown menu or its trigger
                          const target = e.target as HTMLElement;
                          if (
                            !target.closest('[role="menu"], [role="menuitem"]')
                          ) {
                            router.push(`/test-plan/${row.original._id}`);
                          }
                        }}
                        className="hover:bg-gray-50 data-[state=selected]:bg-purple-50 border-b border-gray-200 transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-purple-500 focus:ring-opacity-50"
                      >
                        {row.getVisibleCells().map((cell) => (
                          <TableCell key={cell.id} className="py-[0.3125rem]">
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
                      colSpan={columns.length}
                      className="h-[460px] py-1"
                    >
                      <div className="absolute inset-0 z-20 bg-white bg-opacity-80">
                        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                          <p className="text-gray-500 text-lg font-medium">
                            No test plans found
                          </p>
                          {/* <p className="text-gray-400 text-sm mt-1">Try adjusting your search or filter criteria</p> */}
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
        <div className="flex items-center justify-between rounded-b-md bg-white px-4 py-2 shadow-sm">
          <div className="text-muted-foreground text-sm">
            {table.getFilteredSelectedRowModel().rows.length} of{' '}
            {apiPagination.totalItems} total items
          </div>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <Label>Rows per page</Label>
              <Select
                value={`${pagination.pageSize}`}
                onValueChange={(value) => {
                  const newPageSize = Number(value);
                  // First update the pagination state
                  setPagination({
                    pageIndex: 0, // Reset to first page when changing page size
                    pageSize: newPageSize,
                  });

                  // Rows per page changed

                  // Then fetch data with the new page size
                  setTimeout(() => {
                    getTestPlanList(
                      activeFilters || undefined,
                      searchValue,
                      currentTab,
                      false,
                      0, // Reset to first page
                      newPageSize
                    );
                  }, 0);
                }}
              >
                <SelectTrigger className="w-20">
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
                size="icon"
                onClick={() => {
                  // Calculate the new page index
                  const newPage = Math.max(0, pagination.pageIndex - 1);

                  // Navigating to previous page

                  // Update pagination state first
                  setPagination({
                    ...pagination,
                    pageIndex: newPage,
                  });

                  // Then fetch data with the new page
                  setTimeout(() => {
                    getTestPlanList(
                      activeFilters || undefined,
                      searchValue,
                      currentTab,
                      false,
                      newPage,
                      pagination.pageSize
                    );
                  }, 0);
                }}
                disabled={apiPagination.currentPage <= 1}
              >
                <ChevronLeftIcon />
              </Button>
              <span className="mx-2 text-xs font-medium">
                Page {apiPagination.currentPage} of{' '}
                {apiPagination.totalPages || 1}
              </span>
              <Button
                variant="outline"
                size="icon"
                onClick={() => {
                  // Calculate the new page index
                  const newPage = pagination.pageIndex + 1;

                  // Navigating to next page

                  // Only proceed if we're not already at the last page
                  if (apiPagination.currentPage < apiPagination.totalPages) {
                    // Update pagination state first
                    setPagination({
                      ...pagination,
                      pageIndex: newPage,
                    });

                    // Then fetch data with the new page
                    setTimeout(() => {
                      getTestPlanList(
                        activeFilters || undefined,
                        searchValue,
                        currentTab,
                        false,
                        newPage,
                        pagination.pageSize
                      );
                    }, 0);
                  }
                }}
                disabled={apiPagination.currentPage >= apiPagination.totalPages}
              >
                <ChevronRightIcon />
              </Button>
            </div>
          </div>
        </div>
      </div>
      <DeleteDialog
        openDeleteModal={openDeleteModal}
        onOpenChange={setOpenDeleteModal}
        onDelete={handleDelete}
        title="Delete Test Plan"
        description="Are you sure you want to delete this Test Plan? This action cannot be undone"
      />
      <CreateTestPlanModal
        isEdit={true}
        editedData={selectedRows}
        isOpen={openEditModal}
        setIsOpen={setOpenEditModal}
        onSuccess={() => getTestPlanList()}
      />
      <StartTestPlanDialog
        open={openStartTestPlanDialog}
        onOpenChange={setOpenStartTestPlanDialog}
        testPlanName={selectedTestPlan?.title || ''}
        testPlanId={selectedTestPlan?._id || ''}
        setEndStartTestPlanState={setEndStartTestPlanState}
        refreshData={() => {
          // Force a complete refresh of the data with current filters and pagination
          return getTestPlanList(
            activeFilters || undefined,
            searchValue,
            currentTab,
            false,
            pagination.pageIndex,
            pagination.pageSize
          );
        }}
      />
      <EndTestPlanDialog
        open={openEndTestPlanDialog}
        onOpenChange={setOpenEndTestPlanDialog}
        testPlanName={selectedTestPlan.title}
        testPlanId={selectedTestPlan._id}
        selectedTestPlan={{
          startDate: selectedTestPlan.startDate,
          endDate: selectedTestPlan.endDate,
        }}
        setEndStartTestPlanState={(value) => {
          // Update the status of the test plan in the data array
          setData((prevData) =>
            prevData.map((item) =>
              item._id === selectedTestPlan._id
                ? { ...item, status: value }
                : item
            )
          );
        }}
      />
    </div>
  );
});

TestPlanTable.displayName = 'TestPlanTable';

export default TestPlanTable;
