'use client';

import * as React from 'react';
import * as XLSX from 'xlsx';
import { toast } from 'sonner';
import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PencilIcon,
  Trash2Icon,
} from 'lucide-react';
import {
  ColumnDef,
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
  flexRender,
} from '@tanstack/react-table';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Checkbox } from '@/components/ui/checkbox';
import TestViewTopBar from './jiraTestViewTopBar';
import { useAtom } from 'jotai';
import { TestCaseResponse } from '@/context/figmaAtoms/testCasesAtom';
import {
  jiraTestCaseResponseAtom,
  JiraTestCaseResponse,
} from '@/context/jiraProjectAtoms/jiraTestCaseResponseAtom';

interface TestCase {
  id: string;
  title: string;
  type: string;
  steps: string;
  actualResult: string;
  expectedResult: string;
  source: string;
  figmaUrl: string;
}

const convertResponseToTableFormat = (
  response: TestCaseResponse | JiraTestCaseResponse
): TestCase => {
  const data = response || ({} as TestCaseResponse | JiraTestCaseResponse);

  // Handle steps - they might be an array of strings or an array of TestCaseStep objects
  const steps = Array.isArray(data.steps)
    ? data.steps.map((step) =>
        typeof step === 'string'
          ? step
          : 'stepDescription' in step
            ? step.stepDescription
            : 'action' in step
              ? step.action
              : ''
      )
    : [];

  const actualResult = Array.isArray(data.actualResult)
    ? data.actualResult
    : [];
  const expectedResults = Array.isArray(data.expectedResult)
    ? data.expectedResult
    : [];

  // Get the type based on the response type
  const getType = (): string => {
    if (data && 'type' in data && data.type) return String(data.type);
    if (data && 'typeOfTestCase' in data && data.typeOfTestCase)
      return String(data.typeOfTestCase);
    return 'Functional';
  };

  // Get the ID based on the response type
  const getId = () => {
    if ('testCaseId' in data && data.testCaseId) return data.testCaseId;
    if ('_id' in data && data._id) return data._id;
    return 'Unknown ID';
  };

  return {
    id: getId(),
    title: data.title || 'Untitled Test Case',
    type: getType(),
    steps: steps.join('\n'),
    actualResult:
      actualResult.length > 0 ? actualResult.join('\n') : 'Not executed yet',
    expectedResult: expectedResults.join('\n'),
    source:
      'jiraStoryId' in data
        ? 'Jira'
        : 'figmaUrl' in data && data.figmaUrl
          ? 'Figma'
          : 'Manual',
    figmaUrl: 'figmaUrl' in data ? data.figmaUrl || '' : '',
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

export default function JiraTestCaseTable() {
  const [jiraTestCaseResponses] = useAtom(jiraTestCaseResponseAtom);

  const [data, setData] = React.useState<TestCase[]>([]);
  const [pagination, setPagination] = React.useState({
    pageIndex: 0,
    pageSize: 5,
  });

  React.useEffect(() => {
    if (
      Array.isArray(jiraTestCaseResponses) &&
      jiraTestCaseResponses.length > 0
    ) {
      try {
        const newData = jiraTestCaseResponses.map(convertResponseToTableFormat);
        setData(newData);
      } catch (error) {
        console.error('Error converting data:', error);
      }
    }
  }, [jiraTestCaseResponses]);

  const updateCellValue = (rowId: string, newValue: string) => {
    setData((prevData) =>
      prevData.map((item) =>
        item.id === rowId ? { ...item, actualResult: newValue } : item
      )
    );
  };

  const columns: ColumnDef<TestCase>[] = [
    {
      id: 'select',
      header: ({ table }) => (
        <Checkbox
          checked={table.getIsAllPageRowsSelected()}
          onCheckedChange={(value) => table.toggleAllPageRowsSelected(!!value)}
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          checked={row.getIsSelected()}
          onCheckedChange={(value) => row.toggleSelected(!!value)}
        />
      ),
    },
    {
      accessorKey: 'id',
      header: 'ID',
      cell: ({ row }) => (
        <span className="text-xs break-words">{row.original.id}</span>
      ),
    },
    {
      accessorKey: 'title',
      header: 'Title',
      cell: ({ row }) => (
        <div className="text-xs break-words">{row.original.title}</div>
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
        <ol className="list-inside list-decimal text-xs whitespace-pre-wrap text-gray-600">
          {row.original.steps.split('\n').map((step, index) => (
            <li key={index}>{step}</li>
          ))}
        </ol>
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
      accessorKey: 'expectedResult',
      header: 'Expected Result',
      cell: ({ row }) => (
        <div className="text-xs whitespace-pre-wrap text-gray-600">
          {row.original.expectedResult}
        </div>
      ),
    },
    {
      id: 'actions',
      header: 'Action',
      cell: ({ row }) => (
        <div className="mt-2 flex items-center gap-2">
          <PencilIcon className="h-3 w-3 cursor-pointer text-gray-400" />
          <Trash2Icon
            className="h-3 w-3 cursor-pointer text-gray-400"
            onClick={() => handleDeleteRow(row.original.id)}
          />
        </div>
      ),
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

  function handleDeleteRow(id: string) {
    setData((prev) => prev.filter((row) => row.id !== id));
  }

  function exportToExcel(dataToExport: TestCase[]) {
    // Remove figmaUrl field from export since this is for Jira test cases
    const exportData = dataToExport.map((testCase) => ({
      id: testCase.id,
      title: testCase.title,
      type: testCase.type,
      steps: testCase.steps,
      actualResult: testCase.actualResult,
      expectedResult: testCase.expectedResult,
      source: testCase.source,
      // Explicitly exclude figmaUrl
    }));
    const ws = XLSX.utils.json_to_sheet(exportData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'TestCases');
    XLSX.writeFile(wb, 'test-cases.xlsx');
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
            Description: `Test Case ID: ${testCase.id}\nType: ${testCase.type}\nSource: ${testCase.source || 'Jira'}`,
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
                  ? `Test Case ID: ${testCase.id}\nType: ${testCase.type}\nSource: ${testCase.source || 'Jira'}`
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
      const fileName = `Xray_Jira_TestCases_${dateString}.xlsx`;

      XLSX.writeFile(wb, fileName);
      toast.success(`Xray export successful: ${fileName}`);
    } catch (error) {
      console.error('Error exporting to Xray:', error);
      toast.error('Failed to export to Xray. Please try again.');
    }
  }

  return (
    <div className="flex h-screen flex-col overflow-y-auto">
      <TestViewTopBar
        onExportToExcel={() => exportToExcel(data)}
        onExportToXray={() => exportToXray(data)}
      />
      <div className="min-h-0 flex-1 bg-[#FAFAFA] px-2">
        <div className="flex h-full flex-col">
          <h2 className="ml-3 pt-3 pb-2 text-xl font-semibold text-gray-800">
            Test Cases
          </h2>
          <div className="mx-4 flex flex-1 flex-col rounded-lg border border-gray-200 bg-white shadow-sm">
            <div className="flex h-full min-h-0 flex-col">
              <div className="max-h-[500px] overflow-y-auto">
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
                              'w-[200px]', // steps
                              'w-[150px]', // actualResult
                              'w-[150px]', // expectedResult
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
                      {table.getRowModel().rows.length ? (
                        table.getRowModel().rows.map((row, index) => (
                          <TableRow key={`${row.id}-${index}`}>
                            {row.getVisibleCells().map((cell, index) => {
                              const widthClasses = [
                                'w-[40px]', // select
                                'w-[80px]', // id
                                'w-[150px]', // title
                                'w-[200px]', // steps
                                'w-[150px]', // actualResult
                                'w-[150px]', // expectedResult
                                'w-[80px]', // actions
                              ];
                              return (
                                <TableCell
                                  key={cell.id}
                                  className={`${widthClasses[index]} p-2 align-top text-xs break-words whitespace-normal`}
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
                            No test cases available.
                          </TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              </div>

              <div className="sticky bottom-0 border-t bg-white">
                <div className="min-w-[990px] px-4 py-3">
                  <div className="flex items-center justify-between">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => table.previousPage()}
                      disabled={!table.getCanPreviousPage()}
                    >
                      <ChevronLeftIcon className="mr-1 h-4 w-4" />
                      Previous
                    </Button>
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
                            (index === currentPage + 2 && index < totalPage - 2)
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
        </div>
      </div>
    </div>
  );
}
