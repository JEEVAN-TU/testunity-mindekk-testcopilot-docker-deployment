'use client';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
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
import { closeApiRequest } from '@/utils/api-resolver/api';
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
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react';
import Link from 'next/link';
import * as React from 'react';
import { toast } from 'sonner';
import { z } from 'zod';
import {
  SelectedTestRunIds,
  TestRunItem,
  TestRunListResponse,
} from '../testPlanTypes';

export const testRunItemSchema = z.object({
  id: z.string(),
  testRunId: z.string(),
  title: z.string(),
  typeOfRun: z.array(z.string()),
  numberOfTests: z.number(),
  assignedTo: z.object({
    _id: z.string(),
    name: z.string(),
  }),
});

const columns = (): ColumnDef<z.infer<typeof testRunItemSchema>>[] => [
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
      <Link
        href={`/test-run/${row.original.id}`}
        className="text-xs font-medium hover:text-indigo-600"
      >
        <span className="text-xs font-medium">{row.original.testRunId}</span>
      </Link>
    ),
  },
  {
    accessorKey: 'title',
    header: 'Title',
    cell: ({ row }) => (
      <Link
        href={`/test-run/${row.original.id}`}
        className="text-xs font-medium hover:text-indigo-600"
      >
        {row.original.title}
      </Link>
    ),
  },
  {
    accessorKey: 'typeOfrun',
    header: 'Type Of Run',
    cell: () => <div className="text-xs">Manual</div>,
  },
  {
    accessorKey: 'NumberOftest',
    header: 'Number Of Test',
    cell: ({ row }) => (
      <div className="text-xs">{row.original.numberOfTests}</div>
    ),
  },
  {
    accessorKey: 'Assignto',
    header: 'Assign To',
    cell: ({ row }) => (
      <div className="text-xs">{row.original.assignedTo.name}</div>
    ),
  },
];

export default function AddTestRunDialog({
  open,
  onOpenChange,
  handalLinkTestRunToTestPlan,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  handalLinkTestRunToTestPlan: (selectedTestRunId: SelectedTestRunIds) => void;
}) {
  const [data, setData] = React.useState<TestRunItem[]>([]);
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

  const table = useReactTable({
    data,
    columns: columns(),
    state: {
      sorting,
      columnVisibility,
      rowSelection,
      columnFilters,
      pagination,
    },
    getRowId: (row) => row.id.toString(),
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
  });

  const getTestPlanList = async () => {
    const response = await closeApiRequest<TestRunListResponse>({
      method: 'get',
      url: '/api/v1/testRun/getTestRunDetails?onlyUnassignedToTestPlan=true',
      headers: { 'Content-Type': 'application/json' },
    });

    if (response.result && response.result.length > 0) {
      setData(response.result);
    } else {
      toast.error('Failed to get test run list');
    }
  };

  React.useEffect(() => {
    getTestPlanList();
  }, [open]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="h-[56vh] w-full max-w-full overflow-hidden p-6 sm:max-w-[700px]">
        <div className="flex h-full flex-col">
          <DialogHeader>
            <DialogTitle className="font-family-body leading-text-lg text-lg font-semibold tracking-[0%]">
              Add Test Run
            </DialogTitle>
          </DialogHeader>
          <h2 className="font-family-body leading-text-sm mt-4 mb-2 text-sm font-medium tracking-[0%]">
            Select Test Run
          </h2>
          {/* Main Table Area */}
          <div className="flex-1 overflow-hidden rounded-md border">
            <div className="flex h-full flex-col">
              <div className="flex-1 overflow-auto">
                <Table className="w-full">
                  <TableHeader>
                    {table.getHeaderGroups().map((headerGroup) => (
                      <TableRow key={headerGroup.id}>
                        {headerGroup.headers.map((header) => (
                          <TableHead
                            key={header.id}
                            className="p-2 text-xs font-semibold whitespace-nowrap"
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
                      table.getRowModel().rows.map((row) => (
                        <TableRow key={row.original.id}>
                          {row.getVisibleCells().map((cell) => (
                            <TableCell
                              key={cell.id}
                              className="p-2 text-xs whitespace-nowrap"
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
                          className="py-10 text-center"
                        >
                          No results.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>

              {/* Pagination Controls */}
              <div className="flex items-center justify-between border-t bg-white p-2 text-xs">
                <div className="text-muted-foreground">
                  {table.getFilteredSelectedRowModel().rows.length} of{' '}
                  {table.getFilteredRowModel().rows.length} rows selected
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-2">
                    <Label className="text-xs">Rows</Label>
                    <Select
                      value={`${table.getState().pagination.pageSize}`}
                      onValueChange={(value) =>
                        table.setPageSize(Number(value))
                      }
                    >
                      <SelectTrigger className="h-7 w-16 text-xs">
                        <SelectValue
                          placeholder={table.getState().pagination.pageSize}
                        />
                      </SelectTrigger>
                      <SelectContent>
                        {[5, 10, 15, 20].map((pageSize) => (
                          <SelectItem
                            key={pageSize}
                            value={`${pageSize}`}
                            className="text-xs"
                          >
                            {pageSize}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => table.previousPage()}
                      disabled={!table.getCanPreviousPage()}
                    >
                      <ChevronLeftIcon className="h-4 w-4" />
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => table.nextPage()}
                      disabled={!table.getCanNextPage()}
                    >
                      <ChevronRightIcon className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="mt-4 flex justify-between gap-2">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              className="h-8 text-xs"
            >
              Cancel
            </Button>
            <Button
              variant="secondary"
              className="h-8 text-xs"
              onClick={() => {
                const selectedIds = table
                  .getSelectedRowModel()
                  .rows.map((row) => row.original.id);
                handalLinkTestRunToTestPlan(selectedIds);
              }}
              disabled={Object.keys(rowSelection).length === 0}
            >
              Add to Test Plan
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
