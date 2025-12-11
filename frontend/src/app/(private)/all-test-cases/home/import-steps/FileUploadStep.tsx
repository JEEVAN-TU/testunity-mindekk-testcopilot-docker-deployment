/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { AlertCircle, FileText, Upload, X } from 'lucide-react';
import { useCallback, useState } from 'react';
import { useDropzone } from 'react-dropzone';
import * as XLSX from 'xlsx';
import { ParsedData } from '../TestCaseImportModal';
import { SheetInfo, WorkbookData } from './SheetSelectionStep';

interface FileUploadStepProps {
  onFileProcessed: (data: ParsedData) => void;
  onWorkbookProcessed: (workbook: WorkbookData) => void;
  onError: (error: string) => void;
}

export const FileUploadStep: React.FC<FileUploadStepProps> = ({
  onFileProcessed,
  onWorkbookProcessed,
  onError,
}) => {
  const [isProcessing, setIsProcessing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const processFile = useCallback(
    async (file: File) => {
      setIsProcessing(true);
      setError(null);

      try {
        const buffer = await file.arrayBuffer();
        const workbook = XLSX.read(buffer);

        if (workbook.SheetNames.length === 0) {
          throw new Error('No sheets found in the file');
        }

        // Check if it's an Excel file (.xlsx, .xls)
        const isExcelFile =
          file.name.toLowerCase().endsWith('.xlsx') ||
          file.name.toLowerCase().endsWith('.xls');

        if (isExcelFile) {
          // For Excel files, always show sheet selection (even for single sheet)
          const sheets: SheetInfo[] = workbook.SheetNames.map((sheetName) => {
            const worksheet = workbook.Sheets[sheetName];
            const jsonData = XLSX.utils.sheet_to_json(worksheet, {
              header: 1,
              raw: false,
              defval: '',
            });

            // Filter out empty rows (rows where all cells are empty or whitespace)
            const nonEmptyRows = jsonData.filter(
              (row: any) =>
                Array.isArray(row) &&
                row.some(
                  (cell: any) =>
                    cell !== null &&
                    cell !== undefined &&
                    String(cell).trim() !== ''
                )
            );

            // Check if first row looks like headers (all strings)
            const hasHeaders =
              nonEmptyRows.length > 0 &&
              Array.isArray(nonEmptyRows[0]) &&
              nonEmptyRows[0].some((cell: any) => typeof cell === 'string');

            return {
              name: sheetName,
              rowCount: hasHeaders
                ? nonEmptyRows.length - 1
                : nonEmptyRows.length,
              hasHeaders,
            };
          });

          const workbookData: WorkbookData = {
            workbook,
            sheets,
            filename: file.name,
          };

          onWorkbookProcessed(workbookData);
        } else {
          // For CSV files, process directly (no sheets)
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];

          // Convert to JSON with headers
          const jsonData = XLSX.utils.sheet_to_json(worksheet, {
            header: 1,
            raw: false,
          });

          if (jsonData.length === 0) {
            throw new Error('File is empty');
          }

          // Extract headers (first row)
          const headers = jsonData[0] as string[];

          // Extract data rows (skip header)
          const rows = jsonData.slice(1);

          // Filter out empty rows
          const filteredRows = rows.filter(
            (row) =>
              Array.isArray(row) &&
              row.some(
                (cell) => cell !== null && cell !== undefined && cell !== ''
              )
          );

          if (filteredRows.length === 0) {
            throw new Error('No data rows found in the file');
          }

          const parsedData: ParsedData = {
            headers: headers.map((h) => h?.toString() || ''),
            rows: filteredRows,
            filename: file.name,
            selectedSheet: firstSheetName,
          };

          onFileProcessed(parsedData);
        }
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : 'Failed to process file';
        setError(errorMessage);
        onError(errorMessage);
      } finally {
        setIsProcessing(false);
      }
    },
    [onFileProcessed, onWorkbookProcessed, onError]
  );

  const onDrop = useCallback(
    (acceptedFiles: File[]) => {
      if (acceptedFiles.length > 0) {
        processFile(acceptedFiles[0]);
      }
    },
    [processFile]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    accept: {
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': [
        '.xlsx',
      ],
      'application/vnd.ms-excel': ['.xls'],
      'text/csv': ['.csv'],
    },
    maxFiles: 1,
    multiple: false,
  });

  return (
    <div className="space-y-4">
      <div className="text-center">
        <h3 className="text-base font-semibold mb-1">Upload Test Cases File</h3>
        <p className="text-sm text-gray-600">
          Upload an Excel (.xlsx, .xls) or CSV file containing your test cases
        </p>
      </div>

      {/* File Upload Area */}
      <Card className="shadow-xs p-0">
        <CardContent className="p-4">
          <div
            {...getRootProps()}
            className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-all duration-200 ${
              isDragActive
                ? 'border-[#7F56D9] bg-[#7F56D9]/5'
                : 'border-gray-300 hover:border-[#7F56D9]/50'
            } ${isProcessing ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            <input {...getInputProps()} disabled={isProcessing} />
            <div className="flex flex-col items-center space-y-3">
              <Upload className="w-10 h-10 text-[#7F56D9]" />
              <div>
                <p className="text-base font-medium">
                  {isDragActive
                    ? 'Drop your file here'
                    : 'Drag & drop your file here'}
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  or{' '}
                  <span className="text-[#7F56D9] underline">
                    browse to choose a file
                  </span>
                </p>
              </div>
              <div className="text-xs text-gray-500">
                Supported formats: .xlsx, .xls, .csv (Max 10MB)
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Processing State */}
      {isProcessing && (
        <Card>
          <CardContent className="p-3">
            <div className="flex items-center space-x-3">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[#7F56D9]"></div>
              <span className="text-sm text-gray-600">Processing file...</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Error State */}
      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="p-3">
            <div className="flex items-start space-x-3">
              <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-medium text-red-800">Error</p>
                <p className="text-xs text-red-700 mt-1">{error}</p>
              </div>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setError(null)}
                className="text-red-500 hover:text-red-700 h-6 w-6 p-0"
              >
                <X className="w-3 h-3" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* File Format Tips */}
      <Card className="bg-[#7F56D9]/5 border-[#7F56D9]/20 shadow-xs py-2">
        <CardContent className="p-3">
          <div className="flex items-start space-x-3">
            <FileText className="w-4 h-4 text-[#7F56D9] mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-[#7F56D9]">
                File Format Tips
              </p>
              <ul className="text-xs text-gray-700 mt-1 space-y-0.5">
                <li>• First row should contain column headers</li>
                <li>
                  • Include columns for: Title, Description, Steps, Expected
                  Result , Actual Result
                </li>
                <li>• Additional columns: Priority, Status, Tags, etc.</li>
                <li>• Empty rows will be automatically skipped</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};
