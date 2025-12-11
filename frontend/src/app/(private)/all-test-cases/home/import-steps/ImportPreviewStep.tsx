'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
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
import { Textarea } from '@/components/ui/textarea';
import {
  ArrowLeft,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Edit,
} from 'lucide-react';
import { useState } from 'react';
import { MappedRow } from '../TestCaseImportModal';

interface ImportPreviewStepProps {
  mappedRows: MappedRow[];
  onEdit: (rows: MappedRow[]) => void;
  onStartImport: () => void;
  onBack: () => void;
}

export const ImportPreviewStep: React.FC<ImportPreviewStepProps> = ({
  mappedRows,
  onEdit,
  onStartImport,
  onBack,
}) => {
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingRow, setEditingRow] = useState<MappedRow>({});
  const [pagination, setPagination] = useState({
    pageIndex: 0,
    pageSize: 10,
  });

  // Calculate pagination values
  const totalPages = Math.ceil(mappedRows.length / pagination.pageSize);
  const startIndex = pagination.pageIndex * pagination.pageSize;
  const endIndex = startIndex + pagination.pageSize;
  const displayRows = mappedRows.slice(startIndex, endIndex);
  const currentPage = pagination.pageIndex + 1;

  const handleEditStart = (index: number) => {
    const actualIndex = startIndex + index; // Get actual index in mappedRows
    setEditingIndex(actualIndex);
    setEditingRow({ ...mappedRows[actualIndex] });
  };

  const handleEditSave = () => {
    if (editingIndex !== null) {
      const newRows = [...mappedRows];
      newRows[editingIndex] = editingRow;
      console.log('🔧 Saving edited row:', editingRow);
      console.log('📝 Updated mappedRows:', newRows);
      onEdit(newRows);
    }
    setEditingIndex(null);
    setEditingRow({});
  };

  const handleEditCancel = () => {
    setEditingIndex(null);
    setEditingRow({});
  };

  const handleFieldChange = (field: string, value: string) => {
    setEditingRow({ ...editingRow, [field]: value });
  };

  const getFieldValue = (row: MappedRow, field: string): string => {
    const value = row[field];
    if (value === null || value === undefined) return '';
    if (typeof value === 'object') {
      return JSON.stringify(value);
    }
    return String(value);
  };

  const renderTableView = () => {
    if (mappedRows.length === 0) return null;

    const fields = Object.keys(mappedRows[0]);
    console.log('Fields:', mappedRows);

    return (
      <div className="w-full overflow-x-auto">
        <div className="min-w-max">
          <Table className="w-full">
            <TableHeader>
              <TableRow>
                <TableHead className="w-16 sticky left-0 bg-white z-10 border-r shadow-sm">
                  #
                </TableHead>
                {fields.map((field, fieldIndex) => (
                  <TableHead
                    key={`field-${fieldIndex}-${field || 'empty'}`}
                    className="min-w-[200px] whitespace-nowrap px-4"
                  >
                    {field.replace(/([A-Z])/g, ' $1').trim()}
                  </TableHead>
                ))}
                <TableHead className="w-32 sticky right-0 bg-white z-10 border-l shadow-sm">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {displayRows.map((row, index) => {
                const actualIndex = startIndex + index;
                return (
                  <TableRow key={actualIndex}>
                    <TableCell className="font-medium sticky left-0 bg-white z-10 border-r shadow-sm align-top">
                      {actualIndex + 1}
                    </TableCell>
                    {fields.map((field, fieldIndex) => (
                      <TableCell
                        key={`cell-${actualIndex}-${fieldIndex}-${field || 'empty'}`}
                        className="min-w-[200px] max-w-[200px] px-4 py-2 align-top"
                      >
                        {editingIndex === actualIndex ? (
                          <Textarea
                            value={getFieldValue(editingRow, field)}
                            onChange={(e) =>
                              handleFieldChange(field, e.target.value)
                            }
                            className="h-[80px] w-full resize-none border-gray-300 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-sm"
                            placeholder={`Enter ${field}...`}
                          />
                        ) : (
                          <div
                            className="truncate cursor-help"
                            title={getFieldValue(row, field)}
                          >
                            {getFieldValue(row, field) || (
                              <span className="text-gray-400 italic">
                                Empty
                              </span>
                            )}
                          </div>
                        )}
                      </TableCell>
                    ))}
                    <TableCell className="sticky right-0 bg-white z-10 border-l shadow-sm align-top">
                      {editingIndex === actualIndex ? (
                        <div className="flex gap-1">
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={handleEditSave}
                            className="text-xs px-2 py-1"
                          >
                            Apply
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={handleEditCancel}
                            className="text-xs px-2 py-1"
                          >
                            Cancel
                          </Button>
                        </div>
                      ) : (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleEditStart(index)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6 pb-20">
      <div className="text-center">
        <h3 className="text-lg font-semibold mb-2">Preview Your Data</h3>
        <p className="text-gray-600">
          Review the mapped data before importing. You can edit individual
          records if needed.
        </p>
      </div>

      {/* Summary Stats - Compact Premium UI */}
      <div className="bg-gradient-to-r from-gray-50 to-gray-100 rounded-lg p-4 border border-gray-200">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-8">
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-700">Total</span>
              <span className="text-lg font-bold text-blue-600">
                {mappedRows.length}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-700">Valid</span>
              <span className="text-lg font-bold text-green-600">
                {
                  mappedRows.filter((row) => row.title && row.description)
                    .length
                }
              </span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-700">Missing</span>
              <span className="text-lg font-bold text-orange-600">
                {
                  mappedRows.filter((row) => !row.title || !row.description)
                    .length
                }
              </span>
            </div>
          </div>
          <div className="text-xs text-gray-500">
            {mappedRows.length > 0 && (
              <span>
                {Math.round(
                  (mappedRows.filter((row) => row.title && row.description)
                    .length /
                    mappedRows.length) *
                    100
                )}
                % ready
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Data Preview */}
      <div className="shadow-xs px-0 border border-gray-200 rounded-md">
        <CardContent className="p-0">
          <div>{renderTableView()}</div>

          {/* Pagination Controls - Integrated with table */}
          {mappedRows.length > 0 && (
            <div className="flex items-center justify-between rounded-b-md bg-white px-4 py-3 border-t border-gray-200">
              <div className="text-muted-foreground text-sm">
                {mappedRows.length} total items
              </div>
              <div className="flex items-center gap-6">
                <div className="flex items-center gap-2">
                  <Label className="text-sm">Rows per page</Label>
                  <Select
                    value={`${pagination.pageSize}`}
                    onValueChange={(value) => {
                      const newPageSize = Number(value);
                      setPagination({
                        pageIndex: 0, // Reset to first page when changing page size
                        pageSize: newPageSize,
                      });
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
                      const newPage = Math.max(0, pagination.pageIndex - 1);
                      setPagination({
                        ...pagination,
                        pageIndex: newPage,
                      });
                    }}
                    disabled={currentPage <= 1}
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </Button>
                  <span className="mx-2 text-xs font-medium">
                    Page {currentPage} of {totalPages || 1}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => {
                      const newPage = pagination.pageIndex + 1;
                      if (currentPage < totalPages) {
                        setPagination({
                          ...pagination,
                          pageIndex: newPage,
                        });
                      }
                    }}
                    disabled={currentPage >= totalPages}
                  >
                    <ChevronRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </div>

      {/* Validation Issues */}
      {mappedRows.some((row) => !row.title || !row.description) && (
        <Card className="border-orange-200 bg-orange-50 p-2">
          <CardContent className="p-4">
            <div className="flex items-start space-x-3">
              <div className="w-5 h-5 rounded-full bg-orange-500 text-white flex items-center justify-center text-xs font-bold mt-0.5">
                !
              </div>
              <div>
                <p className="text-sm font-medium text-orange-800">
                  Some rows are missing required fields
                </p>
                <p className="text-sm text-orange-700 mt-1">
                  Rows without Title or Description will be skipped during
                  import. You can edit them above to include the required
                  information.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Import Ready */}
      {mappedRows.every((row) => row.title && row.description) && (
        <Card className="border-green-200 bg-green-50">
          <CardContent className="p-4">
            <div className="flex items-start space-x-3">
              <div className="w-5 h-5 rounded-full bg-green-500 text-white flex items-center justify-center text-xs">
                ✓
              </div>
              <div>
                <p className="text-sm font-medium text-green-800">
                  All rows are ready for import
                </p>
                <p className="text-sm text-green-700 mt-1">
                  All {mappedRows.length} test cases have the required fields
                  and can be imported.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Navigation */}
      <div className="fixed bottom-0 left-0 right-0 border-t border-gray-200 bg-white p-4 z-50">
        <div className="max-w-4xl mx-auto flex justify-between">
          <Button
            onClick={onBack}
            variant="outline"
            className="flex items-center gap-2"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Mapping
          </Button>
          <Button
            variant={'secondary'}
            onClick={onStartImport}
            className="flex items-center gap-2"
            disabled={mappedRows.length === 0}
          >
            Start Import
            {/* {mappedRows.filter((row) => row.title && row.description).length}{' '}
            rows) */}
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};
