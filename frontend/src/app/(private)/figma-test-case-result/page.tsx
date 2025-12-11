/* eslint-disable @typescript-eslint/no-explicit-any */
'use client';

import { DeleteDialog } from '@/components/custom/deleteDialog';
import Loader from '@/components/custom/loder';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  TestCaseResponse,
  TestCaseResponseArray,
  testCaseResponseAtom,
  TestCaseStep,
} from '@/context/figmaAtoms/testCasesAtom';
import { closeApiRequest, openApiRequest } from '@/utils/api-resolver/api';
import { getCurrentUser, User } from '@/utils/userUtils';
import {
  ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { AnimatePresence, motion } from 'framer-motion';
import { useAtom } from 'jotai';
import Cookies from 'js-cookie';
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  Edit3Icon,
  Trash2Icon,
} from 'lucide-react';
import Image from 'next/image';
import * as React from 'react';
import { toast } from 'sonner';
import * as XLSX from 'xlsx';
import ImageViewDialog from './ImageViewDialog';
import TestViewTopBar from './testViewTopBar';

// Interface for API response
interface AssignTestCasesResponse {
  success: boolean;
  message: string;
  data: {
    testSuiteId: string;
    totalCasesInSuite: number;
  };
}
export type TestStep = {
  stepNumber: number;
  stepDescription: string;
};

// Interfaces for Test Suite
interface TestSuiteData {
  id: string;
  title: string;
  totalCases: number;
  createdAt: string;
}

interface TestSuiteResponse {
  success: boolean;
  data: TestSuiteData[];
}

type TestCase = {
  id: string;
  _id: string;
  title: string;
  type?: string; // Added type property as optional
  steps: string;
  actualResult: string;
  expectedResult: string;
  source: string;
  figmaUrl: string;
};

const convertResponseToTableFormat = (response: TestCaseResponse): TestCase => {
  const data = response || {};

  const steps = Array.isArray(data.steps) ? data.steps : [];
  const actualResult = Array.isArray(data.actualResult)
    ? data.actualResult
    : [];
  const expectedResults = Array.isArray(data.expectedResult)
    ? data.expectedResult
    : [];

  // Handle new step structure - convert step objects to readable strings
  const stepsText = steps
    .map((step: any) => {
      if (typeof step === 'string') {
        // Backward compatibility for old string format
        // Remove "Step X:" prefix if it exists since we'll use ordered list
        return step.replace(/^Step \d+:\s*/, '');
      } else if (
        step &&
        typeof step === 'object' &&
        'stepDescription' in step
      ) {
        // New object format with stepDescription, action, expectedResult, etc.
        const stepObj = step as TestCaseStep;
        let stepText = stepObj.stepDescription;

        // Add action if different from description
        if (
          stepObj.action &&
          stepObj.action.trim() &&
          stepObj.action !== stepObj.stepDescription
        ) {
          stepText += ` (Action: ${stepObj.action})`;
        }

        // Add expected result if available
        if (stepObj.expectedResult && stepObj.expectedResult.trim()) {
          stepText += ` (Expected: ${stepObj.expectedResult})`;
        }

        return stepText;
      }
      return String(step);
    })
    .join('\n');

  // For expected results, extract from step objects if available, otherwise use the legacy array
  const stepExpectedResults = steps
    .filter(
      (step): step is TestCaseStep =>
        step &&
        typeof step === 'object' &&
        'expectedResult' in step &&
        Boolean(step.expectedResult) &&
        step.expectedResult.trim() !== ''
    )
    .map((step) => step.expectedResult);

  const finalExpectedResults =
    stepExpectedResults.length > 0 ? stepExpectedResults : expectedResults;

  // For actual results, extract from step objects if available, otherwise use the legacy array
  const stepActualResults = steps
    .filter((step): step is TestCaseStep => {
      return (
        step &&
        typeof step === 'object' &&
        'actualResult' in step &&
        typeof step.actualResult === 'string' &&
        step.actualResult.trim() !== ''
      );
    })
    .map((step, index) => {
      const stepNumber = step.stepNumber || index + 1;
      return `Step ${stepNumber}: ${step.actualResult}`;
    });

  const finalActualResults =
    stepActualResults.length > 0 ? stepActualResults : actualResult;

  return {
    _id: data._id,
    id: data.testCaseId || 'Unknown ID',
    title: data.title || 'Untitled Test Case',
    type: data.type || 'Functional',
    steps: stepsText,
    actualResult:
      finalActualResults.length > 0
        ? finalActualResults.join('\n')
        : 'Not executed yet',
    expectedResult: finalExpectedResults.join('\n'),
    source: data.figmaUrl ? 'Figma' : 'Manual',
    figmaUrl: data.figmaUrl || '',
  };
};

type EditableCellProps = {
  value: string;
  rowId: string;
  columnKey: string;
  updateCellValue: (
    rowId: string,
    columnKey: string,
    newValue: string
  ) => Promise<void>;
};

const EditableCell: React.FC<EditableCellProps> = ({
  value,
  rowId,
  columnKey,
  updateCellValue,
}) => {
  const [isEditing, setIsEditing] = React.useState(false);
  const [inputValue, setInputValue] = React.useState(value);
  const [isSaving, setIsSaving] = React.useState(false);
  const [cellHeight, setCellHeight] = React.useState<number>(0);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const displayRef = React.useRef<HTMLDivElement>(null);

  // Update inputValue when value prop changes
  React.useEffect(() => {
    setInputValue(value);
  }, [value]);

  // Auto-focus when editing starts and capture current height
  React.useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus();
      // Set cursor position to end
      textareaRef.current.setSelectionRange(
        textareaRef.current.value.length,
        textareaRef.current.value.length
      );
    }
  }, [isEditing]);

  // Function to start editing and capture current cell height
  const startEditing = () => {
    if (displayRef.current) {
      const currentHeight = displayRef.current.getBoundingClientRect().height;
      setCellHeight(currentHeight);
    }
    setIsEditing(true);
  };

  const handleCancel = () => {
    setInputValue(value);
    setIsEditing(false);
    setCellHeight(0); // Reset height to allow natural sizing
  };

  const handleApply = React.useCallback(async () => {
    if (inputValue.trim() === value.trim()) {
      setIsEditing(false);
      setCellHeight(0);
      return;
    }

    setIsSaving(true);
    try {
      await updateCellValue(rowId, columnKey, inputValue);
      setIsEditing(false);
      setCellHeight(0);
    } catch (error) {
      console.error('Error updating cell:', error);
      toast.error('Failed to save changes');
    } finally {
      setIsSaving(false);
    }
  }, [inputValue, value, rowId, columnKey, updateCellValue]);

  // Handle keyboard shortcuts
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      handleCancel();
    } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      handleApply();
    }
  };

  // Handle textarea input change
  const handleTextareaChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputValue(e.target.value);
  };

  // Handle clicking outside to save
  const handleClickOutside = React.useCallback(
    (e: MouseEvent) => {
      if (
        textareaRef.current &&
        !textareaRef.current.contains(e.target as Node)
      ) {
        handleApply();
      }
    },
    [handleApply]
  );

  React.useEffect(() => {
    if (isEditing) {
      document.addEventListener('mousedown', handleClickOutside);
      return () =>
        document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isEditing, handleClickOutside]);

  // Calculate minimum height for cells
  const getMinHeight = () => {
    if (!value) return 60; // Minimum height for empty cells
    const lines = value.split('\n').length;
    return Math.max(lines * 20 + 40, 60); // Dynamic based on content
  };

  return (
    <div
      ref={displayRef}
      className={`group relative w-full text-left align-top font-sans text-xs break-words whitespace-normal transition-all duration-200 ${
        isEditing
          ? 'bg-transparent border border-transparent cursor-text'
          : 'bg-transparent border border-transparent cursor-pointer'
      }`}
      style={{
        minHeight: isEditing ? `${cellHeight}px` : `${getMinHeight()}px`,
        height: isEditing ? `${cellHeight}px` : 'auto',
        padding: '12px',
        borderRadius: '6px',
      }}
      onClick={() => !isEditing && startEditing()}
      title={
        !isEditing
          ? columnKey === 'steps'
            ? 'Click to edit steps (add new steps by adding new lines)'
            : 'Click to edit'
          : columnKey === 'steps'
            ? 'Add new steps on new lines. Press Ctrl+Enter to save, Escape to cancel'
            : 'Press Ctrl+Enter to save, Escape to cancel'
      }
    >
      {/* Edit icon that appears on hover (only in view mode) */}
      {!isEditing && (
        <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-60 transition-opacity duration-200">
          <div className="bg-gray-100 text-gray-500 rounded p-1">
            <Edit3Icon className="h-3 w-3" />
          </div>
        </div>
      )}

      {/* Loading indicator for saving state (only show during save) */}
      {isSaving && (
        <div className="absolute top-2 right-2">
          <div className="w-3 h-3 border border-gray-400 border-t-transparent rounded-full animate-spin" />
        </div>
      )}

      {isEditing ? (
        // Editing mode - textarea that matches cell appearance exactly
        <div className="w-full pr-8">
          <textarea
            ref={textareaRef}
            value={inputValue}
            onChange={handleTextareaChange}
            onKeyDown={handleKeyDown}
            className="w-full resize-none border-none outline-none bg-transparent text-gray-700 placeholder-gray-400"
            style={{
              fontSize: '12px',
              lineHeight: '1.6',
              fontFamily: 'inherit',
              padding: '0',
              margin: '0',
              height: `${cellHeight - 24}px`, // Captured cell height minus padding
              overflowWrap: 'break-word',
              whiteSpace: 'pre-wrap',
              overflowY: 'auto',
            }}
            placeholder={`Enter ${
              columnKey === 'expectedResult'
                ? 'expected result'
                : columnKey === 'actualResult'
                  ? 'actual result'
                  : columnKey === 'steps'
                    ? 'steps (each step on a new line)\nExample:\nLogin to application\nNavigate to dashboard\nClick on settings button'
                    : columnKey.replace(/([A-Z])/g, ' $1').toLowerCase()
            }...`}
            disabled={isSaving}
          />
        </div>
      ) : (
        // Display mode - content with natural height
        <div className="w-full pr-8 text-gray-700">
          {columnKey === 'steps' ? (
            <ol
              className="list-inside list-decimal space-y-1"
              style={{ lineHeight: '1.5' }}
            >
              {value
                .split('\n')
                .filter((step) => step.trim())
                .map((step, index) => {
                  // Remove "Step X:" prefix since we're using an ordered list
                  const cleanStep = step.trim().replace(/^Step \d+:\s*/, '');
                  return (
                    <li key={index} className="text-gray-700">
                      {cleanStep}
                    </li>
                  );
                })}
            </ol>
          ) : (
            <div style={{ lineHeight: '1.6' }}>
              {value || (
                <span className="text-gray-400 italic">
                  Click to add content...
                </span>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default function TestCaseTable() {
  const [testCaseResponses, setTestCaseResponses] =
    useAtom(testCaseResponseAtom);

  // Initialize with empty array
  const [data, setData] = React.useState<TestCase[]>([]);
  const [pagination, setPagination] = React.useState({
    pageIndex: 0,
    pageSize: 5,
  });
  const [rowSelection, setRowSelection] = React.useState({});

  // State for regeneration modal
  const [isRegenerating, setIsRegenerating] = React.useState(false);
  const [currentRegeneratingFrame, setCurrentRegeneratingFrame] =
    React.useState<{
      name: string;
      imageUrl: string;
    } | null>(null);
  const [user, setUser] = React.useState<User | null>(null);

  // State for test suite modal
  const [testSuiteModalOpen, setTestSuiteModalOpen] = React.useState(false);
  const [testSuites, setTestSuites] = React.useState<TestSuiteData[]>([]);
  const [selectedTestSuite, setSelectedTestSuite] = React.useState<string>('');
  const [isLoadingTestSuites, setIsLoadingTestSuites] = React.useState(false);
  const [isAssigningTestCases, setIsAssigningTestCases] = React.useState(false);

  // State for image view dialog
  const [imageDialogOpen, setImageDialogOpen] = React.useState(false);
  const [selectedImageUrl, setSelectedImageUrl] = React.useState<string>('');
  const [selectedImageTitle, setSelectedImageTitle] =
    React.useState<string>('');

  // State for delete confirmation modal
  const [confirmDeleteModal, setConfirmDeleteModal] = React.useState(false);
  const [deletingTestCase, setDeletingTestCase] = React.useState(false);
  const [testCaseToDelete, setTestCaseToDelete] = React.useState<string>('');

  // Load user from cookies
  React.useEffect(() => {
    const currentUser = getCurrentUser();
    setUser(currentUser);
  }, []);

  // Update data when testCaseResponses changes
  React.useEffect(() => {
    if (
      testCaseResponses &&
      Array.isArray(testCaseResponses) &&
      testCaseResponses.length > 0
    ) {
      try {
        console.log('hello worl data', testCaseResponses);
        const newData = testCaseResponses.map(convertResponseToTableFormat);
        console.log('Converted data for table:', newData);
        setData(newData);
      } catch (error) {
        console.error(
          'Error converting test case responses to table format:',
          error
        );
      }
    } else {
      console.log(
        'No test case responses available or invalid format:',
        testCaseResponses
      );
    }
  }, [testCaseResponses]);

  // Regenerate test cases function
  const handleRegenerateTestCases = async () => {
    if (!data || data.length === 0) {
      toast.error('No test cases available to regenerate');
      return;
    }

    // Prevent multiple simultaneous regenerations
    if (isRegenerating) {
      toast.warning('Please wait for the current regeneration to complete.');
      return;
    }

    // Get the first test case with a figma URL for regeneration
    const testCaseWithFigma = data.find((testCase) => testCase.figmaUrl);
    if (!testCaseWithFigma) {
      toast.error('No Figma URL found for regeneration');
      return;
    }

    setIsRegenerating(true);
    setCurrentRegeneratingFrame({
      name: testCaseWithFigma.title,
      imageUrl: testCaseWithFigma.figmaUrl,
    });

    try {
      const figmaFileKey = Cookies.get('figmaFileKey') || '';

      const response = await openApiRequest<
        | {
            success: boolean;
            count: number;
            data: TestCaseResponseArray;
          }
        | {
            testCases: TestCaseResponseArray;
          }
      >({
        method: 'post',
        url: 'api/v1/figma/generateTestCasesForFigma',
        data: {
          imageUrl: testCaseWithFigma.figmaUrl,
          userId: user?._id,
          figmaFrameId: testCaseWithFigma.id,
          figmaFileKey: figmaFileKey,
        },
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response?.status === 200) {
        try {
          // Handle both new and old response formats
          let testCases: TestCaseResponseArray = [];

          if (
            response.data &&
            'data' in response.data &&
            Array.isArray(response.data.data)
          ) {
            // New format with success, count, data wrapper
            testCases = response.data.data;
          } else if (
            response.data &&
            'testCases' in response.data &&
            Array.isArray(response.data.testCases)
          ) {
            // Old format with direct testCases array
            testCases = response.data.testCases;
          }

          if (testCases.length > 0) {
            setTestCaseResponses(testCases);
            toast.success('Test cases regenerated successfully');
          } else {
            toast.warning(
              'Test case format may not be optimal. Check console for details.'
            );
          }
        } catch (error) {
          console.error('Error parsing test case response:', error);
          toast.error('Error parsing test case data');
          return;
        }
      } else {
        toast.error('Failed to regenerate test cases');
      }
    } catch (error) {
      console.error('Error regenerating test cases:', error);
      toast.error('Error regenerating test cases');
    } finally {
      setIsRegenerating(false);
      setCurrentRegeneratingFrame(null);
    }
  };

  // Function to fetch all test suites
  const fetchTestSuites = React.useCallback(async () => {
    try {
      setIsLoadingTestSuites(true);
      const response = await closeApiRequest<TestSuiteResponse>({
        method: 'get',
        url: '/api/v1/testSuits/getAllTestSuites',
        headers: { 'Content-Type': 'application/json' },
      });

      if (response.success && response.data) {
        setTestSuites(response.data);
      } else {
        console.error('Failed to fetch test suites:', response);
        toast.error('Failed to load test suites');
      }
    } catch (error) {
      console.error('Error fetching test suites:', error);
      toast.error('Error loading test suites');
    } finally {
      setIsLoadingTestSuites(false);
    }
  }, []);

  // Function to handle opening test suite modal
  const handleAddToTestSuite = () => {
    const selectedRows = table.getSelectedRowModel().rows;
    if (selectedRows.length === 0) {
      toast.error('Please select at least one test case');
      return;
    }
    setSelectedTestSuite('');
    setTestSuiteModalOpen(true);
    fetchTestSuites();
  };

  // Function to handle test suite selection
  const handleTestSuiteSelection = (testSuiteId: string) => {
    setSelectedTestSuite(testSuiteId);
  };

  // Function to handle opening image dialog
  const handleViewImage = (imageUrl: string, title: string) => {
    setSelectedImageUrl(imageUrl);
    setSelectedImageTitle(title);
    setImageDialogOpen(true);
  };

  // Function to handle closing image dialog
  const handleCloseImageDialog = () => {
    setImageDialogOpen(false);
    setSelectedImageUrl('');
    setSelectedImageTitle('');
  };

  // Function to handle adding test cases to selected test suite
  const handleAddToSelectedSuites = async () => {
    if (!selectedTestSuite) {
      toast.error('Please select a test suite');
      return;
    }

    // Get selected rows from table
    const selectedRows = table.getSelectedRowModel().rows;
    if (selectedRows.length === 0) {
      toast.error('No test cases selected');
      return;
    }

    // Extract test case IDs from selected rows
    const selectedTestCaseIds = selectedRows
      .map((row) => {
        const testCaseId = row.original.id;
        // Find the corresponding test case response to get the actual _id
        const testCaseResponse = testCaseResponses?.find(
          (tc) => tc.testCaseId === testCaseId
        );
        return testCaseResponse?._id || testCaseId;
      })
      .filter(Boolean); // Remove any undefined values

    if (selectedTestCaseIds.length === 0) {
      toast.error('No valid test case IDs found');
      return;
    }

    try {
      // Set loading state
      setIsAssigningTestCases(true);

      // Show loading state
      const loadingToast = toast.loading(
        `Assigning ${selectedTestCaseIds.length} test case(s) to suite...`
      );

      const response = await closeApiRequest<AssignTestCasesResponse>({
        method: 'post',
        url: `/api/v1/testCases/assignTestCasesToTestSuite/${selectedTestSuite}`,
        headers: { 'Content-Type': 'application/json' },
        data: { testCaseIds: selectedTestCaseIds },
      });

      // Dismiss loading toast
      toast.dismiss(loadingToast);

      if (response.success) {
        toast.success(
          `Successfully assigned ${selectedTestCaseIds.length} test case(s) to the selected test suite`
        );
        setTestSuiteModalOpen(false);
        setSelectedTestSuite('');

        // Remove assigned test cases from global state
        const assignedTestCaseIds = selectedRows.map((row) => row.original.id);
        const updatedTestCaseResponses = testCaseResponses?.filter(
          (tc) => !assignedTestCaseIds.includes(tc.testCaseId)
        );
        setTestCaseResponses(updatedTestCaseResponses || []);

        // Remove assigned test cases from local state
        setData((prevData) =>
          prevData.filter(
            (testCase) => !assignedTestCaseIds.includes(testCase.id)
          )
        );

        // Clear the row selection after successful assignment
        setRowSelection({});
      } else {
        toast.error(`Failed to assign test cases: ${response.message}`);
      }
    } catch (error) {
      console.error('Error during test case assignment:', error);
      toast.error('An unexpected error occurred while assigning test cases');
    } finally {
      setIsAssigningTestCases(false);
    }
  };

  // Function to handle delete row click (opens confirmation modal)
  const handleDeleteRow = (testCaseId: string) => {
    setTestCaseToDelete(testCaseId);
    setConfirmDeleteModal(true);
  };

  // Function to handle cancel delete
  const handleCancelDelete = () => {
    setConfirmDeleteModal(false);
    setTestCaseToDelete('');
  };

  // Function to execute test case deletion
  const executeDeleteTestCase = async () => {
    if (!testCaseToDelete) {
      toast.error('No test case selected for deletion');
      return;
    }

    try {
      setDeletingTestCase(true);

      // Find the corresponding test case response to get the actual _id
      const testCaseResponse = testCaseResponses?.find(
        (tc) => tc.testCaseId === testCaseToDelete
      );
      const actualId = testCaseResponse?._id || testCaseToDelete;

      const response = await closeApiRequest<{ message: string }>({
        method: 'delete',
        url: `/api/v1/testCases/deleteTestCase/${actualId}`,
        headers: { 'Content-Type': 'application/json' },
      });

      if (response.message) {
        toast.success('Test case deleted successfully');

        // Update local state - remove from testCaseResponses
        const updatedTestCaseResponses = testCaseResponses?.filter(
          (tc) => tc._id !== actualId
        );
        setTestCaseResponses(updatedTestCaseResponses || []);

        // Update local state - remove from data
        setData((prevData) =>
          prevData.filter((testCase) => testCase._id !== actualId)
        );

        // Close modal and reset state
        setConfirmDeleteModal(false);
        setTestCaseToDelete('');
      } else {
        toast.error(
          `Failed to delete test case: ${response.message || 'Unknown error'}`
        );
      }
    } catch (error) {
      console.error('Error deleting test case:', error);
      toast.error('An unexpected error occurred while deleting the test case');
    } finally {
      setDeletingTestCase(false);
    }
  };

  // Function to update cell value with API call
  const updateCellValue = async (
    rowId: string,
    columnKey: string,
    newValue: string
  ) => {
    // Preserve current pagination state
    const currentPagination = { ...pagination };

    try {
      // Find the original test case response to get the current data structure
      const originalTestCase = testCaseResponses?.find(
        (response) => response._id === rowId
      );

      if (!originalTestCase) {
        console.error('Test case not found for rowId:', rowId);
        throw new Error('Test case not found');
      }

      // Prepare the data based on the column type
      let apiData: any = {};

      if (columnKey === 'steps') {
        // For steps, we need to reconstruct the steps array with proper structure
        const stepLines = newValue.split('\n').filter((line) => line.trim());

        const updatedSteps: TestStep[] = [];

        // Process each step line from the input
        stepLines.forEach((stepLine, index) => {
          let stepDescription = '';

          // Extract step description from the formatted text
          // Remove "Step X: " prefix and any additional info in parentheses
          const match = stepLine.match(/^Step \d+:\s*(.+?)(?:\s*\(|$)/);
          if (match) {
            stepDescription = match[1].trim();
          } else {
            // If there's no "Step X:" prefix, use the entire line as description
            stepDescription = stepLine.trim();
          }

          // If there's an existing step at this index, update it
          if (index < originalTestCase.steps.length) {
            const originalStep = originalTestCase.steps[index];
            updatedSteps.push({
              ...originalStep,
              stepDescription: stepDescription || originalStep.stepDescription,
            });
          } else {
            // This is a new step, create a new step object
            updatedSteps.push({
              stepNumber: index + 1,
              stepDescription: stepDescription,
            });
          }
        });

        apiData = { steps: updatedSteps };
      } else if (columnKey === 'expectedResult') {
        // For expectedResult, send as array of strings
        const expectedResultArray = newValue
          .split('\n')
          .filter((line) => line.trim())
          .map((line) => line.trim());

        apiData = { expectedResult: expectedResultArray };
      } else if (columnKey === 'actualResult') {
        // For actualResult, send as array of strings
        const actualResultArray = newValue
          .split('\n')
          .filter((line) => line.trim())
          .map((line) => line.trim());

        apiData = { actualResult: actualResultArray };
      } else {
        // For other fields like title, send as string
        apiData = { [columnKey]: newValue };
      }

      await closeApiRequest({
        method: 'patch',
        url: `/api/v1/testCases/updateTestCase/${rowId}`,
        headers: { 'Content-Type': 'application/json' },
        data: apiData,
      });

      // If API call is successful, update local state without affecting pagination
      setData((prevData) => {
        const updatedData = prevData.map((testCase) =>
          testCase._id === rowId
            ? { ...testCase, [columnKey]: newValue }
            : testCase
        );
        return updatedData;
      });

      // Also update testCaseResponses with the proper structure
      setTestCaseResponses(
        (prevResponses) =>
          prevResponses?.map((response) =>
            response._id === rowId ? { ...response, ...apiData } : response
          ) || []
      );

      // Ensure pagination state is preserved after successful update
      setTimeout(() => {
        if (currentPagination.pageIndex !== pagination.pageIndex) {
          setPagination(currentPagination);
        }
      }, 0);

      // Show success message with field name
      const fieldName =
        columnKey === 'expectedResult'
          ? 'Expected Result'
          : columnKey === 'actualResult'
            ? 'Actual Result'
            : columnKey.charAt(0).toUpperCase() + columnKey.slice(1);
      toast.success(`${fieldName} updated successfully`);
    } catch (error) {
      console.error('Error updating cell:', error);
      toast.error(`Failed to update ${columnKey}. Please try again.`);
      throw error; // Re-throw to let the calling function handle it
    }
  };

  const columns: ColumnDef<TestCase>[] = [
    {
      id: 'select',
      size: 50,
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
      size: 100,
      cell: ({ row }) => (
        <span className="p-1 text-left align-top font-sans text-xs break-words whitespace-normal text-gray-600 hover:bg-gray-100">
          {row.original.id}
        </span>
      ),
    },
    {
      accessorKey: 'title',
      header: 'Title',
      size: 200,
      cell: ({ row }) => (
        <EditableCell
          value={row.original.title}
          rowId={row.original._id}
          columnKey="title"
          updateCellValue={updateCellValue}
        />
      ),
    },
    {
      accessorKey: 'type',
      header: 'Type',
      size: 120,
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
      size: 300,
      cell: ({ row }) => (
        <EditableCell
          value={row.original.steps}
          rowId={row.original._id}
          columnKey="steps"
          updateCellValue={updateCellValue}
        />
      ),
    },
    // {
    //   accessorKey: 'actualResult',
    //   header: 'Actual Result',
    //   size: 250,
    //   cell: ({ row }) => (
    //     <EditableCell
    //       value={row.original.actualResult}
    //       rowId={row.original.id}
    //       updateCellValue={updateCellValue}
    //     />
    //   ),
    // },
    {
      accessorKey: 'expectedResult',
      header: 'Expected Result',
      size: 250,
      cell: ({ row }) => (
        <EditableCell
          value={row.original.expectedResult}
          rowId={row.original._id}
          columnKey="expectedResult"
          updateCellValue={updateCellValue}
        />
      ),
    },
    {
      accessorKey: 'source',
      header: 'Source',
      size: 120,
      cell: ({ row }) => (
        <div className="p-1 text-left align-top font-sans text-xs break-words whitespace-normal text-gray-600 hover:bg-gray-100">
          <div className="flex flex-col items-start gap-2">
            {row.original.figmaUrl && (
              <div
                onClick={() =>
                  handleViewImage(row.original.figmaUrl, row.original.title)
                }
                className="group relative h-16 w-24 overflow-hidden rounded border border-gray-200 transition-all hover:border-blue-400 cursor-pointer"
                title="Click to view full image"
              >
                <div className="bg-opacity-0 group-hover:bg-opacity-30 absolute inset-0 z-10 flex items-center justify-center bg-black opacity-0 transition-all group-hover:opacity-100">
                  <span className="bg-opacity-80 rounded bg-white px-1 py-0.5 text-[10px] font-medium text-gray-800">
                    View
                  </span>
                </div>
                <Image
                  src={row.original.figmaUrl}
                  alt="Figma Frame"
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
              </div>
            )}
          </div>
        </div>
      ),
    },
    {
      id: 'actions',
      header: 'Action',
      size: 80,
      cell: ({ row }) => (
        <div className="flex items-center justify-center h-full w-full min-h-[80px] py-2">
          <div className="flex items-center justify-center p-2 rounded-md hover:bg-red-50 transition-colors duration-200">
            <Trash2Icon
              className="h-4 w-4 cursor-pointer hover:scale-110 text-red-500 transition-transform duration-200"
              onClick={() => handleDeleteRow(row.original._id)}
              // title="Delete test case"
            />
          </div>
        </div>
      ),
    },
  ];

  // Memoize the table configuration to prevent unnecessary re-renders
  const table = useReactTable({
    data,
    columns,
    getRowId: (row) => row._id, // Use _id instead of id for better stability
    state: { pagination, rowSelection },
    onPaginationChange: setPagination,
    onRowSelectionChange: setRowSelection,
    getCoreRowModel: getCoreRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    enableRowSelection: true,
    // Add these options to prevent unnecessary re-renders
    manualPagination: false,
    autoResetPageIndex: false, // This prevents pagination reset on data changes
    // Additional stability options
    enableSorting: false,
    enableFilters: false,
  });

  function exportToExcel(dataToExport: TestCase[]) {
    const ws = XLSX.utils.json_to_sheet(dataToExport);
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
            Description: `Test Case ID: ${testCase.id}\nType: ${testCase.type || 'Functional'}\nSource: ${testCase.source || 'Figma'}`,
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
                  ? `Test Case ID: ${testCase.id}\nType: ${testCase.type || 'Functional'}\nSource: ${testCase.source || 'Figma'}`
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
      const fileName = `Xray_Figma_TestCases_${dateString}.xlsx`;

      XLSX.writeFile(wb, fileName);
      toast.success(`Xray export successful: ${fileName}`);
    } catch (error) {
      console.error('Error exporting to Xray:', error);
      toast.error('Failed to export to Xray. Please try again.');
    }
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden">
      {/* Full Screen Regeneration Overlay */}
      {isRegenerating && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="animate-in fade-in-0 zoom-in-95 duration-500 flex flex-col items-center space-y-8 rounded-sm bg-white p-10 shadow-xl max-w-2xl mx-4">
            {/* Frame Preview */}
            <div className="relative h-64 w-96 overflow-hidden rounded-xl border-2 border-gray-200 shadow-lg bg-gray-50">
              <Image
                src={currentRegeneratingFrame?.imageUrl || ''}
                alt={currentRegeneratingFrame?.name || 'Frame'}
                fill
                className="object-contain"
                priority
              />
            </div>

            {/* Loading Animation */}
            <div className="flex flex-col items-center space-y-4">
              <div className="relative">
                <Loader size="small" />
                <div className="absolute inset-0 animate-ping rounded-full bg-blue-400 opacity-20"></div>
              </div>

              {/* Text Content */}
              <div className="text-center max-w-md">
                <h3 className="text-2xl font-bold text-gray-900 tracking-tight">
                  Regenerating Test Cases
                </h3>
                <div className="mt-4 space-y-2">
                  <p className="text-base text-gray-700 leading-relaxed">
                    Creating fresh test cases for
                  </p>
                  <div className="inline-flex items-center px-4 py-2 bg-gradient-to-r from-blue-50 to-indigo-50 rounded-full border border-blue-100">
                    <span className="text-sm font-semibold text-blue-700 truncate max-w-xs">
                      {currentRegeneratingFrame?.name}
                    </span>
                  </div>
                </div>
                <p className="mt-4 text-sm text-gray-500 font-medium">
                  Please wait while we analyze your design...
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      <TestViewTopBar
        onExportToExcel={() => exportToExcel(data)}
        onExportToXray={() => exportToXray(data)}
      />
      <div className="flex-1 overflow-hidden bg-[#FAFAFA] px-2">
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between ml-3 pt-3 pb-3">
            <h2 className="text-xl font-semibold text-gray-800">Test Cases</h2>
            <div className="flex items-center gap-3 mr-3">
              <Button
                variant="outline"
                className="text-sm px-3"
                onClick={handleRegenerateTestCases}
                disabled={isRegenerating}
              >
                <Image
                  src="/icon/magic.svg"
                  width={16}
                  height={16}
                  alt="add"
                  className="flex-shrink-0"
                />
                <span className="truncate">
                  {isRegenerating ? 'Regenerating...' : 'Regenerate Test Cases'}
                </span>
              </Button>
              <Button
                variant={'secondary'}
                onClick={handleAddToTestSuite}
                disabled={Object.keys(rowSelection).length === 0}
              >
                Add to Test Suite{' '}
                {/* {Object.keys(rowSelection).length > 0 &&
                  `(${Object.keys(rowSelection).length})`} */}
              </Button>
            </div>
          </div>
          <div className="mx-4 flex flex-1 flex-col rounded-lg border border-gray-200 bg-white shadow-sm overflow-hidden min-h-0">
            <div className="flex flex-col h-full">
              {/* Scrollable table container with fixed headers */}
              <div
                className="flex-1 overflow-auto"
                style={{ scrollBehavior: 'smooth' }}
              >
                <div className="min-w-[990px]">
                  <Table className="relative">
                    <TableHeader className="sticky top-0 z-20 bg-white shadow-sm border-b">
                      {table.getHeaderGroups().map((headerGroup) => (
                        <TableRow key={headerGroup.id}>
                          {headerGroup.headers.map((header) => (
                            <TableHead
                              key={header.id}
                              className="py-3 px-2 text-left text-xs font-semibold break-words whitespace-normal text-gray-700 bg-white border-b border-gray-200"
                              style={{ width: header.getSize() }}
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
                    <TableBody className="bg-white">
                      <AnimatePresence mode="popLayout">
                        {table.getRowModel().rows?.length ? (
                          table.getRowModel().rows.map((row) => (
                            <motion.tr
                              key={row.id}
                              initial={{ opacity: 0, height: 0, scale: 0.95 }}
                              animate={{
                                opacity: 1,
                                height: 'auto',
                                scale: 1,
                                transition: {
                                  duration: 0.3,
                                  ease: 'easeOut',
                                },
                              }}
                              exit={{
                                opacity: 0,
                                height: 0,
                                scale: 0.95,
                                transition: {
                                  duration: 0.25,
                                  ease: 'easeIn',
                                },
                              }}
                              layout
                              transition={{
                                layout: { duration: 0.2 },
                                opacity: { duration: 0.3 },
                              }}
                              className={`border-b border-gray-200 transition-colors hover:bg-gray-50 data-[state=selected]:bg-blue-50 ${
                                row.getIsSelected() ? 'bg-blue-50' : 'bg-white'
                              }`}
                              data-state={row.getIsSelected() && 'selected'}
                              style={{ display: 'table-row' }}
                            >
                              {row.getVisibleCells().map((cell) => (
                                <TableCell
                                  key={cell.id}
                                  className="p-2 text-left align-top text-xs break-words whitespace-normal hover:bg-gray-100"
                                  style={{ width: cell.column.getSize() }}
                                >
                                  {flexRender(
                                    cell.column.columnDef.cell,
                                    cell.getContext()
                                  )}
                                </TableCell>
                              ))}
                            </motion.tr>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell
                              colSpan={columns.length}
                              className="h-24 text-center"
                            >
                              {!testCaseResponses ||
                              !Array.isArray(testCaseResponses) ||
                              testCaseResponses.length === 0
                                ? 'No test cases available. Generate test cases to see them here.'
                                : 'No matching results found.'}
                            </TableCell>
                          </TableRow>
                        )}
                      </AnimatePresence>
                    </TableBody>
                  </Table>
                </div>
              </div>

              {/* Pagination - fixed at bottom */}
              <div className="flex-shrink-0 border-t bg-white">
                <div className="overflow-x-auto">
                  <div className="min-w-[990px] px-4 py-2">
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

      {/* Test Suite Selection Modal */}
      <Dialog open={testSuiteModalOpen} onOpenChange={setTestSuiteModalOpen}>
        <DialogContent className="max-w-xs">
          <DialogHeader>
            <DialogTitle>Add to Test Suite</DialogTitle>
          </DialogHeader>

          <div className="py-4">
            {isLoadingTestSuites ? (
              <div className="flex justify-center items-center py-8">
                <Loader size="small" />
              </div>
            ) : testSuites.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                No test suites found
              </div>
            ) : (
              <RadioGroup
                value={selectedTestSuite}
                onValueChange={handleTestSuiteSelection}
                className="space-y-3 max-h-60 overflow-y-auto"
              >
                {testSuites.map((testSuite) => (
                  <div
                    key={testSuite.id}
                    className="flex items-center space-x-3 p-2 hover:bg-gray-50 rounded"
                  >
                    <RadioGroupItem value={testSuite.id} id={testSuite.id} />
                    <div className="flex-1">
                      <Label
                        htmlFor={testSuite.id}
                        className="text-sm font-medium cursor-pointer"
                      >
                        {testSuite.title}
                      </Label>
                      {/* <div className="text-xs text-gray-500">
                        {testSuite.totalCases} test cases • Created{' '}
                        {new Date(testSuite.createdAt).toLocaleDateString()}
                      </div> */}
                    </div>
                  </div>
                ))}
              </RadioGroup>
            )}
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setTestSuiteModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant={'secondary'}
              onClick={handleAddToSelectedSuites}
              disabled={
                !selectedTestSuite ||
                isLoadingTestSuites ||
                isAssigningTestCases
              }
            >
              {isAssigningTestCases ? <>Assigning...</> : 'Add to Suite'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Image View Dialog */}
      <ImageViewDialog
        isOpen={imageDialogOpen}
        onClose={handleCloseImageDialog}
        imageUrl={selectedImageUrl}
        imageTitle={selectedImageTitle}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteDialog
        openDeleteModal={confirmDeleteModal}
        onOpenChange={handleCancelDelete}
        onDelete={executeDeleteTestCase}
        title="Confirm Deletion"
        description="Are you sure you want to delete this test case? This action cannot be undone"
        isLoading={deletingTestCase}
      />
    </div>
  );
}
