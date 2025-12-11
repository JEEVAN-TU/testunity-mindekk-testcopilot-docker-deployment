/* eslint-disable @typescript-eslint/no-unused-vars */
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
import { MoreHorizontal } from 'lucide-react';
import * as React from 'react';
import { z } from 'zod';

import { DeleteDialog } from '@/components/custom/deleteDialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import Image from 'next/image';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { closeApiRequest, openApiRequest } from '@/utils/api-resolver/api';
import { toast } from 'sonner';
import {
  LinkTestRunResponse,
  LinkedTestRunResponse,
  TestPlanItem,
  TestPlanListResponse,
  TestRun,
  testRunItemSchema,
} from '../testPlanTypes';
// import { formatDateToReadable } from '@/lib/formatDateToReadable'
import Link from 'next/link';
// import { getRemainingDays } from '../helper'
import CreateTestPlanModal from '../CreateTestPlanModal';
import LinkedTestRunHeader from './linkedTestRunHeader';
import { useRouter } from 'next/navigation';
import CreateTestRunForm, {
  FormValues,
} from '../../test-run/createTestRunForm';
import { formatTestSuitesForEdit } from '../../test-run/helper';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

interface TableMeta<TData> {
  testPlan: TestPlanItem;
}

const columns = (
  setOpenDeleteModal: React.Dispatch<React.SetStateAction<boolean>>,
  setRowSelection: React.Dispatch<React.SetStateAction<TestPlanItem>>,
  setIsEdit: React.Dispatch<React.SetStateAction<boolean>>,
  setOpenEditModal: React.Dispatch<React.SetStateAction<boolean>>,
  router: ReturnType<typeof useRouter>,
  setSelectedTestRun: React.Dispatch<React.SetStateAction<TestRun | null>>,
  setOpenEditTestRunModal: React.Dispatch<React.SetStateAction<boolean>>
): ColumnDef<z.infer<typeof testRunItemSchema>>[] => [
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
    size: 50, // Fixed width for checkbox column
  },
  {
    accessorKey: 'id',
    header: 'ID',
    cell: ({ row }) => (
      <span className="font-family-body leading-text-sm text-sm text-[#181D27] hover:text-[#5A3EA1] font-medium tracking-[0%]">
        <Link
          href={`/test-run/${row.original._id}`}
          className="hover:underline hover:decoration-[#5A3EA1] hover:underline-offset-2 transition duration-200"
        >
          {row.original.testRunId}
        </Link>
      </span>
    ),
    size: 100, // Fixed width for ID column
  },
  {
    accessorKey: 'title',
    header: () => (
      <div className="flex items-center gap-2">
        <span>Title</span>
        <Image
          src="/icon/question-mark.svg"
          alt="duration"
          width={12}
          height={12}
          className="h-3 w-3"
        />
      </div>
    ),
    cell: ({ row }) => (
      <div className="flex flex-col space-y-1">
        <Link
          href={`/test-run/${row.original._id}`}
          className="font-sans text-sm font-medium text-[#181D27] hover:text-[#5A3EA1] transition-colors"
        >
          {row.original.title}
        </Link>
        {row.original.description && (
          <p
            className="text-sm font-normal text-[#535862] line-clamp-2 overflow-hidden text-ellipsis"
            title={row.original.description}
          >
            {row.original.description}
          </p>
        )}
      </div>
    ),
    size: 250,
  },
  {
    accessorKey: 'duration',
    header: () => (
      <div className="flex items-center gap-2">
        <span>Duration</span>
        <Image
          src="/icon/chevron-selector-vertical.svg"
          alt="duration"
          width={12}
          height={12}
          className="h-3 w-3"
        />
      </div>
    ),
    cell: ({ row, table }) => {
      const meta = table.options.meta as TableMeta<typeof row.original>;
      const startDate = meta.testPlan?.startDate;
      const endDate = meta.testPlan?.endDate;

      const formatDate = (dateString: string) => {
        if (!dateString) return 'Not set';
        return new Date(dateString).toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
          year: 'numeric',
        });
      };

      const getRemainingDays = (start: string, end: string) => {
        if (!start || !end) return null;
        const startDate = new Date(start);
        const endDate = new Date(end);
        const today = new Date();
        today.setHours(0, 0, 0, 0);

        // If end date is before today, return negative days
        const diffTime = endDate.getTime() - today.getTime();
        return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      };

      const remainingDays =
        startDate && endDate ? getRemainingDays(startDate, endDate) : null;

      return (
        <div className="flex items-center space-x-2">
          <div className="flex flex-col">
            <span className="text-sm font-normal text-[#535862]">
              {startDate && endDate
                ? `${formatDate(startDate)} - ${formatDate(endDate)}`
                : 'Duration not set'}
            </span>
            {remainingDays !== null && (
              <Badge
                variant="outline"
                className={`mt-1 w-fit ${
                  remainingDays < 0
                    ? 'bg-red-50 text-red-700 border-red-200'
                    : 'bg-purple-50 text-purple-700 border-purple-200'
                }`}
              >
                {remainingDays < 0
                  ? `Overdue by ${Math.abs(remainingDays)} days`
                  : `${remainingDays} days left`}
              </Badge>
            )}
          </div>
        </div>
      );
    },
    size: 200,
  },
  {
    accessorKey: 'tags',
    header: 'Tags',
    cell: ({ row, table }) => {
      const tags = row.original.tags || [];

      if (tags.length === 0)
        return <span className="text-sm font-normal text-[#535862]">N/A</span>;

      return (
        <div className="flex flex-wrap gap-1.5">
          {tags.slice(0, 2).map((tag) => (
            <Badge
              key={tag}
              variant="outline"
              className="bg-gray-50 text-gray-600 border-gray-200 text-xs px-2 py-0.5"
            >
              {tag}
            </Badge>
          ))}
          {tags.length > 2 && (
            <Badge
              variant="outline"
              className="bg-gray-100 text-gray-500 border-gray-200 text-xs px-2 py-0.5"
            >
              +{tags.length - 2}
            </Badge>
          )}
        </div>
      );
    },
    size: 200,
  },
  {
    accessorKey: 'owner',
    header: () => (
      <div className="flex items-center gap-2">
        <span>Owner</span>
        <Image
          src="/icon/chevron-selector-vertical.svg"
          alt="duration"
          width={12}
          height={12}
          className="h-3 w-3"
        />
      </div>
    ),
    cell: ({ row }) => {
      const ownerName = row.original.createdBy?.name || 'N/A';
      const displayName =
        ownerName.length > 15 ? `${ownerName.substring(0, 15)}...` : ownerName;

      return (
        <div className="text-sm font-normal text-[#535862]" title={ownerName}>
          {displayName}
        </div>
      );
    },
    size: 150,
  },
  {
    accessorKey: 'progress',
    header: () => (
      <div className="flex items-center gap-2">
        <span>Progress</span>
        <Image
          src="/icon/chevron-selector-vertical.svg"
          alt="duration"
          width={12}
          height={12}
          className="h-3 w-3"
        />
      </div>
    ),
    cell: ({ row }) => {
      const progress = row.original.progress || 0;
      const status =
        progress === 100
          ? 'Complete'
          : progress > 0
            ? 'In Progress'
            : 'Not Started';

      return (
        <div className="flex items-center gap-2">
          <div className="w-full max-w-[100px] bg-gray-100 rounded-full h-2">
            <div
              className={`h-full rounded-full ${
                progress === 100 ? 'bg-green-500' : 'bg-[#5A3EA1]'
              }`}
              style={{ width: `${progress}%` }}
            />
          </div>
          <span className="text-sm font-medium text-gray-700">{progress}%</span>
        </div>
      );
    },
    size: 200,
  },
  {
    accessorKey: 'status',
    header: 'Status',
    cell: ({ row }) => {
      const progress = row.original.progress || 0;
      const status =
        progress === 100
          ? 'Complete'
          : progress > 0
            ? 'In Progress'
            : 'Not Started';

      return (
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            className="h-8 text-sm border-1 border-[#D5D7DA] font-semibold text-[#414651] rounded-[8px]"
          >
            {status}
          </Button>
        </div>
      );
    },
    size: 120,
  },
  {
    id: 'actions',
    cell: ({ row }) => (
      <div className="flex justify-end">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" className="h-8 w-8 p-0 text-[#A4A7AE]">
              <span className="sr-only">Open menu</span>
              <MoreHorizontal className="h-4 w-4" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-40">
            <DropdownMenuLabel>Actions</DropdownMenuLabel>
            <DropdownMenuItem
              onClick={() => {
                // Navigate to test run details page
                router.push(`/test-run/${row.original._id}`);
              }}
            >
              View Details
            </DropdownMenuItem>
            <DropdownMenuItem
              onClick={() => {
                // Open edit modal with test run data
                setSelectedTestRun(row.original);
                setOpenEditTestRunModal(true);
              }}
            >
              Edit
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="text-red-600 focus:text-red-600 focus:bg-red-50"
              onClick={() => {
                // Open delete confirmation modal
                setSelectedTestRun(row.original);
                setOpenDeleteModal(true);
              }}
            >
              Delete
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    ),
    size: 80,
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
  __v: 0,
  progress: 0,
};

export default function LinkedPlanTable({
  activeTestPlansId,
  testPlan,
}: {
  activeTestPlansId: string;
  testPlan: TestPlanItem;
}) {
  const router = useRouter();
  const [data, setData] = React.useState<TestRun[]>([]);
  const [rowSelection, setRowSelection] = React.useState({});
  const [columnVisibility, setColumnVisibility] =
    React.useState<VisibilityState>({});
  const [columnFilters, setColumnFilters] = React.useState<ColumnFiltersState>(
    []
  );
  const [sorting, setSorting] = React.useState<SortingState>([]);
  const [pagination, setPagination] = React.useState({
    pageIndex: 0,
    pageSize: 5,
  });
  const [openDeleteModal, setOpenDeleteModal] = React.useState(false);
  const [selectedRows, setSelectedRows] =
    React.useState<TestPlanItem>(defaultTestPlanItem);
  const [, setIsEdit] = React.useState<boolean>(false);
  const [openEditModal, setOpenEditModal] = React.useState<boolean>(false);
  const [openAddtestRunListModal, setOpenAddtestRunListModal] =
    React.useState<boolean>(false);
  const [selectedTestRun, setSelectedTestRun] = React.useState<TestRun | null>(
    null
  );
  const [openEditTestRunModal, setOpenEditTestRunModal] =
    React.useState<boolean>(false);
  const [isDeleting, setIsDeleting] = React.useState(false);

  const table = useReactTable({
    data,
    columns: columns(
      setOpenDeleteModal,
      setSelectedRows,
      setIsEdit,
      setOpenEditModal,
      router,
      setSelectedTestRun,
      setOpenEditTestRunModal
    ),
    state: {
      sorting,
      columnVisibility,
      rowSelection,
      columnFilters,
      pagination,
    },
    getRowId: (row, index) => {
      // Use _id as primary key since it's unique for each test run
      // testPlanId is not unique as multiple test runs can be linked to the same test plan
      if (row._id) {
        return row._id.toString();
      }
      // Fallback to testRunId if _id is missing
      if (row.testRunId) {
        return row.testRunId.toString();
      }
      // Final fallback to index for uniqueness
      return `row-${index}`;
    },
    onRowSelectionChange: setRowSelection,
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
    columnResizeMode: 'onChange',
    enableColumnResizing: false,
    meta: {
      testPlan: testPlan,
    } as TableMeta<TestRun>,
  });

  const getTestPlanLinkedList = React.useCallback(async () => {
    try {
      const response = await closeApiRequest<LinkedTestRunResponse>({
        method: 'get',
        url: `/api/v1/testRun/getTestRunsByTestPlanId/${activeTestPlansId}`,
        headers: { 'Content-Type': 'application/json' },
      });

      if (response?.data?.length > 0) {
        setData(response.data);
        // Clear row selection when new data is loaded to prevent stale ID errors
        setRowSelection({});
      } else {
        setData([]);
        setRowSelection({});
        toast.error('No linked test runs found for this Test Plan.');
      }
    } catch (error) {
      console.error('Error fetching linked test runs:', error);
      setData([]);
      setRowSelection({});
      toast.error('Something went wrong while fetching test runs!');
    }
  }, [activeTestPlansId]);

  React.useEffect(() => {
    getTestPlanLinkedList();
  }, [getTestPlanLinkedList]);

  // Clear invalid row selections when data changes
  // This prevents errors when row IDs in selection state don't exist in current data
  React.useEffect(() => {
    if (data.length === 0) {
      // Clear all selections if data is empty
      setRowSelection({});
      return;
    }

    // Get all valid row IDs from current data
    const validRowIds = new Set(
      data
        .map((row) => {
          if (row._id) return row._id.toString();
          if (row.testRunId) return row.testRunId.toString();
          return null;
        })
        .filter(Boolean) as string[]
    );

    // Check if any current selections are invalid
    const currentSelectionKeys = Object.keys(rowSelection);
    const hasInvalidSelections = currentSelectionKeys.some(
      (key) => !validRowIds.has(key)
    );

    // Only update if there are invalid selections
    if (hasInvalidSelections) {
      const validSelections = currentSelectionKeys.reduce(
        (acc, key) => {
          if (validRowIds.has(key)) {
            acc[key] = rowSelection[key];
          }
          return acc;
        },
        {} as Record<string, boolean>
      );
      setRowSelection(validSelections);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]); // Only depend on data, not rowSelection to avoid loops

  const handleDelete = async () => {
    if (!selectedTestRun) {
      toast.error('No test run selected');
      return;
    }

    try {
      setIsDeleting(true);

      // Unlink test run from test plan (not deleting the test run itself, just removing the link)
      const response = await closeApiRequest<{
        success: boolean;
        message?: string;
      }>({
        method: 'delete',
        url: `/api/v1/testPlan/removeTestRunFromTestPlan/${activeTestPlansId}/${selectedTestRun._id}`,
        headers: { 'Content-Type': 'application/json' },
      });

      if (response.success) {
        toast.success('Test run removed from test plan successfully');
        setOpenDeleteModal(false);
        setSelectedTestRun(null);
        // Refresh the list
        getTestPlanLinkedList();
      } else {
        toast.error('Failed to remove test run from test plan');
      }
    } catch (error) {
      console.error('Error removing test run:', error);
      toast.error('Something went wrong while removing test run');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleEditTestRunSuccess = () => {
    toast.success('Test run updated successfully');
    setOpenEditTestRunModal(false);
    setSelectedTestRun(null);
    // Refresh the list
    getTestPlanLinkedList();
  };

  const handalLinkTestRunToTestPlan = async (selectedTestRunId: string[]) => {
    try {
      const response = await closeApiRequest<LinkTestRunResponse>({
        method: 'post',
        url: `/api/v1/testPlan/assignTestRunsToTestPlan/${activeTestPlansId}`,
        data: { testRunIds: [...selectedTestRunId] },
        headers: { 'Content-Type': 'application/json' },
      });

      if (response.success) {
        toast.success(`${response.message}`);
        setOpenAddtestRunListModal(false);
        getTestPlanLinkedList();
      } else {
        toast.error('Something went wrong');
      }
    } catch (error) {
      toast.error('Failed to assign test runs');
      console.error('API Error:', error);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <LinkedTestRunHeader
        open={openAddtestRunListModal}
        onOpenChange={setOpenAddtestRunListModal}
        handalLinkTestRunToTestPlan={handalLinkTestRunToTestPlan}
        testLinkedCount={
          Array.isArray(data) && data.length > 0 ? data.length : 0
        }
        testPlanStatus={testPlan?.status}
      />
      <div className="flex-1 mx-4 overflow-auto">
        <div className="h-full rounded-lg border flex flex-col bg-white box-shadow: 0px 1px 2px 0px var(--ColorsEffectsShadowsshadow-xs);">
          <div className="flex-1 overflow-auto">
            <div className="min-w-max w-full">
              <Table>
                <TableHeader className="bg-gray-50">
                  {table.getHeaderGroups().map((headerGroup) => (
                    <TableRow key={headerGroup.id}>
                      {headerGroup.headers.map((header) => (
                        <TableHead
                          key={header.id}
                          className="sticky top-0 bg-[#FAFAFA] z-10 whitespace-nowrap px-4 py-3 text-left text-xs font-medium text-gray-500 capitalize tracking-wider"
                          style={{
                            width: header.getSize(),
                            minWidth: header.getSize(),
                            maxWidth: header.getSize(),
                          }}
                        >
                          {header.isPlaceholder
                            ? null
                            : flexRender(
                                header.column.columnDef.header,
                                header.getContext()
                              )}
                        </TableHead>
                      ))}
                    </TableRow>
                  ))}
                </TableHeader>
                <TableBody>
                  {table.getRowModel().rows?.length ? (
                    table.getRowModel().rows.map((row) => (
                      <TableRow
                        key={row.id}
                        data-state={row.getIsSelected() && 'selected'}
                        className="hover:bg-gray-50"
                      >
                        {row.getVisibleCells().map((cell) => (
                          <TableCell
                            key={cell.id}
                            className="px-4 py-3 text-sm text-gray-900 whitespace-nowrap overflow-hidden text-ellipsis"
                            style={{
                              maxWidth: cell.column.getSize(),
                            }}
                          >
                            {flexRender(
                              cell.column.columnDef.cell,
                              cell.getContext()
                            )}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  ) : (
                    <TableRow>
                      <TableCell
                        colSpan={table.getAllColumns().length}
                        className="h-[200px] text-center w-full"
                      >
                        <p className="text-gray-500 text-lg font-medium">
                          No linked test runs found
                        </p>
                        <p className="text-gray-400 text-sm mt-1">
                          Create or link test runs to this test plan
                        </p>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </div>
          {/* Pagination Controls */}
          <div className="flex items-center justify-between rounded-b-md bg-white px-4 py-3 border-t border-gray-200">
            <Button
              variant="outline"
              size="sm"
              className="h-8 px-3"
              onClick={() => table.previousPage()}
              disabled={!table.getCanPreviousPage()}
            >
              Previous
            </Button>

            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(5, table.getPageCount()) }).map(
                (_, i) => {
                  const pageNumber =
                    Math.max(
                      1,
                      Math.min(
                        table.getPageCount() - 4,
                        table.getState().pagination.pageIndex
                      )
                    ) + i;

                  if (pageNumber > table.getPageCount()) return null;

                  return (
                    <Button
                      key={pageNumber}
                      variant={
                        table.getState().pagination.pageIndex + 1 === pageNumber
                          ? 'default'
                          : 'outline'
                      }
                      size="sm"
                      className="h-8 w-8 p-0 hover:bg-[#E9EAEB] bg-[#E9EAEB] text-[#252B37]"
                      onClick={() => table.setPageIndex(pageNumber - 1)}
                    >
                      {pageNumber}
                    </Button>
                  );
                }
              )}
            </div>

            <Button
              variant="outline"
              size="sm"
              className="h-8 px-3"
              onClick={() => table.nextPage()}
              disabled={!table.getCanNextPage()}
            >
              Next
            </Button>
          </div>
        </div>
      </div>

      {/* Modals */}
      <DeleteDialog
        openDeleteModal={openDeleteModal}
        onOpenChange={setOpenDeleteModal}
        onDelete={handleDelete}
        title="Remove Test Run from Test Plan"
        description="Are you sure you want to remove this test run from the test plan? This won't delete the test run itself."
        isLoading={isDeleting}
      />
      <CreateTestPlanModal
        isEdit={true}
        editedData={selectedRows}
        isOpen={openEditModal}
        setIsOpen={setOpenEditModal}
      />
      {openEditTestRunModal && selectedTestRun && (
        <CreateTestRunForm
          isOpen={openEditTestRunModal}
          closeModal={(open) => setOpenEditTestRunModal(open)}
          initialData={{
            testRunId: selectedTestRun._id,
            title: selectedTestRun.title,
            description: selectedTestRun.description,
            tags: selectedTestRun.tags || [],
            state: [selectedTestRun.state || 'active'],
            configurations: selectedTestRun.configurations || [],
            assignTo: [''],
            bugTrackingTool: [selectedTestRun.bugTrackingTool || ''],
            testSuites: formatTestSuitesForEdit(
              (selectedTestRun.testSuites || []).map((suite) => ({
                suiteId: suite._id,
                testCases: (suite.testCases || []).map((tc) => ({
                  testCaseId: tc.testCaseId || tc._id,
                })),
              }))
            ),
            typeOfRun: selectedTestRun.typeOfRun || ['sanity'],
            operatingSystem: [],
            browser: [],
          }}
          isEdit={true}
          onSuccess={handleEditTestRunSuccess}
        />
      )}
    </div>
  );
}
