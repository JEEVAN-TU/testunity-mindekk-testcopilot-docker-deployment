/* eslint-disable @typescript-eslint/no-explicit-any */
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
import { AlertCircle, ArrowLeft, ArrowRight, Lightbulb } from 'lucide-react';
import { useState, useEffect } from 'react';
import { ColumnMapping, MappedRow, ParsedData } from '../TestCaseImportModal';

interface ColumnMappingStepProps {
  parsedData: ParsedData;
  columnMapping: ColumnMapping;
  onMappingChange: (mapping: ColumnMapping) => void;
  onNext: (mappedData: MappedRow[]) => void;
  onBack: () => void;
}

// Required and optional database fields
const DB_FIELDS = {
  required: [
    { key: 'title', label: 'Title*', description: 'Test case title/name' },
    {
      key: 'description',
      label: 'Description*',
      description: 'Test case description',
    },
  ],
  optional: [
    {
      key: 'steps',
      label: 'Steps',
      description: 'Test steps (can be JSON or plain text)',
    },
    {
      key: 'expectedResult',
      label: 'Expected Result',
      description: 'Expected outcome',
    },
    {
      key: 'actualResult',
      label: 'Actual Result',
      description: 'Actual test outcome/result',
    },
    {
      key: 'priority',
      label: 'Priority',
      description: 'Priority level (High, Medium, Low)',
    },
    { key: 'status', label: 'Status', description: 'Test case status' },
    { key: 'tags', label: 'Tags', description: 'Test case tags/labels' },
    { key: 'category', label: 'Category', description: 'Test case category' },
    { key: 'module', label: 'Module', description: 'Test case module' },
    {
      key: 'preconditions',
      label: 'Preconditions',
      description: 'Prerequisites',
    },
    {
      key: 'testData',
      label: 'Test Data',
      description: 'Test data requirements',
    },
  ],
};

export const ColumnMappingStep: React.FC<ColumnMappingStepProps> = ({
  parsedData,
  columnMapping,
  onMappingChange,
  onNext,
  onBack,
}) => {
  const [errors, setErrors] = useState<string[]>([]);
  const [openSelectIndex, setOpenSelectIndex] = useState<number | null>(null);

  const handleMappingChange = (excelColumn: string, dbField: string) => {
    const newMapping = { ...columnMapping };

    // Remove the field from previous mapping if it exists
    Object.keys(newMapping).forEach((key) => {
      if (newMapping[key] === dbField) {
        delete newMapping[key];
      }
    });

    // Add new mapping
    if (dbField && dbField !== 'skip') {
      newMapping[excelColumn] = dbField;
    } else {
      delete newMapping[excelColumn];
    }

    onMappingChange(newMapping);
  };

  const autoMap = () => {
    const autoMapping: ColumnMapping = {};

    console.log('🔍 Auto-mapping headers:', parsedData.headers);
    console.log(
      '🔍 All headers for debugging:',
      parsedData.headers.map((h, i) => ({
        index: i,
        header: h,
        lower: h.toLowerCase().trim(),
        normalized: h.toLowerCase().replace(/\s+/g, ' ').trim(),
      }))
    );

    // First pass: Check for explicit preconditions columns
    parsedData.headers.forEach((header) => {
      const lowerHeader = header.toLowerCase().trim();
      const normalizedHeader = lowerHeader.replace(/\s+/g, ' ').trim();
      const isExplicitPreconditionColumn =
        normalizedHeader === 'precondition' ||
        normalizedHeader === 'preconditions' ||
        normalizedHeader === 'pre-condition' ||
        normalizedHeader === 'pre-conditions' ||
        normalizedHeader === 'pre_condition' ||
        normalizedHeader === 'pre_conditions' ||
        normalizedHeader === 'pre condition' ||
        normalizedHeader === 'pre conditions' ||
        normalizedHeader === 'prerequisite' ||
        normalizedHeader === 'prerequisites' ||
        (normalizedHeader.includes('pre') &&
          (normalizedHeader.includes('condition') ||
            normalizedHeader.includes('requisite')));

      if (isExplicitPreconditionColumn) {
        autoMapping[header] = 'preconditions';
        console.log(
          `✅ Found explicit preconditions column: "${header}" → preconditions`
        );
        console.log(`   Normalized: "${normalizedHeader}"`);
      }
    });

    parsedData.headers.forEach((header) => {
      const lowerHeader = header.toLowerCase().trim();
      let matched = false;

      // IMPORTANT: Check preconditions FIRST before other fields
      // Priority order:
      // 1. Columns explicitly named "Pre Condition", "Pre-Condition", "Precondition", etc.
      // 2. "Expected Result" or "Actual Result" if they contain "user should be" (ONLY if no explicit column exists)

      // First, check if this is an explicitly named preconditions column
      // This MUST be checked FIRST to prioritize explicit columns over content-based detection
      const normalizedHeader = lowerHeader.replace(/\s+/g, ' ').trim();
      const isExplicitPreconditionColumn =
        normalizedHeader === 'precondition' ||
        normalizedHeader === 'preconditions' ||
        normalizedHeader === 'pre-condition' ||
        normalizedHeader === 'pre-conditions' ||
        normalizedHeader === 'pre_condition' ||
        normalizedHeader === 'pre_conditions' ||
        normalizedHeader === 'pre condition' ||
        normalizedHeader === 'pre conditions' ||
        normalizedHeader === 'prerequisite' ||
        normalizedHeader === 'prerequisites' ||
        (normalizedHeader.includes('pre') &&
          (normalizedHeader.includes('condition') ||
            normalizedHeader.includes('requisite')));

      if (isExplicitPreconditionColumn) {
        autoMapping[header] = 'preconditions';
        matched = true;
        console.log(
          `✅ Mapped "${header}" → preconditions (explicit preconditions column detected)`
        );
        console.log(`   Normalized header: "${normalizedHeader}"`);
        return; // Skip the rest of the matching logic for this header
      }
      // NEVER map "Expected Result" or "Actual Result" to preconditions
      // These columns should always map to their respective result fields
      // Only use explicit "Pre-Condition" columns for preconditions
      if (header === 'Expected Result' || header === 'Actual Result') {
        console.log(
          `⏭️ Skipping "${header}" for preconditions - will map to ${header === 'Expected Result' ? 'expectedResult' : 'actualResult'} instead`
        );
        // Don't map to preconditions, let it map to expectedResult/actualResult in the normal flow
      }

      // Try to match with DB fields
      [...DB_FIELDS.required, ...DB_FIELDS.optional].forEach((field) => {
        if (matched) return; // Skip if already matched

        const lowerFieldLabel = field.label.toLowerCase().replace('*', '');

        // Exact match for title (case-insensitive)
        if (field.key === 'title') {
          if (
            lowerHeader === 'title' ||
            lowerHeader === 'test case title' ||
            lowerHeader === 'testcase title' ||
            lowerHeader === 'test_case_title' ||
            lowerHeader === 'testcase_title' ||
            lowerHeader === 'name' ||
            lowerHeader === 'test case name' ||
            lowerHeader === 'testcase name'
          ) {
            autoMapping[header] = field.key;
            matched = true;
            console.log(`✅ Mapped "${header}" → ${field.key}`);
            return;
          }
        }
        // Enhanced match for preconditions - PRIORITIZE THIS - check for "pre" and "condition" separately
        else if (field.key === 'preconditions') {
          // Skip if preconditions is already mapped from an explicit column (handled earlier)
          if (Object.values(autoMapping).includes('preconditions')) {
            return; // Preconditions already mapped, skip this
          }

          // Normalize header for comparison (remove extra spaces, handle case)
          const normalizedHeader = lowerHeader.replace(/\s+/g, ' ').trim();
          const hasPre = normalizedHeader.includes('pre');
          const hasCondition =
            normalizedHeader.includes('condition') ||
            normalizedHeader.includes('requisite') ||
            normalizedHeader.includes('requirement');
          const hasReq = normalizedHeader.includes('req');

          // Get sample data to check content - check MULTIPLE rows, not just first
          const columnIndex = parsedData.headers.indexOf(header);
          const rowsToCheck = Math.min(10, parsedData.rows.length);
          let matchCount = 0;
          let nonEmptyCount = 0;
          let sampleData = '';

          // IMPORTANT: Check "Expected Result" and "Actual Result" columns for preconditions content
          // These columns might actually contain preconditions data (like "User should be logged in")
          // We need to check their content BEFORE they get mapped to expectedResult

          // Check multiple rows to find preconditions data
          for (let rowIdx = 0; rowIdx < rowsToCheck; rowIdx++) {
            const cell = parsedData.rows[rowIdx]?.[columnIndex];
            const value = String(cell || '').trim();
            const valueLower = value.toLowerCase();

            // Count non-empty cells
            if (value.length > 0) {
              nonEmptyCount++;
              if (!sampleData) {
                sampleData = value.substring(0, 150);
              }
            }

            // More specific preconditions patterns (avoid false positives)
            // Key pattern: "user should be" is the main indicator
            if (
              value.length > 0 &&
              (valueLower.includes('user should be') || // Primary pattern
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
                valueLower.includes('sbould') || // Common typo: "sbould" instead of "should"
                valueLower.includes('precondition') ||
                valueLower.includes('pre condition') ||
                valueLower.includes('pre-condition'))
            ) {
              matchCount++;
            }
          }

          // If we found matches OR column has consistent data, this might be preconditions
          // Prioritize unnamed columns with data, especially if they match "user should be" pattern
          const sampleLower = sampleData.toLowerCase().trim();
          const hasUserShouldBe = sampleLower.includes('user should be');
          const looksLikePrecondition =
            hasUserShouldBe || // Strong indicator: contains "user should be"
            (header.startsWith('Column_') && nonEmptyCount >= 3) || // Unnamed column with consistent data
            matchCount >= 1; // Any pattern match (lowered threshold since "user should be" is specific)

          // Log for debugging unnamed columns with data - ALWAYS log for Column_X to see what's there
          if (header.startsWith('Column_')) {
            // Get first few non-empty values for better debugging
            const sampleValues: string[] = [];
            for (let i = 0; i < Math.min(3, parsedData.rows.length); i++) {
              const val = parsedData.rows[i]?.[columnIndex];
              if (
                val !== null &&
                val !== undefined &&
                String(val).trim().length > 0
              ) {
                sampleValues.push(String(val).trim().substring(0, 150));
              }
            }

            const hasUserShouldBe = sampleLower.includes('user should be');

            // Log with expanded values for visibility
            console.log(`🔍 Checking "${header}" for preconditions:`);
            console.log(
              `   Non-empty: ${nonEmptyCount}/${rowsToCheck} | Matches: ${matchCount} | Looks like preconditions: ${looksLikePrecondition}`
            );
            console.log(`   Has "user should be": ${hasUserShouldBe}`);
            if (sampleData) {
              console.log(`   Sample data: "${sampleData.substring(0, 150)}"`);
            } else {
              console.log(`   Sample data: NO DATA`);
            }
            if (sampleValues.length > 0) {
              console.log(`   Sample values:`, sampleValues);
            } else {
              console.log(`   Sample values: ALL EMPTY`);
            }

            // If this column has "user should be", it's definitely preconditions
            if (hasUserShouldBe) {
              console.log(`   ✅ THIS IS THE PRECONDITIONS COLUMN!`);
            }
          }

          // PRIORITY: Check for exact matches first (most common variations)
          // This should catch "Pre-Condition" (becomes "pre-condition" when lowercased)
          const isExactMatch =
            normalizedHeader === 'precondition' ||
            normalizedHeader === 'preconditions' ||
            normalizedHeader === 'pre-condition' ||
            normalizedHeader === 'pre-conditions' ||
            normalizedHeader === 'pre_condition' ||
            normalizedHeader === 'pre_conditions' ||
            normalizedHeader === 'pre condition' ||
            normalizedHeader === 'pre conditions' ||
            normalizedHeader === 'prerequisite' ||
            normalizedHeader === 'prerequisites' ||
            normalizedHeader === 'pre-requisite' ||
            normalizedHeader === 'pre-requisites' ||
            normalizedHeader === 'pre requisite' ||
            normalizedHeader === 'pre requisites';

          const isFlexibleMatch =
            (hasPre && hasCondition) || // Flexible matching: contains both "pre" and "condition" (catches "Pre-Condition")
            (hasPre && hasReq) || // Also match "pre" + "req" (for prerequisite variations)
            normalizedHeader.startsWith('pre'); // Match anything starting with "pre"

          // CONTENT-BASED MATCHING:
          // 1. If header is empty/unnamed but data looks like preconditions
          // 2. NEVER map "Expected Result" or "Actual Result" to preconditions - they should map to their respective result fields
          const isContentMatch =
            looksLikePrecondition &&
            (header.startsWith('Column_') ||
              normalizedHeader === '' ||
              normalizedHeader.length === 0);
            // DO NOT check "Expected Result" or "Actual Result" - they should map to expectedResult/actualResult

          if (isExactMatch || isFlexibleMatch || isContentMatch) {
            autoMapping[header] = field.key;
            matched = true;
            console.log(
              `✅ Mapped "${header}" (normalized: "${normalizedHeader}") → ${field.key}`,
              {
                matchType: isExactMatch
                  ? 'exact'
                  : isFlexibleMatch
                    ? 'flexible'
                    : 'content-based',
                isExactMatch,
                isFlexibleMatch,
                isContentMatch,
                sampleData: sampleData.substring(0, 100),
                columnIndex,
                reason: hasUserShouldBe
                  ? 'Contains "user should be" - this is preconditions!'
                  : 'Header or content match',
              }
            );
            return;
          } else {
            // Log for "Expected Result" and "Actual Result" to see if they contain preconditions
            if (header === 'Expected Result' || header === 'Actual Result') {
              console.log(`🔍 Checking "${header}" for preconditions:`);
              console.log(
                `   Sample data: "${sampleData ? sampleData.substring(0, 150) : 'NO DATA'}"`
              );
              console.log(`   Has "user should be": ${hasUserShouldBe}`);
              console.log(
                `   Looks like preconditions: ${looksLikePrecondition}`
              );
              if (hasUserShouldBe) {
                console.log(
                  `   ⚠️ "${header}" contains "user should be" but wasn't mapped to preconditions!`
                );
              }
            }
            // Only log if it's an unnamed column with data (might be preconditions)
            else if (header.startsWith('Column_') && sampleData.length > 0) {
              console.log(
                `🔍 Checking "${header}" (unnamed column with data):`,
                {
                  sampleData: sampleData.substring(0, 100),
                  looksLikePrecondition,
                  columnIndex,
                }
              );
            }
          }
        }
        // Other field matching
        else if (
          lowerHeader.includes(field.key.toLowerCase()) ||
          lowerHeader.includes(lowerFieldLabel) ||
          (field.key === 'expectedResult' &&
            (lowerHeader.includes('expected') ||
              lowerHeader.includes('result'))) ||
          (field.key === 'actualResult' &&
            (lowerHeader.includes('actual') ||
              lowerHeader.includes('actual result') ||
              lowerHeader.includes('actual_result') ||
              lowerHeader.includes('actualresult'))) ||
          (field.key === 'testData' &&
            lowerHeader.includes('test') &&
            lowerHeader.includes('data')) ||
          (field.key === 'module' &&
            (lowerHeader.includes('module') ||
              lowerHeader.includes('modules') ||
              lowerHeader.includes('mod') ||
              lowerHeader.includes('component') ||
              lowerHeader.includes('area') ||
              lowerHeader.includes('section') ||
              lowerHeader.includes('feature') ||
              lowerHeader.includes('functionality') ||
              lowerHeader.includes('test module') ||
              lowerHeader.includes('test_module') ||
              lowerHeader.includes('testmodule') ||
              lowerHeader.includes('module name') ||
              lowerHeader.includes('module_name') ||
              lowerHeader.includes('modulename')))
        ) {
          autoMapping[header] = field.key;
          matched = true;
          console.log(`✅ Mapped "${header}" → ${field.key}`);
        }
      });

      if (!matched) {
        console.log(`⚠️ No match found for header: "${header}"`);
      }
    });

    console.log('📋 Final auto-mapping:', autoMapping);
    console.log('📋 Preconditions mapping check:', {
      hasPreconditions: Object.values(autoMapping).includes('preconditions'),
      preconditionsColumn: Object.keys(autoMapping).find(
        (key) => autoMapping[key] === 'preconditions'
      ),
      allHeaders: parsedData.headers,
      allMappings: autoMapping,
    });
    onMappingChange(autoMapping);
  };

  // Auto-run mapping when component mounts or parsedData changes
  useEffect(() => {
    if (parsedData && parsedData.headers && parsedData.headers.length > 0) {
      // Only auto-map if no mapping exists yet
      if (Object.keys(columnMapping).length === 0) {
        console.log('🔄 Auto-running column mapping on component mount...');
        console.log('🔄 Headers to map:', parsedData.headers);
        autoMap();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parsedData?.headers?.length]);

  // Auto-run mapping when component mounts or parsedData changes
  useEffect(() => {
    if (parsedData && parsedData.headers && parsedData.headers.length > 0) {
      // Only auto-map if no mapping exists yet
      if (Object.keys(columnMapping).length === 0) {
        console.log('🔄 Auto-running column mapping on component mount...');
        autoMap();
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [parsedData?.headers?.length]);

  const validateMapping = (): boolean => {
    const mappedFields = Object.values(columnMapping);
    const missingRequired = DB_FIELDS.required.filter(
      (field) => !mappedFields.includes(field.key)
    );

    if (missingRequired.length > 0) {
      setErrors([
        `Missing required fields: ${missingRequired.map((f) => f.label).join(', ')}`,
      ]);
      return false;
    }

    setErrors([]);
    return true;
  };

  const handleNext = () => {
    if (!validateMapping()) return;

    console.log('🔍 Column mapping being used:', columnMapping);
    console.log('🔍 Headers from Excel:', parsedData.headers);

    // Transform data using the mapping
    const mappedData: MappedRow[] = parsedData.rows.map((row, rowIndex) => {
      const mappedRow: MappedRow = {};

      parsedData.headers.forEach((header, index) => {
        const dbField = columnMapping[header];
        if (dbField) {
          let value: any = row[index];

          // Preserve exact values for title and preconditions - no transformation
          if (dbField === 'title' || dbField === 'preconditions') {
            // Keep the exact value as-is from Excel, only convert null/undefined to empty string
            if (value === null || value === undefined) {
              value = '';
            } else {
              // Preserve the exact string value, including whitespace
              value = String(value);
            }

            // Debug log for first row
            if (rowIndex === 0) {
              console.log(
                `📝 Mapping "${header}" → "${dbField}" with value: "${value}"`
              );
            }
          }
          // Handle special field transformations for steps only
          else if (dbField === 'steps' && value) {
            // Try to parse as JSON if it looks like structured data
            try {
              const stringValue = String(value);
              if (typeof value === 'string' && stringValue.startsWith('[')) {
                value = JSON.parse(stringValue);
              }
            } catch {
              // Keep as string if not valid JSON
            }
          }
          // For other fields, preserve the value as-is
          else if (value === null || value === undefined) {
            value = '';
          }

          mappedRow[dbField] = value;
        }
      });

      return mappedRow;
    });

    // Debug: Check if preconditions is in the mapped data
    if (mappedData.length > 0) {
      console.log('✅ First mapped row keys:', Object.keys(mappedData[0]));
      console.log(
        '✅ First mapped row preconditions:',
        mappedData[0].preconditions
      );
      if (mappedData[0].preconditions) {
        console.log('✅ Preconditions value extracted successfully!');
        console.log(
          `   Length: ${String(mappedData[0].preconditions).length} characters`
        );
        console.log(
          `   Preview: "${String(mappedData[0].preconditions).substring(0, 200)}..."`
        );
      } else {
        console.warn(
          '⚠️ WARNING: preconditions field is missing in mapped data!'
        );
        console.warn('⚠️ Available fields:', Object.keys(mappedData[0]));
        console.warn('⚠️ Column mapping:', columnMapping);
        // Check if it's mapped but empty
        const preconditionsColumn = Object.keys(columnMapping).find(
          (key) => columnMapping[key] === 'preconditions'
        );
        if (preconditionsColumn) {
          console.warn(
            `⚠️ Preconditions is mapped from column "${preconditionsColumn}" but value is empty/undefined`
          );
        }
      }
    }

    onNext(mappedData);
  };

  const getFieldForColumn = (column: string): string => {
    return columnMapping[column] || 'skip';
  };

  const isFieldMapped = (fieldKey: string): boolean => {
    // Check if the field is actually mapped in the columnMapping
    return Object.values(columnMapping).includes(fieldKey);
  };

  const getSampleData = (header: string, index: number): string => {
    const mappedField = columnMapping[header];

    // ALWAYS show actual data from Excel first, regardless of mapping
    // This helps users verify the mapping is correct and see what data will be imported
    if (parsedData.rows.length > 0) {
      const actualValue = parsedData.rows[0]?.[index];
      if (
        actualValue !== null &&
        actualValue !== undefined &&
        String(actualValue).trim().length > 0
      ) {
        const valueStr = String(actualValue).trim();
        // Show first 200 chars of actual data, or full value if shorter
        return valueStr.length > 200
          ? valueStr.substring(0, 200) + '...'
          : valueStr;
      }
    }

    // If no actual data in Excel, show placeholder examples for mapped fields
    if (mappedField && mappedField !== 'skip') {
      switch (mappedField) {
        case 'priority':
          return 'High, Medium, Low';
        case 'status':
          return 'Pass, Fail, Not Run, Blocked';
        case 'title':
          return 'Login functionality test';
        case 'description':
          return 'Verify user can login with valid credentials';
        case 'steps':
          return '1. Navigate to login page 2. Enter credentials 3. Click login';
        case 'expectedResult':
          return 'User should be logged in successfully';
        case 'actualResult':
          return 'User logged in as expected';
        case 'tags':
          return 'login, authentication, smoke';
        case 'category':
          return 'Authentication, UI, API';
        case 'module':
          return 'Login Module, User Management';
        case 'preconditions':
          return 'User account exists, Application is running';
        case 'testData':
          return 'username: test@example.com, password: ***';
        default:
          return 'No data';
      }
    }

    return 'No data';
  };

  return (
    <div className="relative flex flex-col h-full">
      {/* Scrollable Content */}
      <div className="flex-1 overflow-y-auto space-y-4 pb-20">
        <div className="text-center">
          <h3 className="text-base font-semibold mb-1">Map Your Columns</h3>
          <p className="text-sm text-gray-600">
            Map your CSV file columns to the corresponding database fields
          </p>
        </div>

        {/* Auto-mapping Button and File Info */}
        <div className="flex items-center justify-between py-2">
          <Button
            onClick={autoMap}
            variant="outline"
            className="flex items-center gap-2 border-[#7F56D9] text-[#7F56D9] hover:bg-[#7F56D9]/5"
          >
            <Lightbulb className="w-4 h-4" />
            Auto-map Columns
          </Button>
          <div className="flex items-center gap-4 text-sm">
            <div>
              <span className="font-medium text-[#7F56D9]">File:</span>{' '}
              <span className="text-gray-700">{parsedData.filename}</span>
            </div>
            <div>
              <span className="font-medium text-[#7F56D9]">Rows:</span>{' '}
              <span className="text-gray-700">{parsedData.rows.length}</span>
            </div>
          </div>
        </div>

        {/* Column Mapping */}
        <Card className="shadow-xs py-2 rounded-sm">
          <CardContent className="p-3">
            {/* Warning if preconditions is not mapped */}
            {!Object.values(columnMapping).includes('preconditions') && (
              <div className="mb-3 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-start gap-2">
                  <span className="text-yellow-600">⚠️</span>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-yellow-800">
                      Preconditions field not mapped
                    </p>
                    <p className="text-xs text-yellow-700 mt-1">
                      If your Excel file has a &quot;Pre-Condition&quot; or
                      similar column, please map it to &quot;Preconditions&quot;
                      below.
                    </p>
                  </div>
                </div>
              </div>
            )}
            <div className="mb-3">
              <h4 className="text-sm font-medium  mb-2">Column Mapping</h4>
            </div>
            <div className="space-y-2">
              {parsedData.headers.map((header, index) => {
                const lowerHeader = header.toLowerCase().trim();
                const isUnmapped =
                  getFieldForColumn(header) === 'skip' ||
                  !getFieldForColumn(header);
                const sampleValue = getSampleData(header, index);
                const sampleLower = String(sampleValue).toLowerCase();

                // Check if this might be preconditions based on:
                // 1. Header name contains pre/condition
                // 2. OR sample data looks like a precondition (contains common phrases)
                const mightBePrecondition =
                  isUnmapped &&
                  ((lowerHeader.includes('pre') &&
                    (lowerHeader.includes('condition') ||
                      lowerHeader.includes('requisite'))) ||
                    // Also check sample data for common precondition phrases
                    sampleLower.includes('user should') ||
                    sampleLower.includes('user must') ||
                    sampleLower.includes('logged in') ||
                    sampleLower.includes('authenticated'));

                return (
                  <div
                    key={`header-${index}-${header || 'empty'}`}
                    className={`flex items-center justify-between p-2 rounded-lg border ${
                      mightBePrecondition
                        ? 'bg-yellow-50/50 border-yellow-200'
                        : header.startsWith('Column_') &&
                            sampleValue &&
                            sampleValue !== 'No data'
                          ? 'bg-blue-50/50 border-blue-200'
                          : 'bg-gray-50/50 border-gray-100'
                    }`}
                  >
                    <div className="flex-1 min-w-0 pr-3">
                      <div className="flex items-center gap-2 mb-1">
                        <Label className="text-sm font-medium text-gray-800 truncate">
                          {header}
                          {header.startsWith('Column_') && (
                            <span className="text-xs text-gray-500 ml-1">
                              (Unnamed column)
                            </span>
                          )}
                        </Label>
                        {getFieldForColumn(header) !== 'skip' &&
                          getFieldForColumn(header) && (
                            <div className="w-2 h-2 bg-[#7F56D9] rounded-full flex-shrink-0"></div>
                          )}
                        {mightBePrecondition && (
                          <span className="text-xs text-yellow-700 bg-yellow-100 px-2 py-0.5 rounded">
                            ⚠️ Might be Preconditions
                          </span>
                        )}
                        {header.startsWith('Column_') &&
                          sampleValue &&
                          sampleValue !== 'No data' &&
                          !mightBePrecondition && (
                            <span className="text-xs text-blue-700 bg-blue-100 px-2 py-0.5 rounded">
                              💡 Has data - check if this is Preconditions
                            </span>
                          )}
                      </div>
                      <div className="text-xs text-gray-500 truncate">
                        Sample: {sampleValue}
                      </div>
                    </div>
                    <div className="flex-shrink-0">
                      <Select
                        value={getFieldForColumn(header)}
                        onValueChange={(value) =>
                          handleMappingChange(header, value)
                        }
                        open={openSelectIndex === index}
                        onOpenChange={(isOpen) => {
                          if (isOpen) {
                            setOpenSelectIndex(index);
                          } else {
                            setOpenSelectIndex(null);
                          }
                        }}
                      >
                        <SelectTrigger className="text-sm h-8 w-44">
                          <SelectValue placeholder="Select field..." />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem
                            value="skip"
                            className="text-gray-600 text-sm"
                          >
                            ⏭️ Skip this column
                          </SelectItem>
                          {DB_FIELDS.required.map((field) => (
                            <SelectItem
                              key={field.key}
                              value={field.key}
                              disabled={
                                isFieldMapped(field.key) &&
                                columnMapping[header] !== field.key
                              }
                              className="text-[#7F56D9] font-medium text-sm"
                            >
                              ⚠️ {field.label}
                            </SelectItem>
                          ))}
                          {DB_FIELDS.optional.map((field) => (
                            <SelectItem
                              key={field.key}
                              value={field.key}
                              disabled={
                                isFieldMapped(field.key) &&
                                columnMapping[header] !== field.key
                              }
                              className="text-gray-700 text-sm"
                            >
                              📋 {field.label}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>

        {/* Errors */}
        {errors.length > 0 && (
          <Card className="border-red-200 bg-red-50 shadow-xs">
            <CardContent className="p-3">
              <div className="flex items-start space-x-3">
                <AlertCircle className="w-4 h-4 text-red-500 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-red-800">
                    Validation Errors
                  </p>
                  <ul className="text-xs text-red-700 mt-1 space-y-0.5">
                    {errors.map((error, index) => (
                      <li key={index}>• {error}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        )}

        {/* Required Fields Info */}
        <Card className="bg-gradient-to-r from-[#7F56D9]/5 to-[#6941C6]/5 border-[#7F56D9]/20 shadow-xs">
          <CardContent className="p-3">
            <div className="flex items-start space-x-3">
              <div className="w-8 h-8 bg-[#7F56D9]/10 rounded-lg flex items-center justify-center flex-shrink-0">
                <AlertCircle className="w-4 h-4 text-[#7F56D9]" />
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-[#7F56D9] mb-1">
                  Required Fields Status
                </p>
                <div className="space-y-1 mb-2">
                  {DB_FIELDS.required.map((field) => {
                    const isMapped = isFieldMapped(field.key);
                    return (
                      <div
                        key={field.key}
                        className="flex items-center gap-2 text-xs"
                      >
                        <div
                          className={`w-2 h-2 rounded-full ${isMapped ? 'bg-[#7F56D9]' : 'bg-gray-300'}`}
                        ></div>
                        <span
                          className={`font-medium ${isMapped ? 'text-green-700' : 'text-red-600'}`}
                        >
                          {field.label}
                        </span>
                        <span
                          className={`text-xs ${isMapped ? 'text-green-600' : 'text-red-500'}`}
                        >
                          {isMapped ? 'Mapped' : 'Not mapped'}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="flex items-center gap-4 mt-2 text-xs text-gray-600">
                  {(() => {
                    const mappedCount = DB_FIELDS.required.filter((field) =>
                      isFieldMapped(field.key)
                    ).length;
                    const notMappedCount =
                      DB_FIELDS.required.length - mappedCount;

                    return (
                      <>
                        <div className="flex items-center gap-1">
                          <div className="w-2 h-2 bg-[#7F56D9] rounded-full"></div>
                          <span>Mapped ({mappedCount})</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <div className="w-2 h-2 bg-gray-300 rounded-full"></div>
                          <span>Not mapped ({notMappedCount})</span>
                        </div>
                      </>
                    );
                  })()}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Fixed Navigation */}
      <div className="fixed bottom-0 left-0 right-0 border-t border-gray-200 bg-white p-4 z-50">
        <div className="max-w-4xl mx-auto flex justify-between">
          <Button
            onClick={onBack}
            variant="outline"
            className="flex items-center gap-2 border-gray-300 text-gray-700 hover:bg-gray-50"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Button>
          <Button
            onClick={handleNext}
            className="flex items-center gap-2 bg-[#7F56D9] hover:bg-[#6941C6] text-white"
          >
            Next
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};
