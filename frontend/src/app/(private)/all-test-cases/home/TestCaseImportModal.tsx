/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { CheckCircle2, Upload } from 'lucide-react';
import { useState } from 'react';
import * as XLSX from 'xlsx';
import { ColumnMappingStep } from './import-steps/ColumnMappingStep';
import { FileUploadStep } from './import-steps/FileUploadStep';
import { ImportPreviewStep } from './import-steps/ImportPreviewStep';
import { ImportProgressStep } from './import-steps/ImportProgressStep';
import { ImportResultStep } from './import-steps/ImportResultStep';
import {
  SheetSelectionStep,
  WorkbookData,
} from './import-steps/SheetSelectionStep';

interface TestCaseImportModalProps {
  open: boolean;
  onClose: () => void;
  onImportComplete: (importedCount: number) => void;
}

export interface ParsedData {
  headers: string[];
  rows: any[];
  filename: string;
  selectedSheet?: string;
}

export interface ColumnMapping {
  [excelColumn: string]: string; // Excel column name -> DB field name
}

export interface MappedRow {
  [field: string]: any;
}

export interface ImportResult {
  success: boolean;
  importedCount: number;
  failedCount: number;
  errors?: string[];
}

export type ImportStep =
  | 'upload'
  | 'sheet-selection'
  | 'mapping'
  | 'preview'
  | 'progress'
  | 'result';

export const TestCaseImportModal: React.FC<TestCaseImportModalProps> = ({
  open,
  onClose,
  onImportComplete,
}) => {
  const [currentStep, setCurrentStep] = useState<ImportStep>('upload');
  const [workbookData, setWorkbookData] = useState<WorkbookData | null>(null);
  const [parsedData, setParsedData] = useState<ParsedData | null>(null);
  const [columnMapping, setColumnMapping] = useState<ColumnMapping>({});
  const [mappedRows, setMappedRows] = useState<MappedRow[]>([]);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const handleClose = () => {
    if (isProcessing) return; // Prevent closing during processing

    // Reset state
    setCurrentStep('upload');
    setWorkbookData(null);
    setParsedData(null);
    setColumnMapping({});
    setMappedRows([]);
    setImportResult(null);
    setIsProcessing(false);
    onClose();
  };

  const handleImportComplete = (result: ImportResult) => {
    setImportResult(result);
    setCurrentStep('result');
    setIsProcessing(false);
    if (result.success) {
      onImportComplete(result.importedCount);
    }
  };

  const getStepNumber = (step: ImportStep): number => {
    const steps = [
      'upload',
      'sheet-selection',
      'mapping',
      'preview',
      'progress',
      'result',
    ];
    return steps.indexOf(step) + 1;
  };

  const getStepTitle = (step: ImportStep): string => {
    switch (step) {
      case 'upload':
        return 'Upload File';
      case 'sheet-selection':
        return 'Select Sheet';
      case 'mapping':
        return 'Map Columns';
      case 'preview':
        return 'Preview Data';
      case 'progress':
        return 'Importing...';
      case 'result':
        return 'Import Complete';
      default:
        return '';
    }
  };

  const renderStepIndicator = () => {
    const steps: ImportStep[] = [
      'upload',
      'sheet-selection',
      'mapping',
      'preview',
      'progress',
      'result',
    ];

    return (
      <div className="flex items-center justify-center space-x-1 mb-4">
        {steps.map((step, index) => {
          const stepNumber = index + 1;
          const isActive = currentStep === step;
          const isCompleted = getStepNumber(currentStep) > stepNumber;

          return (
            <div key={step} className="flex items-center">
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-medium transition-all shadow-sm ${
                  isCompleted
                    ? 'bg-[#7F56D9] text-white'
                    : isActive
                      ? 'bg-[#7F56D9] text-white ring-2 ring-[#7F56D9]/20'
                      : 'bg-gray-200 text-gray-600'
                }`}
              >
                {isCompleted ? (
                  <CheckCircle2 className="w-3 h-3" />
                ) : (
                  stepNumber
                )}
              </div>
              {index < steps.length - 1 && (
                <div
                  className={`w-6 h-px mx-1 transition-all ${
                    isCompleted ? 'bg-[#7F56D9]' : 'bg-gray-200'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
    );
  };

  const processSelectedSheet = (sheetName: string) => {
    if (!workbookData) return;

    try {
      const worksheet = workbookData.workbook.Sheets[sheetName];

      // Convert to JSON with headers
      // Use raw: true to preserve exact values, then convert to string to maintain formatting
      const jsonData = XLSX.utils.sheet_to_json(worksheet, {
        header: 1,
        raw: true, // Preserve raw values to maintain exact formatting
        defval: '', // Default value for empty cells
      });

      if (jsonData.length === 0) {
        throw new Error('Selected sheet is empty');
      }

      // Extract headers (first row)
      const headers = jsonData[0] as string[];

      // Debug: Log raw headers before processing
      console.log('📋 Raw headers from Excel (before processing):', headers);
      console.log(
        '📋 Raw headers with details:',
        headers.map((h, i) => ({
          index: i,
          raw: h,
          type: typeof h,
          stringified: String(h),
          isEmpty: !h || String(h).trim() === '',
        }))
      );

      // Extract data rows (skip header)
      const rows = jsonData.slice(1);

      // Filter out empty rows
      const filteredRows = rows.filter(
        (row) =>
          Array.isArray(row) &&
          row.some((cell) => cell !== null && cell !== undefined && cell !== '')
      );

      if (filteredRows.length === 0) {
        throw new Error('No data rows found in the selected sheet');
      }

      // Ensure headers are unique and not empty - add index suffix if needed
      const processedHeaders = headers.map((h, index) => {
        // Try multiple ways to extract the header value
        let headerStr = '';
        if (h !== null && h !== undefined) {
          headerStr = String(h).trim();
        }

        // If header is empty, create a unique placeholder
        const finalHeader = headerStr || `Column_${index + 1}`;

        // Debug log for columns that might be preconditions
        if (
          finalHeader.toLowerCase().includes('pre') ||
          finalHeader.toLowerCase().includes('condition') ||
          finalHeader.toLowerCase().includes('requisite')
        ) {
          console.log(
            `🔍 Found potential preconditions column at index ${index}:`,
            {
              raw: h,
              processed: finalHeader,
              originalIndex: index,
            }
          );
        }

        return finalHeader;
      });

      // Debug: Log all headers to help identify preconditions column
      console.log(
        '📋 All Excel headers detected (after processing):',
        processedHeaders
      );
      console.log(
        '📋 Headers with "pre" or "condition":',
        processedHeaders.filter((h) => {
          const lower = h.toLowerCase();
          return (
            lower.includes('pre') ||
            lower.includes('condition') ||
            lower.includes('requisite')
          );
        })
      );

      // Also check the first data row to see if we can infer headers from data
      if (
        filteredRows.length > 0 &&
        filteredRows[0] &&
        Array.isArray(filteredRows[0])
      ) {
        console.log(
          '📋 First data row sample (to help identify columns):',
          filteredRows[0].map((cell, idx) => ({
            columnIndex: idx,
            header: processedHeaders[idx],
            sampleValue: String(cell || '').substring(0, 100),
            fullValue: String(cell || ''),
          }))
        );

        // Try to find preconditions column by checking data content across MULTIPLE rows
        // Check first 10 rows to find which column consistently has preconditions-like data
        let preconditionsColumnIndex = -1;
        const rowsToCheck = Math.min(10, filteredRows.length);

        // Columns to EXCLUDE from preconditions detection (already mapped to other fields)
        const excludedHeaders = [
          'Expected Result',
          'Actual Result',
          'Test Scenarios',
          'Test Step',
          'Test Data',
          'Module',
          'Status',
          'Priority',
          'Test Case_ID',
        ];

        console.log(
          `🔍 Checking ${rowsToCheck} rows across ${processedHeaders.length} columns for preconditions data...`
        );

        for (let colIdx = 0; colIdx < processedHeaders.length; colIdx++) {
          const header = processedHeaders[colIdx];

          // Skip columns that are already mapped to other fields
          if (excludedHeaders.includes(header)) {
            continue;
          }

          let matchCount = 0;
          const sampleValues: string[] = [];
          let nonEmptyCount = 0;

          for (let rowIdx = 0; rowIdx < rowsToCheck; rowIdx++) {
            const cell = filteredRows[rowIdx]?.[colIdx];
            const value = String(cell || '').trim();
            const valueLower = value.toLowerCase();

            // Count non-empty cells
            if (value.length > 0) {
              nonEmptyCount++;
            }

            // More specific preconditions patterns (avoid false positives from "should be" in expected results)
            // Key pattern: "user should be" is the main indicator
            if (
              value.length > 0 &&
              (valueLower.includes('user should be') || // Primary pattern - most common
                valueLower.includes('user should') ||
                valueLower.includes('user must be') ||
                valueLower.includes('user must') ||
                valueLower.includes('logged in') ||
                valueLower.includes('authenticated') ||
                valueLower.includes('prerequisite') ||
                valueLower.includes('user is') ||
                (valueLower.includes('must be') &&
                  valueLower.includes('user')) ||
                (valueLower.includes('should be') &&
                  valueLower.includes('user')) ||
                valueLower.includes('sbould') || // Common typo
                valueLower.includes('precondition') ||
                valueLower.includes('pre condition') ||
                valueLower.includes('pre-condition'))
            ) {
              matchCount++;
              if (sampleValues.length < 3) {
                sampleValues.push(value.substring(0, 150));
              }
            }
          }

          // Log details for ALL unnamed columns (even if empty) to help debug
          if (header.startsWith('Column_')) {
            // Get first few non-empty values for better debugging
            const allSampleValues: string[] = [];
            for (let i = 0; i < Math.min(5, filteredRows.length); i++) {
              const val = filteredRows[i]?.[colIdx];
              if (
                val !== null &&
                val !== undefined &&
                String(val).trim().length > 0
              ) {
                allSampleValues.push(String(val).trim().substring(0, 150));
              }
            }

            const firstRowValue = filteredRows[0]?.[colIdx]
              ? String(filteredRows[0][colIdx]).trim().substring(0, 150)
              : 'empty';
            const hasUserShouldBe = firstRowValue
              .toLowerCase()
              .includes('user should be');

            // Log with expanded values for visibility
            console.log(`📊 Column ${colIdx} (${header}):`);
            console.log(
              `   Non-empty: ${nonEmptyCount}/${rowsToCheck} | Matches: ${matchCount} | Has "user should be": ${hasUserShouldBe}`
            );
            console.log(`   First row: "${firstRowValue}"`);
            if (allSampleValues.length > 0) {
              console.log(`   Sample values:`, allSampleValues);
            } else {
              console.log(`   Sample values: ALL EMPTY`);
            }

            // If this column has "user should be", it's definitely preconditions
            if (hasUserShouldBe) {
              console.log(`   ✅ THIS IS THE PRECONDITIONS COLUMN!`);
            }
          }

          // Only consider unnamed columns OR columns with strong preconditions patterns
          // Prioritize unnamed columns with consistent data
          if (header.startsWith('Column_') && nonEmptyCount >= 3) {
            // Unnamed column with data - likely candidate
            if (preconditionsColumnIndex === -1 || matchCount > 0) {
              preconditionsColumnIndex = colIdx;
              console.log(
                `✅ Found potential preconditions column at index ${colIdx}:`,
                {
                  header: header,
                  matchCount: `${matchCount}/${rowsToCheck} rows matched`,
                  nonEmptyCount: `${nonEmptyCount}/${rowsToCheck} rows have data`,
                  sampleValues:
                    sampleValues.length > 0
                      ? sampleValues
                      : [
                          filteredRows[0]?.[colIdx]
                            ? String(filteredRows[0][colIdx]).substring(0, 100)
                            : 'empty',
                        ],
                }
              );
            }
          } else if (matchCount >= 2) {
            // Strong pattern match (at least 2 rows)
            preconditionsColumnIndex = colIdx;
            console.log(
              `✅ Found potential preconditions column at index ${colIdx}:`,
              {
                header: header,
                matchCount: `${matchCount}/${rowsToCheck} rows matched`,
                nonEmptyCount: `${nonEmptyCount}/${rowsToCheck} rows have data`,
                sampleValues: sampleValues,
              }
            );
          }
        }

        if (preconditionsColumnIndex >= 0) {
          // Store this information so we can use it in the mapping step
          console.log(
            `🎯 Preconditions column identified: Column ${preconditionsColumnIndex} (${processedHeaders[preconditionsColumnIndex]})`
          );
        } else {
          console.log(
            '⚠️ Could not automatically detect preconditions column. Please map manually.'
          );
          console.log(
            '💡 Tip: Look for columns with data that contains phrases like "user should", "logged in", etc.'
          );
        }
      }

      const parsedData: ParsedData = {
        headers: processedHeaders,
        rows: filteredRows,
        filename: workbookData.filename,
        selectedSheet: sheetName,
      };

      setParsedData(parsedData);
      setColumnMapping({}); // Clear previous column mapping when sheet is selected
      setCurrentStep('mapping');
    } catch (err) {
      const errorMessage =
        err instanceof Error ? err.message : 'Failed to process selected sheet';
      console.error('Sheet processing error:', errorMessage);
      // You might want to show an error message to the user
    }
  };

  const renderCurrentStep = () => {
    switch (currentStep) {
      case 'upload':
        return (
          <FileUploadStep
            onFileProcessed={(data) => {
              setParsedData(data);
              setColumnMapping({}); // Clear previous column mapping
              setCurrentStep('mapping');
            }}
            onWorkbookProcessed={(workbook) => {
              setWorkbookData(workbook);
              setColumnMapping({}); // Clear previous column mapping
              setCurrentStep('sheet-selection');
            }}
            onError={(error) => {
              console.error('File upload error:', error);
            }}
          />
        );
      case 'sheet-selection':
        return (
          <SheetSelectionStep
            workbookData={workbookData!}
            onSheetSelected={(sheetName) => {
              // Process the selected sheet
              processSelectedSheet(sheetName);
            }}
            onBack={() => setCurrentStep('upload')}
          />
        );
      case 'mapping':
        return (
          <ColumnMappingStep
            parsedData={parsedData!}
            columnMapping={columnMapping}
            onMappingChange={setColumnMapping}
            onNext={(mappedData) => {
              setMappedRows(mappedData);
              setCurrentStep('preview');
            }}
            onBack={() => {
              // Go back to sheet-selection if we have workbook data, otherwise to upload
              if (workbookData) {
                setCurrentStep('sheet-selection');
              } else {
                setCurrentStep('upload');
              }
              // Clear column mapping when going back
              setColumnMapping({});
            }}
          />
        );
      case 'preview':
        return (
          <ImportPreviewStep
            mappedRows={mappedRows}
            onEdit={setMappedRows}
            onStartImport={() => {
              setCurrentStep('progress');
              setIsProcessing(true);
            }}
            onBack={() => setCurrentStep('mapping')}
          />
        );
      case 'progress':
        return (
          <ImportProgressStep
            mappedRows={mappedRows}
            onComplete={handleImportComplete}
            filename={parsedData?.filename}
          />
        );
      case 'result':
        return (
          <ImportResultStep
            result={importResult!}
            onClose={handleClose}
            onImportMore={() => {
              setCurrentStep('upload');
              setWorkbookData(null);
              setParsedData(null);
              setColumnMapping({});
              setMappedRows([]);
              setImportResult(null);
            }}
          />
        );
      default:
        return null;
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="w-full md:w-[84%] lg:max-w-4xl max-h-[85vh] overflow-hidden">
        <DialogHeader className="pb-3 border-b border-gray-100">
          <DialogTitle className="flex items-center gap-2 text-lg font-semibold">
            <div className="w-8 h-8 rounded-lg bg-[#7F56D9] flex items-center justify-center">
              <Upload className="w-4 h-4 text-white" />
            </div>
            <span className="text-[#7F56D9]">Import Test Cases</span>
            <span className="text-gray-500 text-sm font-normal">
              • {getStepTitle(currentStep)}
            </span>
          </DialogTitle>
        </DialogHeader>

        <div className="py-3 max-h-[calc(85vh-80px)] overflow-y-auto">
          {renderStepIndicator()}
          <div className="mt-4">{renderCurrentStep()}</div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
