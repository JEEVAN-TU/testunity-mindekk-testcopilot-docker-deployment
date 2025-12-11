'use client';

// Add custom styles for animation and table alignment
const animationStyles = `
  .row-animation {
    transform-origin: top;
    transition: all 0.3s ease;
  }
  
  .row-animation.exit {
    opacity: 0;
    height: 0 !important;
    overflow: hidden;
    padding: 0;
    margin: 0;
    border: none;
  }
  
  .row-animation td {
    transition: padding 0.3s ease;
  }
  
  .row-animation.exit td {
    padding-top: 0;
    padding-bottom: 0;
  }
  
  .row-updated {
    animation: highlight-row 1.5s ease-in-out;
  }
  
  @keyframes highlight-row {
    0% { background-color: rgba(147, 51, 234, 0.1); }
    50% { background-color: rgba(147, 51, 234, 0.2); }
    100% { background-color: transparent; }
  }
`;

// Add custom styles for table alignment
const tableStyles = `
  .test-case-table th {
    text-align: center !important;
  }
  
  .test-case-table th:nth-child(3),
  .test-case-table td:nth-child(3) {
    text-align: left !important;
  }
  
  .test-case-table th:nth-child(4),
  .test-case-table td:nth-child(4) {
    text-align: left !important;
  }
  
  .test-case-table td {
    text-align: center !important;
  }
`;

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
  ChevronLeftIcon,
  ChevronRightIcon,
  FilePlus2,
  Filter,
  MoreVerticalIcon,
  Search,
  SquarePen,
  Trash2,
} from 'lucide-react';
import * as React from 'react';

import { CustomModalWithCloseButton } from '@/components/custom/CustomModalWithCloseButton';
import { DeleteDialog } from '@/components/custom/deleteDialog';
import ActionDropdown from '@/components/ui/ActionDropdown';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { InputWithIcons } from '@/components/ui/Input-with-Icons';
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
import { TEST_CASE_TYPES_MAP } from '@/constant/commonConstent';
import { closeApiRequest } from '@/utils/api-resolver/api';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';
import {
  AssignTestCasesResponse,
  DetailedPaginationData,
  DetailedTestCase,
  TestCaseResponse,
} from '../testSuiteTypes';
import EditTestCase from './EditTestCase';
import FilterSidePanel, { FormData } from './filterSidePanel';

// Updated Schema

// Function to handle opening the edit dialog
const handleEditTestCase = (
  testCaseId: string,
  setOpenEditTestCaseModal: React.Dispatch<React.SetStateAction<boolean>>,
  setTestCaseIdForEdit: React.Dispatch<React.SetStateAction<string>>
) => {
  setTestCaseIdForEdit(testCaseId);
  setOpenEditTestCaseModal(true);
};

// Function to handle opening the delete dialog
const handleDeleteTestCase = (
  testCaseId: string,
  setOpenDeleteTestCaseModal: React.Dispatch<React.SetStateAction<boolean>>,
  setTestCaseIdForDelete: React.Dispatch<React.SetStateAction<string>>
) => {
  setTestCaseIdForDelete(testCaseId);
  setOpenDeleteTestCaseModal(true);
};

// Function to handle assigning a test case to a test suite - will be defined inside the component

// Function to create menu items with access to router and testCaseId
const createMenuItems = (
  router: ReturnType<typeof useRouter>,
  testCaseId: string,
  setOpenEditTestCaseModal: React.Dispatch<React.SetStateAction<boolean>>,
  setTestCaseIdForEdit: React.Dispatch<React.SetStateAction<string>>,
  setOpenDeleteTestCaseModal: React.Dispatch<React.SetStateAction<boolean>>,
  setTestCaseIdForDelete: React.Dispatch<React.SetStateAction<string>>,
  handleAssignToTestSuite: (testCaseId: string) => Promise<void>
) => [
  {
    label: 'Assign To Test Suite',
    icon: <FilePlus2 className="text-muted-foreground" />,
    onClick: () => handleAssignToTestSuite(testCaseId),
  },
  {
    label: 'Edit Test Case',
    icon: <SquarePen className="text-muted-foreground" />,
    onClick: () =>
      handleEditTestCase(
        testCaseId,
        setOpenEditTestCaseModal,
        setTestCaseIdForEdit
      ),
  },
  {
    label: 'Delete',
    icon: <Trash2 className="text-muted-foreground" />,
    onClick: () =>
      handleDeleteTestCase(
        testCaseId,
        setOpenDeleteTestCaseModal,
        setTestCaseIdForDelete
      ),
  },
];

const priorityColorMap = {
  High: {
    border: 'border-red-300',
    bg: 'bg-red-50',
    text: 'text-red-700',
  },
  Medium: {
    border: 'border-orange-300',
    bg: 'bg-orange-50',
    text: 'text-orange-700',
  },
  Low: {
    border: 'border-green-300',
    bg: 'bg-green-50',
    text: 'text-green-700',
  },
};

// Function to create columns with router and state setters
const createColumns = (
  router: ReturnType<typeof useRouter>,
  setOpenEditTestCaseModal: React.Dispatch<React.SetStateAction<boolean>>,
  setTestCaseIdForEdit: React.Dispatch<React.SetStateAction<string>>,
  setOpenDeleteTestCaseModal?: React.Dispatch<React.SetStateAction<boolean>>,
  setTestCaseIdForDelete?: React.Dispatch<React.SetStateAction<string>>,
  handleAssignToTestSuite?: (testCaseId: string) => Promise<void>,
  persistentSelectedIds?: Set<string>,
  setPersistentSelectedIds?: React.Dispatch<React.SetStateAction<Set<string>>>
): ColumnDef<DetailedTestCase>[] => [
  {
    id: 'select',
    header: ({ table }) => {
      // Check if all current page items are selected in persistent selections
      const currentPageIds = table
        .getRowModel()
        .rows.map((row) => row.original._id);
      const allCurrentPageSelected =
        persistentSelectedIds &&
        currentPageIds.length > 0 &&
        currentPageIds.every((id) => persistentSelectedIds.has(id));
      const someCurrentPageSelected =
        persistentSelectedIds &&
        currentPageIds.some((id) => persistentSelectedIds.has(id));

      return (
        <Checkbox
          checked={
            allCurrentPageSelected ||
            (someCurrentPageSelected && 'indeterminate')
          }
          onCheckedChange={(value) => {
            if (!setPersistentSelectedIds) return;

            if (value) {
              // Select all current page items
              setPersistentSelectedIds((prev) => {
                const newSet = new Set(prev);
                currentPageIds.forEach((id) => newSet.add(id));
                return newSet;
              });
            } else {
              // Deselect all current page items
              setPersistentSelectedIds((prev) => {
                const newSet = new Set(prev);
                currentPageIds.forEach((id) => newSet.delete(id));
                return newSet;
              });
            }
          }}
          aria-label="Select all"
        />
      );
    },
    cell: ({ row }) => (
      <Checkbox
        checked={row.getIsSelected()}
        onCheckedChange={(value) => row.toggleSelected(!!value)}
        aria-label="Select row"
      />
    ),
    enableSorting: false,
    enableHiding: false,
    size: 50, // Fixed width for checkbox column
  },
  {
    accessorKey: 'id',
    header: 'ID',
    cell: ({ row }) => (
      <span className="font-mono text-sm">{row.original.testCaseId}</span>
    ),
    size: 100, // Fixed width for ID column
  },
  {
    accessorKey: 'title',
    header: 'Title',
    size: 200,
    cell: ({ row }) => (
      <span className="text-sm truncate  flex items-center gap-1">
        {row.original.isAiGenerated && (
          <Image src={'/icon/ai.svg'} height={20} width={20} alt="AI Icon" />
        )}
        {row.original.title}
      </span>
    ),
  },
  {
    accessorKey: 'TestSuites',
    header: 'Test Suites',
    cell: ({}) => (
      <span className="text-sm truncate max-w-[230px] flex items-center gap-1">
        Unassigned
      </span>
    ),
    size: 150, // Fixed width for Test Suites column
  },
  {
    accessorKey: 'priority',
    header: 'Priority',
    cell: ({ row }) => {
      const priority = row.original.priority || 'Low'; // Default to Low if undefined
      // Normalize the priority to ensure first letter is uppercase (to match keys in priorityColorMap)
      const normalizedPriority =
        priority.charAt(0).toUpperCase() + priority.slice(1).toLowerCase();
      const { border, bg, text } =
        priorityColorMap[normalizedPriority as keyof typeof priorityColorMap] ||
        priorityColorMap.Low;

      return (
        <div className="flex justify-center">
          <Badge variant="outline" className={`${border} ${bg} ${text}`}>
            {normalizedPriority}
          </Badge>
        </div>
      );
    },
    size: 100, // Fixed width for Priority column
  },
  {
    accessorKey: 'Assignedto',
    header: 'Assigned to',
    cell: ({ row }) => {
      const result = row.original?.assignedTo?.name || 'Not assigned';
      return (
        <div className="flex items-center justify-center gap-2">
          <span>{result}</span>
        </div>
      );
    },
    size: 120, // Fixed width for Assigned to column
  },
  {
    accessorKey: 'TestType',
    header: 'Test Type',
    cell: ({ row }) => {
      return (
        <div className="flex items-center justify-center gap-2 text-sm">
          <span>
            {TEST_CASE_TYPES_MAP[row.original.typeOfTestCase] || '--'}
          </span>
        </div>
      );
    },
    size: 100, // Fixed width for Test Type column
  },
  // maybe leter we can use this
  // {
  //   accessorKey: 'status',
  //   header: 'Status',
  //   cell: ({ row }) => {
  //     const status = row.original.status || 'Inactive'; // Default to Inactive if undefined
  //     // Normalize the status to ensure first letter is uppercase (to match keys in statusColorMap)
  //     const normalizedStatus =
  //       status.charAt(0).toUpperCase() + status.slice(1).toLowerCase();
  //     const { border, bg, text } =
  //       statusColorMap[normalizedStatus as keyof typeof statusColorMap] ||
  //       statusColorMap.Inactive;

  //     return (
  //       <Badge variant="outline" className={`${border} ${bg} ${text}`}>
  //         {normalizedStatus}
  //       </Badge>
  //     );
  //   },
  // },
  {
    id: 'actions',
    cell: ({ row }) => {
      const testCaseId = row.original._id;

      // Create menu items with access to router, testCaseId, and state setters
      const menuItemsWithRouter = createMenuItems(
        router,
        testCaseId,
        setOpenEditTestCaseModal,
        setTestCaseIdForEdit,
        setOpenDeleteTestCaseModal || (() => {}),
        setTestCaseIdForDelete || (() => {}),
        handleAssignToTestSuite ||
          (async () => console.log('No handler provided'))
      );

      return (
        <div className="flex justify-center">
          <ActionDropdown
            items={menuItemsWithRouter}
            triggerIcon={<MoreVerticalIcon />}
          />
        </div>
      );
    },
    size: 70, // Fixed width for actions column
  },
];

export function AllTestCases({
  selectedId,
  onSelectionChange,
  setGetSelectedTestCaseIds,
  setClearSelections,
  onTestCaseDeleted,
}: {
  selectedId: string;
  onSelectionChange?: (selection: Record<string, boolean>) => void;
  setGetSelectedTestCaseIds?: (fn: () => string[]) => void;
  setClearSelections?: (fn: () => void) => void;
  onTestCaseDeleted?: (testSuiteId: string) => Promise<void>;
}) {
  // Use the router hook in the component
  const router = useRouter();

  const [data, setData] = React.useState<DetailedTestCase[]>([]);
  const [rowSelection, setRowSelection] = React.useState({});
  // Add persistent selection state to maintain selections across pages
  const [persistentSelectedIds, setPersistentSelectedIds] = React.useState<
    Set<string>
  >(new Set());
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
  const [searchTerm, setSearchTerm] = React.useState<string>('');
  const [isSearching, setIsSearching] = React.useState<boolean>(false);
  const [
    addTestCaseToTestSuiteFilterModal,
    setAddTestCaseToTestSuiteFilterModal,
  ] = React.useState<boolean>(false);

  // State for edit test case dialog
  const [openEditTestCaseModal, setOpenEditTestCaseModal] =
    React.useState<boolean>(false);
  const [testCaseIdForEdit, setTestCaseIdForEdit] = React.useState<string>('');
  const [recentlyUpdatedId, setRecentlyUpdatedId] = React.useState<string>('');

  // State for delete test case dialog
  const [openDeleteTestCaseModal, setOpenDeleteTestCaseModal] =
    React.useState<boolean>(false);
  const [testCaseIdForDelete, setTestCaseIdForDelete] =
    React.useState<string>('');
  const [isLoadingDelete, setIsLoadingDelete] = React.useState<boolean>(false);

  // Create columns with router and state setters
  const handleAssignToTestSuite = React.useCallback(
    async (testCaseId: string) => {
      try {
        const response = await closeApiRequest<AssignTestCasesResponse>({
          method: 'post',
          url: `/api/v1/testCases/assignTestCasesToTestSuite/${selectedId}`,
          headers: { 'Content-Type': 'application/json' },
          data: { testCaseIds: [testCaseId] },
        });

        if (response.success) {
          toast.success(response.message || 'Test case assigned successfully');
          // Remove the assigned test case from persistent selections
          setPersistentSelectedIds((prev) => {
            const newSet = new Set(prev);
            newSet.delete(testCaseId);
            return newSet;
          });
          // Update the data state to remove the assigned test case
          setData((prevData) =>
            prevData.filter((testCase) => testCase._id !== testCaseId)
          );
        } else {
          toast.error(response.message || 'Failed to assign test case');
        }
      } catch (error) {
        console.error('Error assigning test case:', error);
        toast.error('An error occurred while assigning the test case');
      }
    },
    [selectedId, setData]
  );

  const columns = React.useMemo(
    () =>
      createColumns(
        router,
        setOpenEditTestCaseModal,
        setTestCaseIdForEdit,
        setOpenDeleteTestCaseModal,
        setTestCaseIdForDelete,
        handleAssignToTestSuite,
        persistentSelectedIds,
        setPersistentSelectedIds
      ),
    [
      router,
      setOpenEditTestCaseModal,
      setTestCaseIdForEdit,
      setOpenDeleteTestCaseModal,
      setTestCaseIdForDelete,
      handleAssignToTestSuite,
      persistentSelectedIds,
      setPersistentSelectedIds,
    ]
  );

  // Notify parent component when selection changes
  React.useEffect(() => {
    if (onSelectionChange) {
      // Convert persistent selections to the expected format for parent component
      const persistentSelection: Record<string, boolean> = {};
      persistentSelectedIds.forEach((id) => {
        persistentSelection[id] = true;
      });
      onSelectionChange(persistentSelection);
    }
  }, [persistentSelectedIds, onSelectionChange]);

  // Filter state
  const [filterParams, setFilterParams] = React.useState<FormData>({
    assignedToId: '',
    priority: [],
    typeOfTestCase: [],
    status: [],
    createdWithin: '',
  });

  // Server pagination state
  const [serverPagination, setServerPagination] =
    React.useState<DetailedPaginationData>({
      totalItems: 0,
      totalPages: 0,
      currentPage: 1,
      itemsPerPage: 11,
      hasNextPage: false,
      hasPreviousPage: false,
      nextPage: null,
      previousPage: null,
    });

  // Helper function to update persistent selections
  const updatePersistentSelections = React.useCallback(
    (newRowSelection: Record<string, boolean>) => {
      setPersistentSelectedIds((prev) => {
        const newSelectedIds = new Set(prev);

        // Add/remove IDs based on current page's selection
        data.forEach((item) => {
          const id = item._id;
          if (newRowSelection[id]) {
            newSelectedIds.add(id);
          } else {
            newSelectedIds.delete(id);
          }
        });

        return newSelectedIds;
      });
    },
    [data]
  );

  // Sync row selection with persistent selections when data changes
  React.useEffect(() => {
    const newRowSelection: Record<string, boolean> = {};
    data.forEach((item) => {
      if (persistentSelectedIds.has(item._id)) {
        newRowSelection[item._id] = true;
      }
    });
    setRowSelection(newRowSelection);
  }, [data, persistentSelectedIds]);

  const table = useReactTable({
    data,
    columns,
    state: {
      sorting,
      columnVisibility,
      rowSelection,
      columnFilters,
      pagination,
    },
    getRowId: (row) => row._id.toString(),
    onRowSelectionChange: (updaterOrValue) => {
      setRowSelection(updaterOrValue);

      // Update persistent selections based on the new row selection
      if (typeof updaterOrValue === 'function') {
        const newRowSelection = updaterOrValue(rowSelection);
        updatePersistentSelections(newRowSelection);
      } else {
        updatePersistentSelections(updaterOrValue);
      }
    },
    onSortingChange: setSorting,
    onColumnFiltersChange: setColumnFilters,
    onColumnVisibilityChange: setColumnVisibility,
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getFilteredRowModel: getFilteredRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getFacetedRowModel: getFacetedRowModel(),
    getFacetedUniqueValues: getFacetedUniqueValues(),
  });

  const getTestCasesList = React.useCallback(
    async (options?: {
      search?: string;
      page?: number;
      limit?: number;
      filters?: FormData;
    }) => {
      try {
        setIsSearching(true);

        const page = options?.page || serverPagination.currentPage;
        const limit = options?.limit || serverPagination.itemsPerPage;
        const search = options?.search;
        const filters = options?.filters || filterParams;

        // Construct the URL with pagination and search parameters
        let url = `/api/v1/testCases/getTestCase/?forTestSuites=true&page=${page}&limit=${limit}`;

        // Add search parameter if provided
        if (search && search.trim() !== '') {
          url = `${url}&search=${encodeURIComponent(search.trim())}`;
        }

        // Add filter parameters if they exist
        if (filters.assignedToId) {
          url = `${url}&assignedToId=${encodeURIComponent(filters.assignedToId)}`;
        }

        if (filters.priority && filters.priority.length > 0) {
          url = `${url}&priority=${encodeURIComponent(filters.priority.join(','))}`;
        }

        if (filters.typeOfTestCase && filters.typeOfTestCase.length > 0) {
          url = `${url}&typeOfTestCase=${encodeURIComponent(filters.typeOfTestCase.join(','))}`;
        }

        if (filters.status && filters.status.length > 0) {
          url = `${url}&status=${encodeURIComponent(filters.status.join(','))}`;
        }

        if (filters.createdWithin) {
          url = `${url}&createdWithin=${encodeURIComponent(filters.createdWithin)}`;
        }

        const response = await closeApiRequest<TestCaseResponse>({
          method: 'get',
          url: url,
          headers: { 'Content-Type': 'application/json' },
        });

        if (response.success && response.data.length > 0) {
          setData(response.data);

          // Update server pagination state
          if (response.pagination) {
            setServerPagination(response.pagination);

            // Sync the table's pagination state with server pagination
            setPagination({
              pageIndex: response.pagination.currentPage - 1, // Convert 1-based to 0-based
              pageSize: response.pagination.itemsPerPage,
            });
          }
        } else {
          setData([]);
          console.warn(
            'No test cases found or API responded with success: false'
          );
        }
      } catch (error) {
        console.error('Error fetching test cases:', error);
        // You can also show a toast or update error state here
      } finally {
        setIsSearching(false);
      }
    },
    [serverPagination.currentPage, serverPagination.itemsPerPage, filterParams]
  );

  // Function to handle assigning a test case to a test suite

  // Function to handle deleting a test case
  const handleDeleteTestCaseConfirm = async () => {
    if (!testCaseIdForDelete) {
      toast.error('No test case selected for deletion');
      return;
    }

    setIsLoadingDelete(true);

    try {
      // First, get the test case to find its test suite ID
      const testCase = data.find(tc => tc._id === testCaseIdForDelete);
      const testSuiteId = testCase?.testSuiteId;

      const response = await closeApiRequest<{
        success: boolean;
        message: string;
        data?: {
          testSuiteId?: string;
        };
      }>({
        method: 'delete',
        url: `/api/v1/testCases/deleteTestCase/${testCaseIdForDelete}`,
        headers: { 'Content-Type': 'application/json' },
      });

      if (response.message) {
        setOpenDeleteTestCaseModal(false);
        setData((prevData) =>
          prevData.filter((testCase) => testCase._id !== testCaseIdForDelete)
        );
        setTestCaseIdForDelete('');
        
        // Show success message
        toast.success('Test case deleted successfully');
        
        // If we have a testSuiteId, call the onTestCaseDeleted callback
        if (testSuiteId && onTestCaseDeleted) {
          await onTestCaseDeleted(testSuiteId);
        } else if (response.data?.testSuiteId && onTestCaseDeleted) {
          // Fallback to the testSuiteId from the response if available
          await onTestCaseDeleted(response.data.testSuiteId);
        }
      } else {
        toast.error(response.message || 'Failed to delete test case');
        setOpenDeleteTestCaseModal(false);
      }
    } catch (error) {
      console.error('Error deleting test case:', error);
      toast.error('An error occurred while deleting the test case');
      setOpenDeleteTestCaseModal(false);
    } finally {
      setIsLoadingDelete(false);
    }
  };

  // Handle search with debounce
  const debounceRef = React.useRef<NodeJS.Timeout | null>(null);

  const handleSearch = React.useCallback(
    (value: string) => {
      setSearchTerm(value);

      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }

      debounceRef.current = setTimeout(() => {
        // Reset to first page when searching
        getTestCasesList({
          search: value,
          page: 1,
          filters: filterParams,
        });
      }, 500); // 500ms debounce delay
    },
    [getTestCasesList, filterParams]
  );

  // Handle pagination changes
  const handlePageChange = React.useCallback(
    (newPage: number) => {
      getTestCasesList({
        search: searchTerm,
        page: newPage,
        limit: serverPagination.itemsPerPage,
        filters: filterParams,
      });
    },
    [getTestCasesList, searchTerm, serverPagination.itemsPerPage, filterParams]
  );

  // Handle page size changes
  const handlePageSizeChange = React.useCallback(
    (newPageSize: number) => {
      getTestCasesList({
        search: searchTerm,
        page: 1, // Reset to first page when changing page size
        limit: newPageSize,
        filters: filterParams,
      });
    },
    [getTestCasesList, searchTerm, filterParams]
  );

  // Handle filter application
  const handleApplyFilters = React.useCallback(
    (filters: FormData) => {
      setFilterParams(filters);
      setAddTestCaseToTestSuiteFilterModal(false); // Add this line to close the panel

      getTestCasesList({
        search: searchTerm,
        page: 1,
        filters,
      });
    },
    [getTestCasesList, searchTerm]
  );

  // Check if any filter is active
  const isFilterActive = React.useMemo(() => {
    return (
      filterParams.assignedToId !== '' ||
      (filterParams.priority && filterParams.priority.length > 0) ||
      (filterParams.typeOfTestCase && filterParams.typeOfTestCase.length > 0) ||
      (filterParams.status && filterParams.status.length > 0) ||
      filterParams.createdWithin !== ''
    );
  }, [filterParams]);

  // Handle filter reset
  const handleResetFilters = React.useCallback(() => {
    const defaultFilters: FormData = {
      assignedToId: '',
      priority: [],
      typeOfTestCase: [],
      status: [],
      createdWithin: '',
    };

    setFilterParams(defaultFilters);
    setAddTestCaseToTestSuiteFilterModal(false); // Add this line to close the panel

    getTestCasesList({
      search: searchTerm,
      page: 1,
      filters: defaultFilters,
    });
  }, [getTestCasesList, searchTerm]);

  // Function to get selected test case IDs
  const getSelectedTestCaseIds = React.useCallback(() => {
    try {
      // Return all persistently selected IDs instead of just current page
      return Array.from(persistentSelectedIds);
    } catch (error) {
      console.error('Error getting selected test case IDs:', error);
      return [];
    }
  }, [persistentSelectedIds]);

  // Function to clear all selections
  const clearSelections = React.useCallback(() => {
    setPersistentSelectedIds(new Set());
    setRowSelection({});
  }, []);

  // Provide the getSelectedTestCaseIds function to the parent component
  React.useEffect(() => {
    if (setGetSelectedTestCaseIds) {
      setGetSelectedTestCaseIds(getSelectedTestCaseIds);
    }
  }, [setGetSelectedTestCaseIds, getSelectedTestCaseIds]);

  // Provide the clearSelections function to the parent component
  React.useEffect(() => {
    if (setClearSelections) {
      setClearSelections(clearSelections);
    }
  }, [setClearSelections, clearSelections]);

  React.useEffect(() => {
    getTestCasesList();

    // Cleanup debounce timer on component unmount
    return () => {
      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
      }
    };
  }, [getTestCasesList]); // Add getTestCasesList to the dependency array

  return (
    <div className="space-y-4 mt-4">
      {/* Add style tags for animation and table alignment */}
      <style dangerouslySetInnerHTML={{ __html: animationStyles }} />
      <style dangerouslySetInnerHTML={{ __html: tableStyles }} />
      <div className="mb-4 flex items-center justify-between px-4">
        <div className="flex w-full items-center gap-2.5">
          <div className="flex-grow">
            <InputWithIcons
              className="bg-white"
              placeholder="Search Test Case by Title/ID"
              leftIcon={<Search className="h-4 w-4 text-gray-400" />}
              value={searchTerm}
              onChangeValue={handleSearch}
              rightIcon={
                isSearching ? (
                  <div className="h-4 w-4 animate-spin rounded-full border-2 border-gray-500 border-t-transparent" />
                ) : null
              }
            />
          </div>
          <FilterSidePanel
            isOpen={addTestCaseToTestSuiteFilterModal}
            setIsOpen={setAddTestCaseToTestSuiteFilterModal}
            onApplyFilters={handleApplyFilters}
            onResetFilters={handleResetFilters}
            initialFilters={filterParams}
            trigger={
              <Button variant="outline" className="flex items-center">
                <Filter className="h-4 w-4" />
                <span>Filter</span>
                {isFilterActive && (
                  <Badge className="ml-1 bg-purple-100 text-purple-700">
                    Active
                  </Badge>
                )}
              </Button>
            }
          />
        </div>
      </div>

      <div className="mx-4 overflow-x-auto rounded-md border">
        <div className="w-full overflow-x-auto">
          <div className="h-[545px] overflow-y-auto relative">
            {isSearching && (
              <div className="absolute inset-0 z-20 bg-white bg-opacity-80">
                <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                  <div className="h-6 w-6 animate-spin rounded-full border-2 border-gray-500 border-t-transparent" />
                </div>
              </div>
            )}
            <Table className="min-w-[650px] overflow-hidden rounded-t-md bg-white shadow-md md:min-w-full test-case-table">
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
                        className={`border-b transition-colors hover:bg-muted/50 data-[state=selected]:bg-muted ${
                          row.original._id === recentlyUpdatedId
                            ? 'row-updated'
                            : ''
                        }`}
                      >
                        {row.getVisibleCells().map((cell) => (
                          <TableCell key={cell.id} className="py-1">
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
                      className="h-[480px] py-1"
                    >
                      <div className="absolute inset-0 z-20 bg-white bg-opacity-80">
                        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                          <p className="text-gray-500 text-lg font-medium">
                            No test cases found
                          </p>
                        </div>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </div>
        {/* Pagination Controls */}
        <div className="flex items-center justify-between rounded-b-md bg-white px-4 py-2 shadow-sm">
          <div className="text-muted-foreground text-sm">
            {persistentSelectedIds.size} selected of{' '}
            {serverPagination.totalItems} total items
          </div>
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <Label>Rows per page</Label>
              <Select
                value={`${serverPagination.itemsPerPage}`}
                onValueChange={(value) => handlePageSizeChange(Number(value))}
              >
                <SelectTrigger className="w-20">
                  <SelectValue placeholder={serverPagination.itemsPerPage} />
                </SelectTrigger>
                <SelectContent>
                  {[2, 5, 11, 20, 50].map((pageSize) => (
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
                onClick={() =>
                  handlePageChange(serverPagination.currentPage - 1)
                }
                disabled={!serverPagination.hasPreviousPage}
              >
                <ChevronLeftIcon />
              </Button>
              <span className="mx-2 text-xs font-medium">
                Page {serverPagination.currentPage} of{' '}
                {serverPagination.totalPages || 1}
              </span>
              <Button
                variant="outline"
                size="icon"
                onClick={() =>
                  handlePageChange(serverPagination.currentPage + 1)
                }
                disabled={!serverPagination.hasNextPage}
              >
                <ChevronRightIcon />
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Edit Test Case Modal */}
      {testCaseIdForEdit && (
        <CustomModalWithCloseButton
          isOpen={openEditTestCaseModal}
          onClose={() => setOpenEditTestCaseModal(false)}
          width="w-[80vw]"
          height="h-[90vh]"
          showHeader={false}
        >
          <EditTestCase
            testCaseId={testCaseIdForEdit}
            onClose={() => setOpenEditTestCaseModal(false)}
            onUpdateSuccess={() => {
              // Set the recently updated ID to highlight the row
              setRecentlyUpdatedId(testCaseIdForEdit);

              // Refresh the data with current search term and filters
              getTestCasesList({
                search: searchTerm,
                page: serverPagination.currentPage,
                limit: serverPagination.itemsPerPage,
                filters: filterParams,
              });

              // Clear the recently updated ID after 2 seconds
              setTimeout(() => {
                setRecentlyUpdatedId('');
              }, 2000);
            }}
          />
        </CustomModalWithCloseButton>
      )}

      {/* Delete Test Case Dialog */}
      <DeleteDialog
        openDeleteModal={openDeleteTestCaseModal}
        onOpenChange={(open) => {
          setOpenDeleteTestCaseModal(open);
          if (!open) {
            // Reset loading state when dialog is closed
            setIsLoadingDelete(false);
          }
        }}
        onDelete={handleDeleteTestCaseConfirm}
        title={`Delete Test Case`}
        description="Are you sure you want to delete this test case? This action cannot be undone."
        isLoading={isLoadingDelete}
      />
    </div>
  );
}
