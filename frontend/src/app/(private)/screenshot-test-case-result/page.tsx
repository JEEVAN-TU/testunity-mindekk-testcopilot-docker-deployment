'use client';

import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Textarea } from '@/components/ui/textarea';
import { screenshotProjectsAtom } from '@/context/screenshotAtoms/screenshotTestCaseAtom';
import { closeApiRequest } from '@/utils/api-resolver/api';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { useAtom } from 'jotai';
import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PencilIcon,
  Trash2Icon,
} from 'lucide-react';
import Image from 'next/image';
import * as React from 'react';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import ScreenshotTestViewTopBar from './screenshotTestViewTopBar';
import { CustomModalWithCloseButton } from '../all-test-cases/home/CustomModalWithCloseButton';
import EditTestCase from '../all-test-cases/home/EditTestCase';

type TestCase = {
  id: string;
  _id: string;
  title: string;
  type: string;
  steps: string;
  actualResult: string;
  expectedResult: string;
  screenshotUrl: string;
};
interface ResponseData {
  testCaseId?: string;
  projectId?: string;
  title?: string;
  /** The preferred test case type field */
  typeOfTestCase?: string;
  /** Fallback test case type field if typeOfTestCase is not available */
  type?: string;
  steps?: string[];
  actualResult?: string[];
  expectedResult?: string[];
  screenshotUrl?: string;
  _id?: string;
}

const convertResponseToTableFormat = (response: ResponseData): TestCase => {
  const data = response || {};

  console.log('project and testcaseId', data);

  const steps = Array.isArray(data.steps) ? data.steps : [];
  const actualResult = Array.isArray(data.actualResult)
    ? data.actualResult
    : [];
  const expectedResults = Array.isArray(data.expectedResult)
    ? data.expectedResult
    : [];

  return {
    id: data.testCaseId || 'Unknown ID',
    _id: data._id || 'Unknown Project ID',
    title: data.title || 'Untitled Test Case',
    type: data.typeOfTestCase || data.type || 'Functional',
    steps: steps.join('\n'),
    actualResult:
      actualResult.length > 0 ? actualResult.join('\n') : 'Not executed yet',
    expectedResult: expectedResults.join('\n'),
    screenshotUrl: data.screenshotUrl || '',
  };
};

type EditableCellProps = {
  value: string;
  rowId: string;
  updateCellValue: (rowId: string, newValue: string) => void;
};

const EditableCell: React.FC<EditableCellProps> = ({
  value,
  rowId,
  updateCellValue,
}) => {
  const [isEditing, setIsEditing] = React.useState(false);
  const [inputValue, setInputValue] = React.useState(value);

  const handleCancel = () => {
    setInputValue(value);
    setIsEditing(false);
  };

  const handleSave = () => {
    updateCellValue(rowId, inputValue);
    setIsEditing(false);
  };

  if (!isEditing) {
    return (
      <div
        className="h-full w-full cursor-pointer p-1 text-left align-top font-sans text-xs break-words whitespace-normal text-gray-600 hover:bg-gray-100"
        onClick={() => setIsEditing(true)}
      >
        {value}
      </div>
    );
  }

  return (
    <div className="relative h-full w-full p-1">
      <Textarea
        value={inputValue}
        onChange={(e) => setInputValue(e.target.value)}
        className="h-full w-full resize-none bg-white"
        style={{
          border: 'none',
          outline: 'none',
          boxShadow: 'none',
          boxSizing: 'border-box',
          overflowWrap: 'break-word',
          whiteSpace: 'pre-wrap',
        }}
      />
      <div className="absolute right-1 bottom-1 flex gap-2">
        <Button
          className="text-xs"
          variant="outline"
          size="sm"
          onClick={handleCancel}
        >
          Cancel
        </Button>
        <Button
          className="flex items-center gap-1 text-xs"
          variant="outline"
          size="sm"
          onClick={handleSave}
        >
          Save
          <CheckIcon className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
};

export default function ScreenshotTestCaseTable() {
  const [screenshotProjects] = useAtom(screenshotProjectsAtom);

  const [data, setData] = React.useState<TestCase[]>([]);
  const [loading, setLoading] = React.useState(true);
  const [pagination, setPagination] = React.useState({
    pageIndex: 0,
    pageSize: 5,
  });

  // Edit dialog state
  const [currentEditId, setCurrentEditId] = React.useState<string | null>(null);

  React.useEffect(() => {
    try {
      setLoading(true);

      if (screenshotProjects && screenshotProjects.length > 0) {
        console.log(
          'Processing test case responses from global state:',
          screenshotProjects
        );
        const newData = screenshotProjects.map((project, index) => {
          console.log(`Project ${index}:`, project);
          return convertResponseToTableFormat(project);
        });
        console.log('Converted data for table:', newData);
        setData(newData);
      } else {
        console.log('No test case responses available in global state');
      }
    } catch (error) {
      console.error('Error processing test cases:', error);
    } finally {
      setLoading(false);
    }
  }, [screenshotProjects]);

  const updateCellValue = (rowId: string, newValue: string) => {
    setData((prevData) =>
      prevData.map((item) =>
        item.id === rowId ? { ...item, actualResult: newValue } : item
      )
    );
    console.log(`Updated actual result for test case ${rowId}: ${newValue}`);
  };

  const columns: ColumnDef<TestCase>[] = [
    {
      id: 'select',
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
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
    },
    {
      accessorKey: 'id',
      header: 'ID',
      cell: ({ row }) => (
        <span className="p-1 text-left align-top font-sans text-xs break-words whitespace-normal text-gray-600 hover:bg-gray-100">
          {row.original.id}
        </span>
      ),
    },
    {
      accessorKey: 'title',
      header: 'Title',
      cell: ({ row }) => (
        <div className="p-1 text-left align-top font-sans text-xs break-words whitespace-normal text-gray-600 hover:bg-gray-100">
          {row.original.title}
        </div>
      ),
    },
    {
      accessorKey: 'type',
      header: 'Type',
      cell: ({ row }) => (
        <div className="p-1 text-left align-top font-sans text-xs break-words whitespace-normal">
          <span className="inline-flex items-center rounded-full bg-blue-50 px-2 py-1 text-xs font-medium text-blue-700 ring-1 ring-inset ring-blue-700/10">
            {row.original.type}
          </span>
        </div>
      ),
    },
    {
      accessorKey: 'steps',
      header: 'Steps',
      cell: ({ row }) => (
        <ol
          className="list-inside list-decimal p-2 text-left align-top font-sans text-xs whitespace-pre-wrap text-gray-600 hover:bg-gray-100"
          style={{ lineHeight: '1.5' }}
        >
          {row.original.steps.split('\n').map((step, index) => (
            <li key={index}>{step}</li>
          ))}
        </ol>
      ),
    },
    {
      accessorKey: 'expectedResult',
      header: 'Expected Result',
      cell: ({ row }) => (
        <div
          className="p-1 text-left align-top font-sans text-xs break-words whitespace-normal text-gray-600 hover:bg-gray-100"
          style={{ lineHeight: '1.5' }}
        >
          {row.original.expectedResult}
        </div>
      ),
    },
    {
      accessorKey: 'actualResult',
      header: 'Actual Result',
      cell: ({ row }) => (
        <EditableCell
          value={row.original.actualResult}
          rowId={row.original.id}
          updateCellValue={updateCellValue}
        />
      ),
    },
    {
      accessorKey: 'screenshotUrl',
      header: 'Screenshot',
      cell: ({ row }) => (
        <div className="p-1 text-left align-top font-sans text-xs break-words whitespace-normal text-gray-600 hover:bg-gray-100">
          <div className="flex flex-col items-start gap-2">
            {row.original.screenshotUrl && (
              <a
                href={row.original.screenshotUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group relative h-16 w-24 overflow-hidden rounded border border-gray-200 transition-all hover:border-blue-400"
                title="Click to view full image"
              >
                <div className="bg-opacity-0 group-hover:bg-opacity-30 absolute inset-0 z-10 flex items-center justify-center bg-black opacity-0 transition-all group-hover:opacity-100">
                  <span className="bg-opacity-80 rounded bg-white px-1 py-0.5 text-[10px] font-medium text-gray-800">
                    View
                  </span>
                </div>
                <Image
                  src={row.original.screenshotUrl}
                  alt="Screenshot"
                  fill
                  className="object-cover transition-transform group-hover:scale-105"
                  sizes="96px"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                    const parent = target.parentElement;
                    if (parent) {
                      parent.classList.add('bg-gray-100');
                      parent.innerHTML +=
                        '<div class="flex h-full w-full items-center justify-center text-[10px] text-gray-500">Image unavailable</div>';
                    }
                  }}
                />
              </a>
            )}
          </div>
        </div>
      ),
    },
    {
      id: 'actions',
      header: 'Action',
      cell: ({ row }) => {
        const testCaseId = row.original._id;

        return (
          <div className="mt-2 flex items-center gap-2 hover:bg-transparent">
            <PencilIcon
              className="h-3 w-3 cursor-pointer text-gray-400 hover:opacity-80 hover:text-blue-600 transition-colors"
              onClick={(e) => {
                e.stopPropagation();
                console.log(
                  'Edit button clicked for screenshot test case:',
                  testCaseId
                );
                setCurrentEditId(testCaseId);
              }}
            />
            <Trash2Icon
              className="h-3 w-3 cursor-pointer text-gray-400 hover:opacity-80 hover:text-red-600 transition-colors"
              onClick={(e) => {
                e.stopPropagation();
                handleDeleteRow(row.original.id, row.original._id);
              }}
            />
          </div>
        );
      },
    },
  ];

  const table = useReactTable({
    data,
    columns,
    getRowId: (row) => row.id,
    state: { pagination },
    onPaginationChange: setPagination,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    enableRowSelection: true,
  });

  async function handleDeleteRow(id: string, _id: string) {
    try {
      // Make API call to delete the test case from the backend
      const response = await closeApiRequest<{
        message: string;
        success: boolean;
      }>({
        method: 'delete',
        url: `/api/v1/screenshot/deleteScreenshotTestCases/${_id}`,
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.success) {
        throw new Error('Failed to delete test case');
      }

      // Only update the UI if the backend deletion was successful
      setData((prev) => prev.filter((row) => row.id !== id));

      // Show success message
      toast.success('Test case deleted successfully');
    } catch (error) {
      console.error('Error deleting test case:', error);
      toast.error('Failed to delete test case. Please try again.');
    }
  }

  function exportToExcel(dataToExport: TestCase[]) {
    const ws = XLSX.utils.json_to_sheet(dataToExport);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'ScreenshotTestCases');
    XLSX.writeFile(wb, 'screenshot-test-cases.xlsx');
  }

  function exportToXray(dataToExport: TestCase[]) {
    if (!dataToExport || dataToExport.length === 0) {
      toast.error('No test cases to export');
      return;
    }

    try {
      // Prepare data for Xray CSV import format
      const xrayData: Record<string, string>[] = [];

      dataToExport.forEach((testCase) => {
        const steps = testCase.steps.split('\n').filter((step) => step.trim());

        if (steps.length === 0) {
          xrayData.push({
            'Issue Type': 'Test',
            'Test Type': 'Manual',
            Summary: testCase.title,
            Description: `Test Case ID: ${testCase.id}\nType: ${testCase.type}`,
            Priority: 'Medium',
            Step: '',
            Data: '',
            'Expected Result': testCase.expectedResult || '',
          });
        } else {
          steps.forEach((step, index) => {
            xrayData.push({
              'Issue Type': 'Test',
              'Test Type': 'Manual',
              Summary: testCase.title,
              Description:
                index === 0
                  ? `Test Case ID: ${testCase.id}\nType: ${testCase.type}`
                  : '',
              Priority: 'Medium',
              Step: step.trim(),
              Data: '',
              'Expected Result':
                index === steps.length - 1 ? testCase.expectedResult || '' : '',
            });
          });
        }
      });

      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet(xrayData);

      ws['!cols'] = [
        { wch: 12 },
        { wch: 12 },
        { wch: 40 },
        { wch: 50 },
        { wch: 10 },
        { wch: 50 },
        { wch: 20 },
        { wch: 50 },
      ];

      XLSX.utils.book_append_sheet(wb, ws, 'Xray Test Cases');

      const dateString = new Date().toISOString().split('T')[0];
      const fileName = `Xray_Screenshot_TestCases_${dateString}.xlsx`;

      XLSX.writeFile(wb, fileName);
      toast.success(`Xray export successful: ${fileName}`);
    } catch (error) {
      console.error('Error exporting to Xray:', error);
      toast.error('Failed to export to Xray. Please try again.');
    }
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      <ScreenshotTestViewTopBar
        onExportToExcel={() => exportToExcel(data)}
        onExportToXray={() => exportToXray(data)}
      />
      <div className="flex-1 overflow-hidden bg-[#FAFAFA] px-2">
        <div className="flex h-full flex-col">
          <div className="ml-3 pt-3 pb-2 flex items-center gap-3">
            <h2 className="text-xl font-semibold text-gray-800">
              Screenshot Test Cases
            </h2>
            {!loading && data.length > 0 && (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800 border border-blue-200">
                {data.length} {data.length === 1 ? 'test case' : 'test cases'}{' '}
                generated
              </span>
            )}
          </div>
          <div className="mx-4 flex flex-1 flex-col rounded-lg border border-gray-200 bg-white shadow-sm">
            <div className="flex h-full flex-col">
              {/* Scrollable table container */}
              <div
                className="flex-1 overflow-auto"
                style={{ maxHeight: 'calc(100vh - 250px)' }}
              >
                {loading ? (
                  <div className="flex h-full items-center justify-center">
                    <div className="text-center">
                      <div className="mx-auto mb-2 h-6 w-6 animate-spin rounded-full border-2 border-gray-300 border-t-blue-600"></div>
                      <p className="text-sm text-gray-500">
                        Loading test cases...
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="min-w-[990px]">
                    <Table>
                      <TableHeader className="sticky top-0 z-10 bg-[#FAFAFA]">
                        {table.getHeaderGroups().map((headerGroup) => (
                          <TableRow key={headerGroup.id}>
                            {headerGroup.headers.map((header, index) => {
                              const widthClasses = [
                                'w-[40px]', // select
                                'w-[80px]', // id
                                'w-[150px]', // title
                                'w-[120px]', // preCondition
                                'w-[200px]', // steps
                                'w-[150px]', // actualResult
                                'w-[150px]', // expectedResult
                                'w-[100px]', // passFail
                                'w-[120px]', // screenshot
                                'w-[80px]', // actions
                              ];
                              return (
                                <TableHead
                                  key={header.id}
                                  className={`${widthClasses[index]} py-3 text-left text-xs font-semibold break-words whitespace-normal text-gray-700`}
                                >
                                  {header.isPlaceholder
                                    ? null
                                    : flexRender(
                                        header.column.columnDef.header,
                                        header.getContext()
                                      )}
                                </TableHead>
                              );
                            })}
                          </TableRow>
                        ))}
                      </TableHeader>
                      <TableBody>
                        {table.getRowModel().rows?.length ? (
                          table.getRowModel().rows.map((row, index) => (
                            <TableRow
                              key={`${row.id}-${index}`}
                              data-state={row.getIsSelected() && 'selected'}
                            >
                              {row.getVisibleCells().map((cell, index) => {
                                const widthClasses = [
                                  'w-[40px]', // select
                                  'w-[80px]', // id
                                  'w-[150px]', // title
                                  'w-[120px]', // preCondition
                                  'w-[200px]', // steps
                                  'w-[150px]', // actualResult
                                  'w-[150px]', // expectedResult
                                  'w-[100px]', // passFail
                                  'w-[120px]', // screenshot
                                  'w-[80px]', // actions
                                ];
                                return (
                                  <TableCell
                                    key={cell.id}
                                    className={`${widthClasses[index]} p-2 text-left align-top text-xs break-words whitespace-normal hover:bg-gray-100`}
                                  >
                                    {flexRender(
                                      cell.column.columnDef.cell,
                                      cell.getContext()
                                    )}
                                  </TableCell>
                                );
                              })}
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell
                              colSpan={columns.length}
                              className="h-24 text-center"
                            >
                              {loading
                                ? 'Loading test cases...'
                                : 'No test cases available. Generate test cases to see them here.'}
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>
                )}
              </div>

              {/* Pagination - fixed at bottom */}
              <div className="sticky bottom-0 border-t bg-white">
                <div className="overflow-x-auto">
                  <div className="min-w-[990px] px-4 py-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => table.previousPage()}
                          disabled={!table.getCanPreviousPage()}
                        >
                          <ChevronLeftIcon className="mr-1 h-4 w-4" />
                          Previous
                        </Button>
                      </div>
                      <div className="flex items-center gap-1">
                        {Array.from({ length: table.getPageCount() }).map(
                          (_, index) => {
                            const currentPage =
                              table.getState().pagination.pageIndex;
                            const totalPage = table.getPageCount();
                            if (
                              index === 0 ||
                              index === totalPage - 1 ||
                              (index >= currentPage - 1 &&
                                index <= currentPage + 1)
                            ) {
                              return (
                                <Button
                                  key={index}
                                  size="sm"
                                  variant={
                                    index === currentPage
                                      ? 'secondary'
                                      : 'outline'
                                  }
                                  onClick={() => table.setPageIndex(index)}
                                  className="px-3 text-xs"
                                >
                                  {index + 1}
                                </Button>
                              );
                            }
                            if (
                              (index === currentPage - 2 && index > 1) ||
                              (index === currentPage + 2 &&
                                index < totalPage - 2)
                            ) {
                              return (
                                <span
                                  key={`ellipsis-${index}`}
                                  className="px-1 text-sm text-gray-400"
                                >
                                  ...
                                </span>
                              );
                            }
                            return null;
                          }
                        )}
                      </div>
                      <div>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => table.nextPage()}
                          disabled={!table.getCanNextPage()}
                        >
                          Next
                          <ChevronRightIcon className="ml-1 h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
              {/* End Pagination */}
            </div>
          </div>
        </div>
      </div>

      {/* Edit Dialog - Rendered outside table */}
      {currentEditId && (
        <CustomModalWithCloseButton
          isOpen={!!currentEditId}
          onClose={() => {
            setCurrentEditId(null);
            // Optionally refresh data after editing
          }}
          width="w-[80vw]"
          height="h-[90vh]"
          showHeader={false}
        >
          <EditTestCase
            testCaseId={currentEditId}
            onClose={() => {
              setCurrentEditId(null);
            }}
          />
        </CustomModalWithCloseButton>
      )}
    </div>
  );
}
