'use client';

import { ScrollArea } from '@/components/ui/scroll-area';
import {
  ArrowLeft,
  ChevronLeftIcon,
  ChevronRightIcon,
  Eye,
  MoreHorizontalIcon,
  Trash2,
} from 'lucide-react';
import { useRouter } from 'next/navigation';
import React, { useCallback, useEffect, useState } from 'react';

import CreateTestRunForm, { FormValues } from '../createTestRunForm';
import { formatTestSuitesForEdit } from '../helper';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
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
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';

import { getTagColor, TEST_CASE_TYPES_MAP } from '@/constant/commonConstent';
import { formatDateToReadable } from '@/lib/formatDateToReadable';
import { closeApiRequest, openApiRequest } from '@/utils/api-resolver/api';
import {
  hasTestPlanEditPermission,
  isCurrentUserProjectAdmin,
} from '@/utils/permissions';

import { DeleteDialog } from '@/components/custom/deleteDialog';
import Loader from '@/components/custom/loder';
import ActionDropdown from '@/components/ui/ActionDropdown';
import { Progress } from '@/components/ui/progress';
import { DeleteTestRunResponse } from 'aws-sdk/clients/apptest';
import { Filter } from 'lucide-react';
import { toast } from 'sonner';
import FilterTestRunTestCases from '../filterTestRunTestCases';
import ShareTestRunDialog from '../shareTestRunDialog';
import type {
  ApiResponse,
  RemoveTestCasesFromTestRunResponse,
  TestRun,
} from '../testRunTypes';
import TestCaseDetails from './testCaseDetails';
import UserAssignmentDropdown from './userAssignmentDropdown';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

type Suite = { id: string; name: string; completed: number; total: number };
interface TestCaseRaw {
  _id: string;
  testCaseId: string;
  title: string;
  assignedTo: string;
  typeOfTestCase: string;
  status: string;
  testSuiteId: string;
  globalTestCaseObjectId: string;
  steps?: Array<{
    stepDescription: string;
    expectedResult?: string;
    actualResult?: string;
  }>;
  expectedResult?: string;
  actualResult?: string | string[];
  actualResultSummary?: string;
}

type TestCase = {
  id: string;
  testCaseId: {
    testCaseId: string;
    title: string;
    assignedTo: string;
    typeOfTestCase: string;
  };
  globalTestCaseObjectId: string;
  status: string;
  suiteId: string;
  steps?: Array<{
    stepDescription: string;
    expectedResult?: string;
    actualResult?: string;
  }>;
  expectedResult?: string;
  actualResult?: string | string[];
  actualResultSummary?: string;
};

interface FilterFormData {
  assignedToId: string;
  priority?: string[];
  typeOfTestCase?: string[];
  status?: string[];
  createdWithin: string;
}

interface ProgressData {
  progress: number;
  testedCount: number;
  totalTestCases: number;
}

interface PaginationData {
  totalItems: number;
  totalPages: number;
  currentPage: number;
  itemsPerPage: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
  nextPage: number | null;
  previousPage: number | null;
}

interface ApiTestCasesResponse {
  testCases: TestCaseRaw[];
  pagination: PaginationData;
}

// Helper function to get status-based styling
const getStatusStyling = (status: string) => {
  switch (status.toLowerCase()) {
    case 'passed':
      return 'bg-emerald-50 border-emerald-500 text-emerald-700 shadow-sm';
    case 'failed':
      return 'bg-red-50 border-red-500 text-red-700 shadow-sm';
    case 'pending':
      return 'bg-amber-50 border-amber-500 text-amber-700 shadow-sm';
    case 'blocked':
      return 'bg-slate-50 border-slate-500 text-slate-700 shadow-sm';
    case 'in progress':
    case 'in_progress':
    case 'inprogress':
      return 'bg-blue-50 border-blue-500 text-blue-700 shadow-sm';
    case 'skipped':
      return 'bg-violet-50 border-violet-500 text-violet-700 shadow-sm';
    default:
      return 'bg-gray-50 border-gray-500 text-gray-700 shadow-sm';
  }
};

export default function ExecuteTestRun({
  params,
}: {
  params: Promise<{ executeTestRunId: string }>;
}) {
  const { executeTestRunId } = React.use(params);
  const router = useRouter();

  // add this
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const shareLink = `${origin}/test-run/${executeTestRunId}`;

  const [run, setRun] = useState<TestRun | null>(null);
  const [suites, setSuites] = useState<Suite[]>([]);
  const [casesBySuite, setCasesBySuite] = useState<Record<string, TestCase[]>>(
    {}
  );
  const [selectedSuiteId, setSelectedSuiteId] = useState('');
  const [selectedCases, setSelectedCases] = useState<Set<string>>(new Set());

  const [loadingSuites, setLoadingSuites] = useState(true);
  const [errorSuites, setErrorSuites] = useState<string | null>(null);
  const [loadingCases, setLoadingCases] = useState(false);
  const [errorCases, setErrorCases] = useState<string | null>(null);

  const [showShareDialog, setShowShareDialog] = useState(false);
  const [openDeleteModal, setOpenDeleteModal] = useState(false);
  const [openViewTestCaseModal, setOpenViewTestCaseModal] = useState(false);
  const [openEditTestRunModal, setOpenEditTestRunModal] = useState(false);
  const [editTestRunData, setEditTestRunData] = useState<FormValues>();

  const [searchValue, setSearchValue] = useState('');
  const [activeFilters, setActiveFilters] = useState<FilterFormData | null>(
    null
  );
  const [isFilterActive, setIsFilterActive] = useState(false);
  const [deletLoading, setDeletLoading] = useState(false);
  const [bulkRemoveLoading, setBulkRemoveLoading] = useState(false);
  const [showBulkRemoveConfirm, setShowBulkRemoveConfirm] = useState(false);
  const [viewTestCaseData, setViewTestCaseData] = useState<{
    testCaseId: string;
    testRunId: string;
  }>();
  const [closeTestRunModal, setCloseTestRunModal] = useState(false);
  const [isLoadingCloseTestRun, setisLoadingCloseTestRun] = useState(false);
  const [removeConfirmModal, setRemoveConfirmModal] = useState(false);
  const [removeTestCaseData, setRemoveTestCaseData] = useState<{
    suiteId: string;
    testCaseId: string;
    testCaseTitle: string;
  } | null>(null);

  const [hasRemovePermission, setHasRemovePermission] = useState(false);

  // Pagination state
  const [pagination, setPagination] = useState({
    pageIndex: 0, // 0-based for internal use
    pageSize: 10,
  });

  const [apiPagination, setApiPagination] = useState<PaginationData>({
    totalItems: 0,
    totalPages: 1,
    currentPage: 1,
    itemsPerPage: 10,
    hasNextPage: false,
    hasPreviousPage: false,
    nextPage: null,
    previousPage: null,
  });

  // Progress state
  const [progressData, setProgressData] = useState<ProgressData>({
    progress: 0,
    testedCount: 0,
    totalTestCases: 0,
  });
  const [loadingProgress, setLoadingProgress] = useState(true);

  const fetchTestRunProgress = useCallback(async () => {
    setLoadingProgress(true);
    try {
      const response = await closeApiRequest<ProgressData>({
        method: 'get',
        url: `/api/v1/testRun/getTestRunProgress/${executeTestRunId}`,
        headers: { 'Content-Type': 'application/json' },
      });
      setProgressData(response);
    } catch (e) {
      console.error('Failed to fetch progress:', e);
      // Keep default progress data on error
    } finally {
      setLoadingProgress(false);
    }
  }, [executeTestRunId]);

  const fetchTestRun = useCallback(async () => {
    setLoadingSuites(true);
    try {
      const response = await closeApiRequest<ApiResponse>({
        method: 'get',
        url: `/api/v1/testRun/getTestRun?id=${executeTestRunId}`,
        headers: { 'Content-Type': 'application/json' },
      });

      if (!response.data || response.data.length === 0) {
        throw new Error('No test run data found for the specified ID.');
      }

      const data = response.data[0];
      setRun(data);

      if (!data.testSuites || data.testSuites.length === 0) {
        setSuites([]);
        setSelectedSuiteId('');
        return;
      }

      const newSuites = data.testSuites.map((ts) => ({
        id: ts.suiteId._id,
        name: ts.suiteId.title,
        total: ts.testCases.length,
        completed: ts.testCases.filter((tc) => tc.status !== 'pending').length,
      }));

      setSuites(newSuites);
      if (newSuites.length > 0) {
        setSelectedSuiteId(newSuites[0].id);
      }
    } catch (e) {
      const errorMessage =
        e instanceof Error ? e.message : 'Failed to load test run.';
      console.error('Error fetching test run:', e);
      setErrorSuites(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoadingSuites(false);
    }
  }, [executeTestRunId]);

  useEffect(() => {
    fetchTestRun();
    fetchTestRunProgress();
  }, [fetchTestRun, fetchTestRunProgress]);

  useEffect(() => {
    setHasRemovePermission(hasTestPlanEditPermission());
  }, []);

  const fetchCasesForSuite = useCallback(
    async (
      suiteId: string,
      searchTerm = '',
      filters?: FilterFormData | null,
      page = 1,
      limit = 10
    ) => {
      setLoadingCases(true);
      setErrorCases(null);
      try {
        // Build query parameters
        const queryParams = new URLSearchParams();

        // Add pagination parameters
        queryParams.append('page', page.toString());
        queryParams.append('limit', limit.toString());

        // Add search term if provided
        if (searchTerm) {
          queryParams.append('search', searchTerm);
          queryParams.append('searchTerm', searchTerm);
        }

        // Add filter parameters if provided
        if (filters) {
          // Add priority filter
          if (filters.priority && filters.priority.length > 0) {
            queryParams.append('priority', filters.priority.join(','));
          }

          // Add typeOfTestCase filter
          if (filters.typeOfTestCase && filters.typeOfTestCase.length > 0) {
            queryParams.append(
              'typeOfTestCase',
              filters.typeOfTestCase.join(',')
            );
          }

          // Add status filter
          if (filters.status && filters.status.length > 0) {
            queryParams.append('status', filters.status.join(','));
          }

          // Add assignedTo filter
          if (filters.assignedToId) {
            queryParams.append('assignedToId', filters.assignedToId);
          }

          // Add createdWithin filter
          if (filters.createdWithin) {
            queryParams.append('createdWithin', filters.createdWithin);
          }
        }

        const queryString = queryParams.toString();
        const url = `/api/v1/testCases/getTestCasesOfTestSuiteInRun/${executeTestRunId}/testSuiteId/${suiteId}?${queryString}`;

        const response = await closeApiRequest<ApiTestCasesResponse>({
          method: 'get',
          url,
          headers: { 'Content-Type': 'application/json' },
        });
        console.log('API Response for filtered test cases:', response);
        console.log('Sample test case structure:', response.testCases[0]);

        const filtered = response.testCases.map((tc) => {
          // Debug logging for each test case
          console.log('Processing test case:', {
            _id: tc._id,
            testCaseId: tc.testCaseId,
            globalTestCaseObjectId: tc.globalTestCaseObjectId,
            title: tc.title,
            hasSteps: !!tc.steps,
            hasExpectedResult: !!tc.expectedResult,
            hasActualResult: !!tc.actualResult,
            hasActualResultSummary: !!tc.actualResultSummary,
          });

          // Check if globalTestCaseObjectId is missing
          if (!tc.globalTestCaseObjectId) {
            console.warn('Missing globalTestCaseObjectId for test case:', tc);
          }

          // Handle steps - could be array or object with steps property
          let steps = tc.steps;
          // Check for alternative structure where steps might be nested in testCaseId
          // Use unknown for safe type checking when API response structure may vary
          if (!steps) {
            const testCaseUnknown = tc as unknown;
            if (
              typeof testCaseUnknown === 'object' &&
              testCaseUnknown !== null &&
              'testCaseId' in testCaseUnknown
            ) {
              const testCaseIdValue = (
                testCaseUnknown as { testCaseId?: unknown }
              ).testCaseId;
              if (
                typeof testCaseIdValue === 'object' &&
                testCaseIdValue !== null &&
                'steps' in testCaseIdValue
              ) {
                const nestedSteps = (
                  testCaseIdValue as {
                    steps?: Array<{
                      stepDescription: string;
                      expectedResult?: string;
                      actualResult?: string;
                    }>;
                  }
                ).steps;
                if (nestedSteps) {
                  steps = nestedSteps;
                }
              }
            }
          }

          // Handle expectedResult - could be string or in steps
          let expectedResult = tc.expectedResult;
          if (!expectedResult && steps && steps.length > 0) {
            // Try to get from first step
            expectedResult = steps[0]?.expectedResult;
          }

          // Handle actualResult - could be string, array, or in steps
          let actualResult = tc.actualResult || tc.actualResultSummary;
          if (!actualResult && steps && steps.length > 0) {
            // Try to get from steps
            const stepResults = steps
              .map((step) => step.actualResult)
              .filter(Boolean) as string[];
            if (stepResults.length > 0) {
              actualResult = stepResults.join('\n');
            }
          }

          return {
            id: tc._id,
            suiteId,
            status: tc.status,
            globalTestCaseObjectId: tc.globalTestCaseObjectId,
            testCaseId: {
              testCaseId:
                typeof tc.testCaseId === 'string'
                  ? tc.testCaseId
                  : String(tc.testCaseId),
              title: tc.title,
              assignedTo: tc.assignedTo,
              typeOfTestCase: tc.typeOfTestCase,
            },
            steps: steps,
            expectedResult: expectedResult,
            actualResult: actualResult,
            actualResultSummary: tc.actualResultSummary,
          };
        });

        // Update the state with the new filtered data
        setCasesBySuite((prev) => {
          const updated = { ...prev, [suiteId]: filtered };
          return updated;
        });

        // Update pagination data
        setApiPagination(response.pagination);
      } catch (e) {
        console.error(e);
        setErrorCases('Failed to load test cases.');
      } finally {
        setLoadingCases(false);
      }
    },
    [executeTestRunId]
  );

  useEffect(() => {
    if (selectedSuiteId && !casesBySuite[selectedSuiteId]) {
      fetchCasesForSuite(
        selectedSuiteId,
        '',
        undefined,
        1,
        pagination.pageSize
      );
    }
  }, [selectedSuiteId, casesBySuite, fetchCasesForSuite, pagination.pageSize]);

  // Monitor changes in casesBySuite to ensure UI updates
  useEffect(() => {
    console.log('casesBySuite updated:', casesBySuite);
    console.log(
      'Current cases for selected suite:',
      casesBySuite[selectedSuiteId] || []
    );
  }, [casesBySuite, selectedSuiteId]);

  const handleSuiteSelect = (suiteId: string) => {
    // Reset filters when selecting a different suite
    setActiveFilters(null);
    setIsFilterActive(false);
    setSearchValue('');
    setSelectedSuiteId(suiteId);

    // Reset pagination
    setPagination({ pageIndex: 0, pageSize: pagination.pageSize });

    // Fetch cases for the new suite
    fetchCasesForSuite(suiteId, '', null, 1, pagination.pageSize);
  };

  const handleApplyFilter = (filters: FilterFormData) => {
    console.log('Applying filters:', filters);
    setActiveFilters(filters);

    const hasActiveFilters = Object.values(filters).some((val) =>
      Array.isArray(val) ? val.length > 0 : Boolean(val)
    );

    setIsFilterActive(hasActiveFilters);

    // Reset to first page when applying filters
    setPagination({ pageIndex: 0, pageSize: pagination.pageSize });

    // Apply filters to the current test suite
    if (selectedSuiteId) {
      fetchCasesForSuite(
        selectedSuiteId,
        searchValue,
        filters,
        1,
        pagination.pageSize
      );
    }
  };

  // Use useMemo to ensure these values are recalculated when dependencies change
  const currentCases = React.useMemo(() => {
    return casesBySuite[selectedSuiteId] || [];
  }, [casesBySuite, selectedSuiteId]);

  const activeSuite = React.useMemo(() => {
    return suites.find((s) => s.id === selectedSuiteId);
  }, [suites, selectedSuiteId]);

  // const getSelectedCountForSuite = (suiteId: string) => {
  //   const suiteCases = casesBySuite[suiteId] || [];
  //   return suiteCases.filter((tc) => selectedCases.has(tc.id)).length;
  // };

  // helpers for tri-state
  const isAllSelectedInSuite = (suiteId: string) => {
    const suiteCases = casesBySuite[suiteId] || [];
    return (
      suiteCases.length > 0 &&
      suiteCases.every((tc) => selectedCases.has(tc.id))
    );
  };
  const isSomeSelectedInSuite = (suiteId: string) => {
    const suiteCases = casesBySuite[suiteId] || [];
    const selCount = suiteCases.filter((tc) => selectedCases.has(tc.id)).length;
    return selCount > 0 && selCount < suiteCases.length;
  };

  const toggleCase = (id: string, checked: boolean) =>
    setSelectedCases((prev) => {
      const nxt = new Set(prev);
      // eslint-disable-next-line @typescript-eslint/no-unused-expressions
      checked ? nxt.add(id) : nxt.delete(id);
      return nxt;
    });

  const toggleAllVisible = (checked: boolean) =>
    currentCases.forEach((tc) => toggleCase(tc.id, checked));

  const handleSuiteToggle = (suiteId: string, checked: boolean) => {
    const ids = casesBySuite[suiteId]?.map((tc) => tc.id) || [];
    setSelectedCases((prev) => {
      const nxt = new Set(prev);
      ids.forEach((id) => (checked ? nxt.add(id) : nxt.delete(id)));
      return nxt;
    });
  };

  const handleRemoveConfirm = (
    suiteId: string,
    testCaseId: string,
    testCaseTitle: string
  ) => {
    setRemoveTestCaseData({ suiteId, testCaseId, testCaseTitle });
    setRemoveConfirmModal(true);
  };

  const handleConfirmedRemove = async () => {
    if (!removeTestCaseData) return;

    const { suiteId, testCaseId } = removeTestCaseData;
    setRemoveConfirmModal(false);
    setRemoveTestCaseData(null);

    await handleRemove(suiteId, testCaseId);
  };

  const handleRemove = async (suiteId: string, testCaseId: string) => {
    // Debug logging
    console.log('handleRemove called with:', { suiteId, testCaseId });

    // Validate testCaseId
    if (!testCaseId) {
      console.error('testCaseId is null or undefined:', testCaseId);
      toast.error('Cannot remove test case: missing test case ID');
      return;
    }

    try {
      const response = await openApiRequest<RemoveTestCasesFromTestRunResponse>(
        {
          method: 'delete',
          url: `/api/v1/testRun/removeTestCasesFromTestRun/${executeTestRunId}`,
          data: {
            suiteId,
            testCaseIds: [testCaseId],
          },
          headers: { 'Content-Type': 'application/json' },
        }
      );

      if (response.data.success && response.data.message) {
        toast.success(response.data.message);
        fetchCasesForSuite(
          selectedSuiteId,
          searchValue,
          activeFilters,
          apiPagination.currentPage,
          pagination.pageSize
        );
        // Refresh test run data (this will update the sidebar suite counts)
        fetchTestRun();
        fetchTestRunProgress(); // Refresh progress after removing test case
      } else {
        toast.error('Something went wrong while removing the test case.');
        console.error('Unexpected response:', response.data);
      }
    } catch (error: unknown) {
      console.error('API call failed:', error);
      const errorMessage =
        (
          error as {
            response?: { data?: { message?: string } };
            message?: string;
          }
        )?.response?.data?.message ||
        (error as Error)?.message ||
        'Failed to remove test case.';
      toast.error(`Error: ${errorMessage}`);
    }
  };

  const handleBulkRemove = async () => {
    // Get selected test cases for the current suite
    const currentSuiteCases = casesBySuite[selectedSuiteId] || [];
    const selectedCasesInCurrentSuite = currentSuiteCases.filter((tc) =>
      selectedCases.has(tc.id)
    );

    if (selectedCasesInCurrentSuite.length === 0) {
      toast.error('Please select test cases to remove');
      return;
    }

    // Collect globalTestCaseObjectId values (with fallback to id)
    const testCaseIds = selectedCasesInCurrentSuite
      .map((tc) => tc.globalTestCaseObjectId || tc.id)
      .filter((id) => id); // Filter out any null/undefined values

    if (testCaseIds.length === 0) {
      toast.error('Cannot remove test cases: missing test case IDs');
      return;
    }

    console.log('handleBulkRemove called with:', {
      suiteId: selectedSuiteId,
      testCaseIds,
      selectedCount: selectedCasesInCurrentSuite.length,
    });

    setBulkRemoveLoading(true);
    try {
      const response = await openApiRequest<RemoveTestCasesFromTestRunResponse>(
        {
          method: 'delete',
          url: `/api/v1/testRun/removeTestCasesFromTestRun/${executeTestRunId}`,
          data: {
            suiteId: selectedSuiteId,
            testCaseIds: testCaseIds,
          },
          headers: { 'Content-Type': 'application/json' },
        }
      );

      if (response.data.success && response.data.message) {
        toast.success(
          `${response.data.message} (${testCaseIds.length} test cases removed)`
        );

        // Clear selections
        setSelectedCases(new Set());

        // Close the confirmation dialog
        setShowBulkRemoveConfirm(false);

        // Refresh the current suite data
        fetchCasesForSuite(
          selectedSuiteId,
          searchValue,
          activeFilters,
          apiPagination.currentPage,
          pagination.pageSize
        );

        // Refresh test run data (this will update the sidebar suite counts)
        fetchTestRun();

        // Refresh progress
        fetchTestRunProgress();
      } else {
        toast.error('Something went wrong while removing the test cases.');
        console.error('Unexpected response:', response.data);
      }
    } catch (error: unknown) {
      console.error('Bulk remove API call failed:', error);
      const errorMessage =
        (
          error as {
            response?: { data?: { message?: string } };
            message?: string;
          }
        )?.response?.data?.message ||
        (error as Error)?.message ||
        'Failed to remove test cases.';
      toast.error(`Error: ${errorMessage}`);
    } finally {
      setBulkRemoveLoading(false);
    }
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const debounce = <T extends (...args: any[]) => any>(
    func: T,
    delay: number
  ) => {
    let timeoutId: NodeJS.Timeout;

    return (...args: Parameters<T>) => {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => {
        func(...args);
      }, delay);
    };
  };

  const debouncedSearch = React.useMemo(() => {
    return debounce((value: string) => {
      if (!value.trim()) {
        fetchCasesForSuite(
          selectedSuiteId,
          '',
          activeFilters,
          1,
          pagination.pageSize
        );
      } else {
        fetchCasesForSuite(
          selectedSuiteId,
          value.trim(),
          activeFilters,
          1, // Reset to first page when searching
          pagination.pageSize
        );
      }
    }, 500);
  }, [selectedSuiteId, activeFilters, fetchCasesForSuite, pagination.pageSize]);

  const handleSearch = (value: string) => {
    console.log('Search value changed:', value);
    setSearchValue(value);
    // Reset to first page when searching
    setPagination({ pageIndex: 0, pageSize: pagination.pageSize });
    debouncedSearch(value);
  };

  const prepareTestRunForEdit = useCallback(() => {
    if (run) {
      // Transform TestSuite[] to RawTestSuite[] format
      const rawTestSuites = (run.testSuites || []).map((suite) => ({
        suiteId: suite.suiteId,
        testCases: (suite.testCases || []).map((testCase) => ({
          // testCaseId can be an object (when populated) or a string/ID
          testCaseId: testCase.testCaseId || testCase._id,
        })),
      }));

      const editTestSuite = formatTestSuitesForEdit(rawTestSuites);
      setEditTestRunData({
        testRunId: run._id,
        title: run.title,
        description: run.description,
        tags: run.tags,
        state: [run.state],
        configurations: run.configurations,
        assignTo: [''],
        bugTrackingTool: [run.bugTrackingTool],
        testSuites: editTestSuite,
        typeOfRun: run.typeOfRun || 'Manual',
        operatingSystem: [],
        browser: [],
      });
    }
  }, [run]);

  const handleEditTestRun = () => {
    prepareTestRunForEdit();
    setOpenEditTestRunModal(true);
  };

  // Refresh entire page data after successful edit
  const handleEditTestRunSuccess = useCallback(async () => {
    try {
      // Close the modal first
      setOpenEditTestRunModal(false);

      // Refresh all data
      await Promise.all([fetchTestRun(), fetchTestRunProgress()]);

      // If a suite is selected, refresh its cases too
      if (selectedSuiteId) {
        await fetchCasesForSuite(
          selectedSuiteId,
          searchValue,
          activeFilters,
          apiPagination.currentPage || 1,
          pagination.pageSize
        );
      }

      toast.success('Test run updated successfully!');
    } catch (error) {
      console.error('Failed to refresh data after edit:', error);
      toast.error(
        'Test run updated but failed to refresh data. Please reload the page.'
      );
    }
  }, [
    fetchTestRun,
    fetchTestRunProgress,
    fetchCasesForSuite,
    selectedSuiteId,
    searchValue,
    activeFilters,
    apiPagination.currentPage,
    pagination.pageSize,
  ]);

  const handleDelete = async () => {
    setDeletLoading(true);
    try {
      const response = await openApiRequest<DeleteTestRunResponse>({
        method: 'delete',
        url: `/api/v1/testRun/deleteTestRun/${executeTestRunId}`,
        headers: { 'Content-Type': 'application/json' },
      });
      if (response?.status === 200 && response.data) {
        toast.success('Test run deleted successfully');
        router.push('/test-run');
        setOpenDeleteModal(false);
      } else {
        toast.error('Failed to delete Test Run');
      }
    } catch (error) {
      console.error(error);
      toast.error('An error occurred while deleting the test run');
    } finally {
      setDeletLoading(false);
    }
  };

  const handleCloseTestRun = async () => {
    // Prevent multiple clicks
    if (isLoadingCloseTestRun) {
      return;
    }

    setisLoadingCloseTestRun(true);
    try {
      const response = await closeApiRequest<{
        success: boolean;
        message: string;
      }>({
        method: 'post',
        url: `/api/v1/testRun/startAndEndTestRun/${executeTestRunId}`,
        data: {
          state: 'closed',
        },
        headers: { 'Content-Type': 'application/json' },
      });

      console.log('Close test run response:', response);

      if (response.success && response.message) {
        toast.success(response.message);
        await fetchTestRun();
        setCloseTestRunModal(false);
        setisLoadingCloseTestRun(false);
      } else {
        toast.error('Failed to close test run. Please try again.');
        console.error('Unexpected response:', response);
        setisLoadingCloseTestRun(false);
      }
    } catch (error: unknown) {
      console.error('API call failed:', error);

      const errorMessage =
        (
          error as {
            response?: { data?: { message?: string } };
            message?: string;
          }
        )?.response?.data?.message ||
        (error as Error)?.message ||
        'An error occurred while closing the test run.';

      toast.error(`Error: ${errorMessage}`);
      setisLoadingCloseTestRun(false);
    }
  };

  const [canEditDelete, setCanEditDelete] = useState(false);

  useEffect(() => {
    const checkAdminPermission = async () => {
      try {
        const isAdmin = await isCurrentUserProjectAdmin();
        setCanEditDelete(isAdmin);
      } catch (error) {
        console.error('Error checking admin permissions:', error);
        setCanEditDelete(false);
      }
    };

    checkAdminPermission();
  }, []);

  if (loadingSuites)
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-3">
          <Loader size="medium" />
        </div>
      </div>
    );
  if (errorSuites)
    return <div className="p-4 text-center text-red-500">{errorSuites}</div>;
  if (!run) return null;

  return (
    <div className="flex h-screen flex-col bg-gray-50">
      {/* Header */}
      <header className="flex items-center border-b bg-white px-4 py-3 sm:px-6">
        <Button onClick={() => router.back()} variant="ghost" size="icon">
          <ArrowLeft className="h-5 w-5 text-gray-600" />
        </Button>
        <h1 className="ml-3 truncate text-lg font-semibold">
          {run.title}– {formatDateToReadable(run.createdAt)}
        </h1>
        <div className="ml-auto flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowShareDialog(true)}
          >
            Share
          </Button>
          {canEditDelete && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setOpenDeleteModal(true)}
              >
                Delete
              </Button>
              <Button variant="secondary" size="sm" onClick={handleEditTestRun}>
                Edit Test Run
              </Button>
            </>
          )}
          <Button
            disabled={run.state === 'completed'}
            onClick={() => setCloseTestRunModal(true)}
            variant="outline"
            size="sm"
            className="text-red-500"
          >
            Close Test Run
          </Button>
        </div>
      </header>

      {/* Metadata */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-3 border-b bg-white px-4 py-4 text-sm sm:px-6">
        <dl className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-1">
          <dt className="font-medium text-gray-600">Status:</dt>
          <dd>
            <Badge
              variant="outline"
              className={`${getStatusStyling(run.status)} capitalize rounded-md px-3 py-1 text-sm font-medium min-w-[80px] text-center justify-center`}
            >
              {run.status === 'in_progress' ? 'In Progress' : run.status}
            </Badge>
          </dd>
          <dt className="font-medium text-gray-600">User:</dt>
          <dd>{run.createdBy.name}</dd>
          <dt className="font-medium text-gray-600">Created:</dt>
          <dd>{formatDateToReadable(run.createdAt)}</dd>
          <dt className="font-medium text-gray-600">Updated:</dt>
          <dd>{formatDateToReadable(run.updatedAt)}</dd>
        </dl>

        <dl className="grid grid-cols-[auto_1fr] gap-x-2 gap-y-1">
          <dt className="font-medium text-gray-600">State:</dt>
          <dd>{run.state}</dd>
          <dt className="font-medium text-gray-600">Tags:</dt>
          <dd className="flex flex-wrap gap-1">
            {run.tags?.slice(0, 2).map((t, i) => {
              const { bg, text } = getTagColor(i);
              return (
                <Badge
                  key={t}
                  className={`${bg} ${text} rounded-md px-2 py-0.5 text-xs font-semibold`}
                >
                  {t}
                </Badge>
              );
            })}
            {run.tags?.length > 2 && (
              <Badge className="bg-purple-100 text-blue-700 rounded-full px-2 py-0.5 text-xs font-semibold">
                +{run.tags.length - 2}
              </Badge>
            )}
          </dd>
          <dt className="font-medium text-gray-600">Configurations:</dt>
          <dd className="flex flex-wrap gap-1">
            {run.configurations?.map((c) => {
              return (
                <Badge
                  key={c}
                  variant="outline"
                  className="bg-blue-50 border-blue-200 text-blue-700 rounded-sm px-1.5 py-0 text-[11px] font-medium"
                >
                  {c}
                </Badge>
              );
            })}
          </dd>
        </dl>
      </section>

      {/* Progress */}
      <div className="flex items-center bg-white px-4 py-2 sm:px-6">
        <Progress
          value={progressData.progress}
          className="mx-2 h-2 flex-1 bg-gray-200 [&>div]:bg-[#7F56D9] transition-all duration-300 ease-in-out"
        />
        <span className="ml-3 text-sm font-medium">
          {loadingProgress ? (
            <div className="flex items-center gap-2">
              <Loader size="small" />
            </div>
          ) : (
            <>
              {progressData.progress}% ({progressData.testedCount}/
              {progressData.totalTestCases})
            </>
          )}
        </span>
      </div>

      <div className="flex flex-1 overflow-hidden border-t bg-white min-h-0">
        {/* Sidebar */}
        <aside
          className="w-64 border-r border-b border-gray-200 bg-white hidden md:flex flex-col shadow-xs"
          style={{ height: 'calc(100vh - 230px)', minHeight: '540px' }}
        >
          <ScrollArea className="flex-1 overflow-x-auto overflow-y-auto">
            <ul className="flex-1 overflow-auto">
              {suites.map((suite) => {
                const all = isAllSelectedInSuite(suite.id);
                const some = isSomeSelectedInSuite(suite.id);
                return (
                  <li
                    key={suite.id}
                    className={`flex items-center justify-between px-4 py-2 cursor-pointer border-b ${
                      suite.id === selectedSuiteId ? 'bg-gray-100' : ''
                    }`}
                    onClick={() => handleSuiteSelect(suite.id)}
                  >
                    <div className="flex items-center space-x-2">
                      <Checkbox
                        checked={all ? true : some ? 'indeterminate' : false}
                        onCheckedChange={(c) =>
                          handleSuiteToggle(suite.id, !!c)
                        }
                        className="
                      data-[state=indeterminate]:bg-purple-300
                      data-[state=indeterminate]:text-primary-foreground
                     "
                      />
                      <span className="px-4 text-sm text-gray-800">
                        {suite.name}
                      </span>
                    </div>
                    <span className="text-gray-500 text-sm">{suite.total}</span>
                  </li>
                );
              })}
            </ul>
          </ScrollArea>
        </aside>

        {/* Main */}
        <main className="flex flex-1 flex-col p-2 md:p-4 min-h-0">
          {activeSuite && (
            <h2 className="mb-3 text-sm font-semibold text-gray-800">
              {activeSuite.name}
            </h2>
          )}

          {/* Controls */}
          <div className="flex justify-between gap-2 mb-4">
            <div className="flex-1 flex gap-2">
              <Input
                placeholder="Search by Title or ID..."
                className="flex-1 bg-white"
                value={searchValue}
                onChange={(e) => handleSearch(e.target.value)}
              />
              <Button
                variant="outline"
                onClick={() => setShowBulkRemoveConfirm(true)}
                disabled={
                  selectedCases.size === 0 ||
                  bulkRemoveLoading ||
                  !hasRemovePermission
                }
                title={
                  !hasRemovePermission
                    ? 'You do not have permission to remove test cases'
                    : ''
                }
              >
                {bulkRemoveLoading
                  ? 'Removing...'
                  : `Remove From Run ${selectedCases.size > 0 ? `(${selectedCases.size})` : ''}`}
              </Button>
            </div>
            <div className="flex gap-2">
              <FilterTestRunTestCases
                trigger={
                  <Button
                    variant="outline"
                    className="flex items-center gap-1 text-sm leading-5 font-semibold"
                  >
                    <Filter className="h-4 w-4" />
                    <span>Filters</span>
                    {isFilterActive && (
                      <Badge className="ml-1 bg-purple-100 text-purple-700">
                        Active
                      </Badge>
                    )}
                  </Button>
                }
                onApplyFilter={handleApplyFilter}
                activeFilters={activeFilters}
              />
            </div>
          </div>

          {/* Cases Table */}
          <div className="flex flex-col flex-1 min-h-0 h-full">
            {loadingCases ? (
              <div className="p-4 text-center flex-1 flex items-center justify-center">
                <div className="flex flex-col items-center gap-3">
                  <Loader size="small" />
                </div>
              </div>
            ) : errorCases ? (
              <div className="p-4 text-center flex-1 flex items-center justify-center text-red-500">
                {errorCases}
              </div>
            ) : (
              <>
                <div
                  className="border rounded-lg bg-white shadow-xs flex flex-col"
                  style={{ height: 'calc(100vh - 240px)', minHeight: '480px' }}
                >
                  <div className="overflow-auto flex-1 min-h-0">
                    <Table className="min-w-full">
                      <TableHeader className="sticky top-0 bg-white z-10">
                        <TableRow>
                          <TableHead>
                            <Checkbox
                              checked={
                                currentCases.length > 0 &&
                                currentCases.every((tc) =>
                                  selectedCases.has(tc.id)
                                )
                                  ? true
                                  : currentCases.some((tc) =>
                                        selectedCases.has(tc.id)
                                      )
                                    ? 'indeterminate'
                                    : false
                              }
                              onCheckedChange={toggleAllVisible}
                              disabled={currentCases.length === 0}
                              className="
                              data-[state=indeterminate]:bg-purple-300
                              data-[state=indeterminate]:text-primary-foreground
                            "
                            />
                          </TableHead>
                          <TableHead>ID</TableHead>
                          <TableHead>Title</TableHead>
                          <TableHead>Type</TableHead>
                          <TableHead>Steps</TableHead>
                          <TableHead>Expected Result</TableHead>
                          <TableHead>Actual Result</TableHead>
                          <TableHead>Assigned To</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead />
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {currentCases.length > 0 ? (
                          currentCases.map((tc) => (
                            <TableRow key={tc.id}>
                              <TableCell>
                                <Checkbox
                                  checked={selectedCases.has(tc.id)}
                                  onCheckedChange={(c) =>
                                    toggleCase(tc.id, !!c)
                                  }
                                />
                              </TableCell>
                              <TableCell
                                className="cursor-pointer font-medium text-gray-900 hover:text-[#5A3EA1] max-w-[200px] truncate text-ellipsis overflow-hidden whitespace-nowrap"
                                onClick={() => {
                                  setOpenViewTestCaseModal(true);
                                  setViewTestCaseData({
                                    testCaseId:
                                      tc.globalTestCaseObjectId || tc.id,
                                    testRunId: executeTestRunId,
                                  });
                                }}
                              >
                                {tc.testCaseId.testCaseId}
                              </TableCell>
                              <TableCell className="max-w-[200px] p-0">
                                <Tooltip>
                                  <TooltipTrigger asChild>
                                    <div
                                      onClick={() => {
                                        setOpenViewTestCaseModal(true);
                                        setViewTestCaseData({
                                          testCaseId:
                                            tc.globalTestCaseObjectId || tc.id,
                                          testRunId: executeTestRunId,
                                        });
                                      }}
                                      className="cursor-pointer font-medium text-gray-900 hover:text-[#5A3EA1] p-4 truncate text-ellipsis overflow-hidden whitespace-nowrap"
                                    >
                                      {tc.testCaseId.title}
                                    </div>
                                  </TooltipTrigger>
                                  <TooltipContent>
                                    <p className="max-w-xs wrap-break-word">
                                      {tc.testCaseId.title}
                                    </p>
                                  </TooltipContent>
                                </Tooltip>
                              </TableCell>
                              <TableCell>
                                {TEST_CASE_TYPES_MAP[
                                  tc.testCaseId.typeOfTestCase
                                ] || '--'}
                              </TableCell>
                              <TableCell className="max-w-[200px]">
                                {tc.steps && tc.steps.length > 0 ? (
                                  <div className="text-xs text-gray-600">
                                    <ol className="list-decimal list-inside space-y-1">
                                      {tc.steps.slice(0, 2).map((step, idx) => (
                                        <li key={idx} className="truncate">
                                          {step.stepDescription ||
                                            `Step ${idx + 1}`}
                                        </li>
                                      ))}
                                      {tc.steps.length > 2 && (
                                        <li className="text-gray-400 italic">
                                          +{tc.steps.length - 2} more
                                        </li>
                                      )}
                                    </ol>
                                  </div>
                                ) : (
                                  <span className="text-xs text-gray-400">
                                    --
                                  </span>
                                )}
                              </TableCell>
                              <TableCell className="max-w-[200px]">
                                {tc.expectedResult ? (
                                  <div
                                    className="text-xs text-gray-600 truncate"
                                    title={tc.expectedResult}
                                  >
                                    {tc.expectedResult}
                                  </div>
                                ) : (
                                  <span className="text-xs text-gray-400">
                                    --
                                  </span>
                                )}
                              </TableCell>
                              <TableCell className="max-w-[200px]">
                                {tc.actualResult || tc.actualResultSummary ? (
                                  <div
                                    className="text-xs text-gray-600 truncate"
                                    title={
                                      Array.isArray(tc.actualResult)
                                        ? tc.actualResult.join(', ')
                                        : tc.actualResult ||
                                          tc.actualResultSummary ||
                                          ''
                                    }
                                  >
                                    {Array.isArray(tc.actualResult)
                                      ? tc.actualResult.join(', ')
                                      : tc.actualResult ||
                                        tc.actualResultSummary ||
                                        '--'}
                                  </div>
                                ) : (
                                  <span className="text-xs text-gray-400 italic">
                                    Not executed yet
                                  </span>
                                )}
                              </TableCell>
                              <TableCell>
                                <UserAssignmentDropdown
                                  testCaseId={tc.id}
                                  currentAssignedUser={tc.testCaseId.assignedTo}
                                  onAssignmentChange={(user) => {
                                    // Update the local state to reflect the change
                                    setCasesBySuite((prev) => ({
                                      ...prev,
                                      [selectedSuiteId]:
                                        prev[selectedSuiteId]?.map(
                                          (testCase) =>
                                            testCase.id === tc.id
                                              ? {
                                                  ...testCase,
                                                  testCaseId: {
                                                    ...testCase.testCaseId,
                                                    assignedTo:
                                                      user?.name || '',
                                                  },
                                                }
                                              : testCase
                                        ) || [],
                                    }));
                                  }}
                                />
                              </TableCell>
                              <TableCell>
                                <Badge
                                  variant="outline"
                                  className={`${getStatusStyling(tc.status)} capitalize rounded-md px-3 py-1 text-xs font-medium min-w-[80px] text-center justify-center shadow-xs`}
                                >
                                  {tc.status === 'in_progress'
                                    ? 'In Progress'
                                    : tc.status}
                                </Badge>
                              </TableCell>
                              <TableCell>
                                <Button variant="ghost" size="icon">
                                  <ActionDropdown
                                    items={[
                                      {
                                        label: 'View Test Case',
                                        icon: (
                                          <Eye className="text-muted-foreground" />
                                        ),
                                        onClick: () => {
                                          setViewTestCaseData({
                                            testCaseId:
                                              tc.globalTestCaseObjectId ||
                                              tc.id,
                                            testRunId: executeTestRunId,
                                          });
                                          setOpenViewTestCaseModal(true);
                                        },
                                      },
                                      ...(hasRemovePermission
                                        ? [
                                            {
                                              label: 'Remove From Run',
                                              icon: (
                                                <Trash2 className="text-muted-foreground" />
                                              ),
                                              onClick: () =>
                                                handleRemoveConfirm(
                                                  tc.suiteId,
                                                  tc.globalTestCaseObjectId ||
                                                    tc.id,
                                                  tc.testCaseId.title
                                                ),
                                            },
                                          ]
                                        : []),
                                    ]}
                                    triggerIcon={<MoreHorizontalIcon />}
                                  />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))
                        ) : (
                          <TableRow>
                            <TableCell
                              colSpan={10}
                              className="h-32 text-center"
                            >
                              <div className="flex flex-col items-center justify-center text-gray-500">
                                <div className="text-lg font-medium mb-2">
                                  No Test Cases Found
                                </div>
                                <div className="text-sm">
                                  {apiPagination.totalItems > 0
                                    ? 'Try adjusting your search or filters, or navigate to a different page.'
                                    : "This test suite doesn't have any test cases yet."}
                                </div>
                              </div>
                            </TableCell>
                          </TableRow>
                        )}
                      </TableBody>
                    </Table>
                  </div>

                  {/* Integrated Pagination Footer - Always Visible */}
                  <div className="flex flex-col gap-2 sm:gap-3 border-t bg-gray-50/50 px-2 sm:px-4 md:px-6 py-2 sm:py-3">
                    {/* Top row: Items count and Rows per page - Always visible, responsive layout */}
                    <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4 w-full min-w-0">
                      <div className="flex items-center text-xs sm:text-sm text-gray-700 whitespace-nowrap flex-shrink-0">
                        <span className="font-medium">
                          {selectedCases.size}
                        </span>
                        <span className="mx-1">of</span>
                        <span className="font-medium">
                          {apiPagination.totalItems}
                        </span>
                        <span className="ml-1">items selected</span>
                      </div>

                      {/* Rows per page - Always visible, wraps on very small screens */}
                      <div className="flex items-center gap-1.5 sm:gap-2 flex-shrink-0 min-w-0">
                        <Label className="text-xs sm:text-sm font-medium text-gray-700 whitespace-nowrap">
                          Rows per page
                        </Label>
                        <Select
                          value={`${pagination.pageSize}`}
                          onValueChange={(value) => {
                            const newPageSize = Number(value);
                            // First update the pagination state
                            setPagination({
                              pageIndex: 0, // Reset to first page when changing page size
                              pageSize: newPageSize,
                            });

                            console.log(
                              `Changing rows per page to ${newPageSize}`
                            );

                            // Then fetch data with the new page size
                            setTimeout(() => {
                              fetchCasesForSuite(
                                selectedSuiteId,
                                searchValue,
                                activeFilters,
                                1, // Reset to first page
                                newPageSize
                              );
                            }, 0);
                          }}
                        >
                          <SelectTrigger className="w-14 sm:w-16 h-7 sm:h-8 text-xs sm:text-sm border-gray-300 focus:border-purple-500 focus:ring-purple-500 flex-shrink-0">
                            <SelectValue />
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
                    </div>

                    {/* Bottom row: Page navigation - Always visible, centered on small screens */}
                    <div className="flex items-center justify-center sm:justify-end gap-1 sm:gap-2 w-full flex-wrap">
                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 w-8 p-0 border-gray-300 hover:bg-gray-100 disabled:opacity-50"
                        onClick={() => {
                          // Calculate the new page index
                          const newPage = Math.max(
                            1,
                            apiPagination.currentPage - 1
                          );

                          // Update pagination state first
                          setPagination({
                            ...pagination,
                            pageIndex: newPage - 1,
                          });

                          // Then fetch data with the new page
                          setTimeout(() => {
                            fetchCasesForSuite(
                              selectedSuiteId,
                              searchValue,
                              activeFilters,
                              newPage,
                              pagination.pageSize
                            );
                          }, 0);
                        }}
                        disabled={apiPagination.currentPage <= 1}
                      >
                        <ChevronLeftIcon className="h-4 w-4" />
                      </Button>

                      <div className="flex items-center px-2 sm:px-3">
                        <span className="text-xs sm:text-sm font-medium text-gray-700 whitespace-nowrap">
                          Page {apiPagination.currentPage} of{' '}
                          {apiPagination.totalPages || 1}
                        </span>
                      </div>

                      <Button
                        variant="outline"
                        size="sm"
                        className="h-8 w-8 p-0 border-gray-300 hover:bg-gray-100 disabled:opacity-50"
                        onClick={() => {
                          // Calculate the new page index
                          const newPage = apiPagination.currentPage + 1;

                          // Only proceed if we're not already at the last page
                          if (
                            apiPagination.currentPage < apiPagination.totalPages
                          ) {
                            // Update pagination state first
                            setPagination({
                              ...pagination,
                              pageIndex: newPage - 1,
                            });

                            // Then fetch data with the new page
                            setTimeout(() => {
                              fetchCasesForSuite(
                                selectedSuiteId,
                                searchValue,
                                activeFilters,
                                newPage,
                                pagination.pageSize
                              );
                            }, 0);
                          }
                        }}
                        disabled={
                          apiPagination.currentPage >= apiPagination.totalPages
                        }
                      >
                        <ChevronRightIcon className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </>
            )}
          </div>
        </main>
      </div>

      <ShareTestRunDialog
        open={showShareDialog}
        onOpenChange={setShowShareDialog}
        shareLink={shareLink}
      />
      <DeleteDialog
        openDeleteModal={openDeleteModal}
        onOpenChange={setOpenDeleteModal}
        onDelete={handleDelete}
        title="Delete Test Run"
        description="Are you sure you want to delete this Test Run? This action cannot be undone."
        isLoading={deletLoading}
      />
      {viewTestCaseData &&
        Object.values(viewTestCaseData).length > 0 &&
        openViewTestCaseModal && (
          <Dialog
            open={openViewTestCaseModal}
            onOpenChange={(open) => {
              setOpenViewTestCaseModal(open);
              // Clear viewTestCaseData when modal is closed to ensure fresh data on reopen
              if (!open) {
                setViewTestCaseData(undefined);
              }
            }}
          >
            <DialogContent className="h-[90vh] w-[70vw] max-w-[1800px] p-0 overflow-hidden">
              <DialogHeader className="px-4 sm:px-6 pt-4 sm:pt-6 pb-3 sm:pb-4 border-b sticky top-0 bg-background z-10">
                <div className="flex items-center justify-between">
                  <div>
                    <DialogTitle className="text-lg sm:text-xl font-semibold">
                      Test Case Details
                    </DialogTitle>
                    <DialogDescription className="text-sm sm:text-base">
                      {viewTestCaseData?.testCaseId
                        ? `ID: ${viewTestCaseData.testCaseId}`
                        : 'Viewing test case details'}
                    </DialogDescription>
                  </div>
                </div>
              </DialogHeader>
              <div className="h-[calc(90vh-80px)] flex flex-col overflow-hidden">
                <div className="flex-1 overflow-auto">
                  <TestCaseDetails
                    key={`${viewTestCaseData.testCaseId}-${viewTestCaseData.testRunId}`}
                    viewTestCaseData={viewTestCaseData}
                    onStatusUpdated={(
                      testCaseId: string,
                      newStatus: string
                    ) => {
                      fetchTestRunProgress();
                      setCasesBySuite((prevCases) => {
                        const updatedCases = { ...prevCases };
                        if (updatedCases[selectedSuiteId]) {
                          updatedCases[selectedSuiteId] = updatedCases[
                            selectedSuiteId
                          ].map((testCase) => {
                            if (testCase.id === testCaseId) {
                              return {
                                ...testCase,
                                status: newStatus,
                              };
                            }
                            return testCase;
                          });
                        }
                        return updatedCases;
                      });
                    }}
                  />
                </div>
              </div>
            </DialogContent>
          </Dialog>
        )}
      {openEditTestRunModal && editTestRunData && (
        <CreateTestRunForm
          isOpen={openEditTestRunModal}
          closeModal={(open) => setOpenEditTestRunModal(open)}
          initialData={editTestRunData}
          isEdit={true}
          onSuccess={handleEditTestRunSuccess}
        />
      )}
      {closeTestRunModal && (
        <DeleteDialog
          openDeleteModal={closeTestRunModal}
          onOpenChange={(open) => {
            // Prevent closing the modal while loading
            if (!isLoadingCloseTestRun) {
              setCloseTestRunModal(open);
            }
          }}
          onDelete={handleCloseTestRun}
          isIconVisible={false}
          title="Close Test Run"
          confirmButtonText="Confirm"
          description={`Are you sure you want to Close this Test Run? This action cannot be undone.`}
          isLoading={isLoadingCloseTestRun}
        />
      )}

      {/* Bulk Remove Confirmation Dialog */}
      {showBulkRemoveConfirm && (
        <DeleteDialog
          openDeleteModal={showBulkRemoveConfirm}
          onOpenChange={setShowBulkRemoveConfirm}
          onDelete={handleBulkRemove}
          isIconVisible={false}
          title="Remove Test Cases"
          description={`Are you sure you want to remove ${selectedCases.size} test case${selectedCases.size > 1 ? 's' : ''} from this test run? This action cannot be undone.`}
          isLoading={bulkRemoveLoading}
        />
      )}

      {/* Single Test Case Remove Confirmation Dialog */}
      {removeConfirmModal && removeTestCaseData && (
        <DeleteDialog
          openDeleteModal={removeConfirmModal}
          onOpenChange={setRemoveConfirmModal}
          onDelete={handleConfirmedRemove}
          isIconVisible={false}
          title="Remove Test Case"
          description={`Are you sure you want to remove "${removeTestCaseData.testCaseTitle}" from this test run? This action cannot be undone.`}
          isLoading={false}
        />
      )}
    </div>
  );
}
