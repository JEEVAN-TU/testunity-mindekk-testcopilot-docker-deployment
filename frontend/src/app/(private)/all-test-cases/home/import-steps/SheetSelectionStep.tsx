/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { Button } from '@/components/ui/button';
import { ChevronRight } from 'lucide-react';
import Image from 'next/image';
import { useEffect, useState } from 'react';

export interface SheetInfo {
  name: string;
  rowCount: number;
  hasHeaders: boolean;
}

export interface WorkbookData {
  workbook: any; // XLSX workbook object
  sheets: SheetInfo[];
  filename: string;
}

interface SheetSelectionStepProps {
  workbookData: WorkbookData;
  onSheetSelected: (sheetName: string) => void;
  onBack: () => void;
}

export const SheetSelectionStep: React.FC<SheetSelectionStepProps> = ({
  workbookData,
  onSheetSelected,
  onBack,
}) => {
  const [selectedSheet, setSelectedSheet] = useState<string | null>(null);

  // Auto-select the first sheet if there's only one sheet
  useEffect(() => {
    if (workbookData.sheets.length === 1) {
      setSelectedSheet(workbookData.sheets[0].name);
    }
  }, [workbookData.sheets]);

  const handleSheetSelect = (sheetName: string) => {
    setSelectedSheet(sheetName);
  };

  const handleContinue = () => {
    if (selectedSheet) {
      onSheetSelected(selectedSheet);
    }
  };

  return (
    <div className="space-y-4 pb-20">
      {/* Header */}
      <div className="text-center space-y-1">
        <h3 className="text-lg font-semibold text-gray-900">Select Sheet</h3>
        <p className="text-sm text-gray-500">
          {workbookData.sheets.length === 1
            ? 'Confirm the sheet to proceed with import'
            : 'Choose which sheet to import from your Excel file'}
        </p>
      </div>

      {/* File Info - Compact */}
      <div className="flex items-center justify-center space-x-2 py-2 px-3 bg-gray-50 rounded-lg border">
        <Image
          src="/icon/excel-icon.svg"
          alt="Excel sheet"
          width={16}
          height={16}
          className="w-4 h-4"
        />
        <span className="text-sm font-medium text-gray-700">
          {workbookData.filename}
        </span>
        <span className="text-xs text-gray-500">•</span>
        <span className="text-xs text-gray-500">
          {workbookData.sheets.length}{' '}
          {workbookData.sheets.length === 1 ? 'sheet' : 'sheets'}
        </span>
      </div>

      {/* Sheet Selection - Compact Cards */}
      <div className="space-y-2">
        {workbookData.sheets.map((sheet) => (
          <div
            key={sheet.name}
            className={`group relative cursor-pointer rounded-lg border transition-all duration-200 ${
              selectedSheet === sheet.name
                ? 'border-[#7F56D9] bg-[#7F56D9]/5 shadow-sm'
                : 'border-gray-200 hover:border-gray-300 hover:shadow-sm'
            }`}
            onClick={() => handleSheetSelect(sheet.name)}
          >
            <div className="flex items-center space-x-3 p-3">
              {/* Selection Indicator */}
              <div className="flex items-center justify-center w-5 h-5">
                <div
                  className={`w-2 h-2 rounded-full transition-all ${
                    selectedSheet === sheet.name
                      ? 'bg-[#7F56D9] scale-125'
                      : 'bg-gray-300'
                  }`}
                />
              </div>

              {/* Sheet Info */}
              <div className="flex-1 min-w-0">
                <div className="flex items-center space-x-2">
                  <Image
                    src="/icon/excel-icon.svg"
                    alt="Excel sheet"
                    width={14}
                    height={14}
                    className="w-3.5 h-3.5 flex-shrink-0"
                  />
                  <h5 className="font-medium text-gray-900 text-sm truncate">
                    {sheet.name}
                  </h5>
                </div>
                <p className="text-xs text-gray-500 mt-0.5">
                  {sheet.rowCount} rows
                </p>
              </div>

              {/* Arrow */}
              <ChevronRight
                className={`w-4 h-4 transition-all ${
                  selectedSheet === sheet.name
                    ? 'text-[#7F56D9] rotate-90'
                    : 'text-gray-400 group-hover:text-gray-600'
                }`}
              />
            </div>
          </div>
        ))}
      </div>

      {/* Selected Sheet Confirmation - Compact */}
      {selectedSheet && (
        <div className="flex items-center space-x-2 py-2 px-3 bg-[#7F56D9]/5 rounded-lg border border-[#7F56D9]/20">
          <div className="w-1.5 h-1.5 bg-[#7F56D9] rounded-full" />
          <span className="text-sm font-medium text-[#7F56D9]">
            {selectedSheet}
          </span>
          <span className="text-xs text-gray-600">selected</span>
        </div>
      )}

      {/* Action Buttons - Fixed at bottom */}
      <div className="fixed bottom-0 left-0 right-0 border-t border-gray-200 bg-white p-4 z-50">
        <div className="max-w-4xl mx-auto flex justify-between">
          <Button variant="outline" onClick={onBack} className="h-9">
            Back
          </Button>
          <Button
            onClick={handleContinue}
            disabled={!selectedSheet}
            className="bg-[#7F56D9] hover:bg-[#7F56D9]/90 h-9"
          >
            {workbookData.sheets.length === 1 ? 'Proceed' : 'Continue'}
          </Button>
        </div>
      </div>
    </div>
  );
};
