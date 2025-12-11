'use client';

import Loader from '@/components/custom/loder';
import { Button } from '@/components/ui/button';
import { CardContent } from '@/components/ui/card';
import { getCurrentProjectId } from '@/utils/userUtils';
import { Checkbox } from '@/components/ui/checkbox';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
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
import { TEST_CASE_TYPES_MAP } from '@/constant/commonConstent';
import { closeApiRequest } from '@/utils/api-resolver/api';

// type TestCaseStatus = 'Passed' | 'Failed' | 'Blocked' | 'Skipped' | 'Not Run' | 'In Progress';

// Status badge styling for each status type
const statusBadgeStyles: Record<
  string,
  { bg: string; text: string; border: string }
> = {
  Passed: {
    bg: 'bg-green-50',
    text: 'text-green-600',
    border: 'border-green-200',
  },
  Failed: { bg: 'bg-red-50', text: 'text-red-600', border: 'border-red-200' },
  Blocked: {
    bg: 'bg-purple-50',
    text: 'text-purple-600',
    border: 'border-purple-200',
  },
  Skipped: {
    bg: 'bg-gray-50',
    text: 'text-gray-600',
    border: 'border-gray-200',
  },
  'Not Run': {
    bg: 'bg-gray-100',
    text: 'text-gray-600',
    border: 'border-gray-300',
  },
  'In Progress': {
    bg: 'bg-blue-50',
    text: 'text-blue-600',
    border: 'border-blue-200',
  },
  default: {
    bg: 'bg-gray-50',
    text: 'text-gray-600',
    border: 'border-gray-200',
  },
};
import {
  ChevronLeftIcon,
  ChevronRightIcon,
  HelpCircle,
  MoreHorizontalIcon,
  Plus,
} from 'lucide-react';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { useRouter } from 'next/navigation';
import React, { useEffect, useState } from 'react';
import ViewTestCaseDetails from '@/app/(private)/all-test-cases/home/ViewTestCaseDetails';

// --- Types --- //
interface BackendTestCase {
  _id: string;
  title: string;
  priority: string;
  assignedTo: string | { _id: string; name: string; email: string } | null;
  typeOfTestCase: string;
  status: string;
  testCaseId: string;
  createdAt?: string;
  id?: string;
}

interface BackendTestSuite {
  _id: string;
  title: string;
  totalCases: number;
  executedCases: number;
  testCases: BackendTestCase[];
}

interface TestSuitesResponse {
  success: boolean;
  data: BackendTestSuite[];
}

interface TestSuiteWithCasesResponse {
  success: boolean;
  data: {
    testSuiteId: string;
    title: string;
    totalCases: number;
    executedCases: number;
    testCases: BackendTestCase[];
    pagination: {
      totalCount: number;
      totalPages: number;
      currentPage: number;
      pageSize: number;
    };
  };
}

interface TestSuiteSelection {
  testSuiteId: string;
  selectedTestCaseIds: string[];
}

type SelectTestCasesProps = {
  assignToRun: (selections: TestSuiteSelection[]) => void;
  initialSelections?: TestSuiteSelection[];
};

type TestSuite = { id: string; name: string; total: number };
type TestCase = {
  testCaseId: string;
  id: string;
  title: string;
  priority: string;
  assignedTo: string;
  type: string;
  status: string;
};

type TestCasesBySuite = Record<string, TestCase[]>;
type SelectedCasesBySuite = Record<string, Set<string>>;

const SelectTestCases: React.FC<SelectTestCasesProps> = ({
  assignToRun,
  initialSelections = [],
}) => {
  const router = useRouter();
  const [suites, setSuites] = useState<TestSuite[]>([]);
  const [testCases, setTestCases] = useState<TestCasesBySuite>({});
  const [loading, setLoading] = useState(true);
  const [loadingCases, setLoadingCases] = useState(false);
  const [initialLoad, setInitialLoad] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedSuiteId, setSelectedSuiteId] = useState<string>('');
  const [isEditMode] = useState(initialSelections.length > 0);
  const [selectedCasesBySuite, setSelectedCasesBySuite] =
    useState<SelectedCasesBySuite>({});

  // API Pagination state
  const [apiPagination, setApiPagination] = useState({
    totalCount: 0,
    totalPages: 1,
    currentPage: 1,
    pageSize: 10,
  });

  // Search and filter states
  const [searchValue, setSearchValue] = useState('');
  const [activeFilters, setActiveFilters] = useState<string[]>([]);
  const [searchDebounceTimer, setSearchDebounceTimer] =
    useState<NodeJS.Timeout | null>(null);

  // View details modal state
  const [openViewTestCaseModal, setOpenViewTestCaseModal] = useState(false);
  const [selectedTestCaseForView, setSelectedTestCaseForView] = useState<
    string | null
  >(null);

  const selectedSuites = React.useMemo(
    () =>
      new Set(
        Object.entries(selectedCasesBySuite)
          .filter(([, set]) => set.size > 0)
          .map(([suiteId]) => suiteId)
      ),
    [selectedCasesBySuite]
  );

  // Fetch only test suites list
  const loadSuites = async () => {
    setLoading(true);
    setError(null);
    try {
      const currentProjectId = getCurrentProjectId();
      if (!currentProjectId) {
        throw new Error('No project ID found');
      }

      const res = await closeApiRequest<TestSuitesResponse>({
        method: 'get',
        url: `/api/v1/testSuits/getTestSuitewithtestcases?projectId=${currentProjectId}`,
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res?.success) throw new Error('Invalid response');

      // build suites list
      const suitesData: TestSuite[] = res.data.map((s) => ({
        id: s._id,
        name: s.title,
        total: s.totalCases || 0,
      }));

      // Initialize selectedCasesBySuite with all suites and their test cases
      const initialSel: SelectedCasesBySuite = {};

      // First, process initialSelections to ensure we have all selected test cases
      const selectionsMap = new Map<string, Set<string>>();
      initialSelections.forEach(({ testSuiteId, selectedTestCaseIds }) => {
        if (!selectionsMap.has(testSuiteId)) {
          selectionsMap.set(testSuiteId, new Set(selectedTestCaseIds));
        } else {
          // Merge test cases if the same suite appears multiple times
          selectedTestCaseIds.forEach((id) =>
            selectionsMap.get(testSuiteId)!.add(id)
          );
        }
      });

      // Initialize all suites with their respective test cases
      res.data.forEach((suite) => {
        // If we have initial selections for this suite, use them, otherwise use empty set
        initialSel[suite._id] = selectionsMap.get(suite._id) || new Set();
      });

      setSuites(suitesData);
      setSelectedCasesBySuite(initialSel);

      // Default select first suite or from initialSelections
      const firstSuiteId = initialSelections.length
        ? initialSelections[0].testSuiteId
        : suitesData.length
          ? suitesData[0].id
          : '';

      if (firstSuiteId) {
        setSelectedSuiteId(firstSuiteId);
        // Load test cases for the first suite with default pagination
        loadTestCasesForSuite(firstSuiteId, 1, 10, '', []);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to load test suites. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Fetch all test case IDs for a suite (for selection purposes)
  const fetchAllTestCaseIdsForSuite = async (
    suiteId: string,
    search: string = '',
    filters: string[] = []
  ): Promise<string[]> => {
    if (!suiteId) return [];

    try {
      // First, get the total count by fetching page 1
      const params = new URLSearchParams({
        page: '1',
        limit: '1', // Just to get pagination info
      });

      if (search) params.append('search', search);
      if (filters.length > 0) params.append('filters', filters.join(','));

      const firstRes = await closeApiRequest<TestSuiteWithCasesResponse>({
        method: 'get',
        url: `/api/v1/testSuits/getTestSuiteWithCaseSummaries/${suiteId}?${params.toString()}`,
        headers: { 'Content-Type': 'application/json' },
      });

      if (!firstRes?.success || !firstRes.data.pagination) {
        return [];
      }

      const totalCount = firstRes.data.pagination.totalCount;
      if (totalCount === 0) return [];

      // If no search or filters, fetch all IDs with a large limit
      // Otherwise, we need to fetch all pages
      if (!search && filters.length === 0) {
        // Fetch all at once with a large limit
        const allParams = new URLSearchParams({
          page: '1',
          limit: totalCount.toString(),
        });

        const allRes = await closeApiRequest<TestSuiteWithCasesResponse>({
          method: 'get',
          url: `/api/v1/testSuits/getTestSuiteWithCaseSummaries/${suiteId}?${allParams.toString()}`,
          headers: { 'Content-Type': 'application/json' },
        });

        if (!allRes?.success) return [];

        return allRes.data.testCases
          .map((tc) => tc._id || tc.id || '')
          .filter(Boolean);
      } else {
        // With search/filters, fetch all pages
        const allIds: string[] = [];
        const totalPages = firstRes.data.pagination.totalPages;
        const pageSize = 100; // Use a reasonable page size

        for (let page = 1; page <= totalPages; page++) {
          const pageParams = new URLSearchParams({
            page: page.toString(),
            limit: pageSize.toString(),
          });

          if (search) pageParams.append('search', search);
          if (filters.length > 0)
            pageParams.append('filters', filters.join(','));

          const pageRes = await closeApiRequest<TestSuiteWithCasesResponse>({
            method: 'get',
            url: `/api/v1/testSuits/getTestSuiteWithCaseSummaries/${suiteId}?${pageParams.toString()}`,
            headers: { 'Content-Type': 'application/json' },
          });

          if (pageRes?.success) {
            const pageIds = pageRes.data.testCases
              .map((tc) => tc._id || tc.id || '')
              .filter(Boolean);
            allIds.push(...pageIds);
          }
        }

        return allIds;
      }
    } catch (err) {
      console.error('Error fetching all test case IDs:', err);
      return [];
    }
  };

  // Fetch test cases for a specific test suite with pagination
  const loadTestCasesForSuite = async (
    suiteId: string,
    page: number = 1,
    limit: number = 10,
    search: string = '',
    filters: string[] = []
  ) => {
    if (!suiteId) return;

    setLoadingCases(true);
    setError(null);
    setInitialLoad(false);
    try {
      // Build query parameters
      const params = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
      });

      if (search) params.append('search', search);
      if (filters.length > 0) params.append('filters', filters.join(','));

      const res = await closeApiRequest<TestSuiteWithCasesResponse>({
        method: 'get',
        url: `/api/v1/testSuits/getTestSuiteWithCaseSummaries/${suiteId}?${params.toString()}`,
        headers: { 'Content-Type': 'application/json' },
      });
      if (!res?.success) throw new Error('Invalid response');

      // Update API pagination state
      if (res.data.pagination) {
        setApiPagination({
          totalCount: res.data.pagination.totalCount,
          totalPages: res.data.pagination.totalPages,
          currentPage: res.data.pagination.currentPage,
          pageSize: res.data.pagination.pageSize,
        });
      }

      // Map test cases to our format
      const casesData = res.data.testCases.map((tc) => {
        // Handle assignedTo - it might be a string (ID), object (populated user), or null/undefined
        let assignedToName = '';
        if (tc.assignedTo) {
          if (typeof tc.assignedTo === 'object' && tc.assignedTo !== null) {
            // Populated user object
            const userObj = tc.assignedTo as {
              _id: string;
              name?: string;
              email?: string;
            };
            assignedToName = userObj.name || userObj.email || '';
          } else if (typeof tc.assignedTo === 'string') {
            // Just an ID string - we'll show a placeholder or fetch the name
            assignedToName = '';
          }
        }

        return {
          testCaseId: tc.testCaseId,
          id: tc._id || tc.id || '',
          title: tc.title,
          priority: tc.priority,
          assignedTo: assignedToName,
          type: tc.typeOfTestCase || '',
          status: tc.status,
        };
      });

      // Update test cases for this suite only
      setTestCases((prev) => ({
        ...prev,
        [suiteId]: casesData,
      }));
    } catch (err) {
      console.error(err);
      setError('Failed to load test cases. Please try again.');
    } finally {
      setLoadingCases(false);
    }
  };

  // Handle suite selection
  const handleSuiteSelect = (suiteId: string) => {
    setSelectedSuiteId(suiteId);

    // Reset pagination when switching suites
    setApiPagination({
      totalCount: 0,
      totalPages: 1,
      currentPage: 1,
      pageSize: 10,
    });

    // Always load test cases with default pagination
    loadTestCasesForSuite(suiteId, 1, 10, searchValue, activeFilters);
  };

  useEffect(() => {
    loadSuites();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Debounced search effect
  useEffect(() => {
    if (searchDebounceTimer) {
      clearTimeout(searchDebounceTimer);
    }

    const timer = setTimeout(() => {
      if (selectedSuiteId) {
        // Reset to first page when searching
        setApiPagination((prev) => ({ ...prev, currentPage: 1 }));
        loadTestCasesForSuite(
          selectedSuiteId,
          1,
          apiPagination.pageSize,
          searchValue,
          activeFilters
        );
      }
    }, 500); // 500ms debounce

    setSearchDebounceTimer(timer);

    return () => {
      if (timer) clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchValue, activeFilters, selectedSuiteId]);

  // Cleanup debounce timer on unmount
  useEffect(() => {
    return () => {
      if (searchDebounceTimer) {
        clearTimeout(searchDebounceTimer);
      }
    };
  }, [searchDebounceTimer]);

  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (!target.closest('.dropdown-menu-trigger')) {
        setOpenDropdownId(null);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const toggleDropdown = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setOpenDropdownId(openDropdownId === id ? null : id);
  };

  // Handle search input change
  const handleSearchChange = (value: string) => {
    setSearchValue(value);
  };

  // Handle filter toggle
  const toggleFilter = (filter: string) => {
    setActiveFilters((prev) =>
      prev.includes(filter)
        ? prev.filter((f) => f !== filter)
        : [...prev, filter]
    );
  };

  const clearFilters = () => {
    setActiveFilters([]);
  };

  // Current page cases from API (no client-side pagination needed)
  const currentPageCases = testCases[selectedSuiteId] || [];

  // Priority badge styling
  const priorityBadgeStyles: Record<
    string,
    { bg: string; text: string; border: string }
  > = {
    high: { bg: 'bg-red-50', text: 'text-red-500', border: 'border-red-200' },
    medium: {
      bg: 'bg-orange-50',
      text: 'text-orange-500',
      border: 'border-orange-200',
    },
    low: {
      bg: 'bg-green-50',
      text: 'text-green-500',
      border: 'border-green-200',
    },
    default: {
      bg: 'bg-gray-50',
      text: 'text-gray-500',
      border: 'border-gray-200',
    },
  };

  // Helper function to get selected cases count
  const getSelectedCasesCount = () => {
    return selectedCasesBySuite[selectedSuiteId]?.size || 0;
  };

  // Helpers
  // const getPriorityBadge = (priority: string) => {
  //   const style = priorityBadgeStyles[priority] || priorityBadgeStyles.default;
  //   return (
  //     <span
  //       className={`inline-block px-2 py-1 text-xs font-semibold rounded-full ${style.bg} ${style.text} ${style.border}`}
  //     >
  //       {priority.toUpperCase()}
  //     </span>
  //   );
  // };

  const isCaseSelected = (suite: string, caseId: string) =>
    selectedCasesBySuite[suite]?.has(caseId);
  const isAllSelected = (suite: string) => {
    // Use the total count from the suite data, not just loaded test cases
    const suiteData = suites.find((s) => s.id === suite);
    const total = suiteData?.total || 0;
    const sel = selectedCasesBySuite[suite]?.size || 0;
    return sel === total && total > 0;
  };
  const isSomeSelected = (suite: string) => {
    // Use the total count from the suite data, not just loaded test cases
    const suiteData = suites.find((s) => s.id === suite);
    const total = suiteData?.total || 0;
    const sel = selectedCasesBySuite[suite]?.size || 0;
    return sel > 0 && sel < total;
  };

  const toggleCase = (suite: string, caseId: string, on: boolean) => {
    setSelectedCasesBySuite((prev) => {
      const next = { ...prev, [suite]: new Set(prev[suite] || []) };
      // eslint-disable-next-line @typescript-eslint/no-unused-expressions
      on ? next[suite].add(caseId) : next[suite].delete(caseId);
      return next;
    });
  };
  const toggleSuite = async (suite: string, on: boolean) => {
    try {
      if (on) {
        // Fetch ALL test case IDs for this suite (ignore search/filters when selecting all)
        const allIds = await fetchAllTestCaseIdsForSuite(suite, '', []);
        setSelectedCasesBySuite((prev) => ({
          ...prev,
          [suite]: new Set(allIds),
        }));
      } else {
        // Deselect all
        setSelectedCasesBySuite((prev) => ({
          ...prev,
          [suite]: new Set(),
        }));
      }
    } catch (err) {
      console.error('Error toggling suite selection:', err);
      setError('Failed to select all test cases. Please try again.');
    }
  };

  // Handler for View Details
  const handleViewDetails = (testCaseId: string) => {
    setSelectedTestCaseForView(testCaseId);
    setOpenViewTestCaseModal(true);
  };

  // Handler for Open in New Tab
  const handleOpenInNewTab = (testCaseId: string) => {
    const url = `/all-test-cases?testCaseId=${testCaseId}`;
    window.open(url, '_blank');
  };

  const getRunPayload = () => ({
    testSuites: Array.from(selectedSuites).map((id) => ({
      testSuiteId: id,
      selectedTestCaseIds: Array.from(selectedCasesBySuite[id]),
    })),
  });
  const removeFromRun = () => {
    if (!selectedSuiteId) return;
    setSelectedCasesBySuite((prev) => ({
      ...prev,
      [selectedSuiteId]: new Set(),
    }));
  };
  const assignToRunTest = () => assignToRun(getRunPayload().testSuites);

  return (
    <div className="h-[80vh] flex flex-col">
      <header className="px-4 py-1 bg-white border-b flex-shrink-0">
        <h2 className="text-sm font-semibold">
          {isEditMode
            ? 'Edit Test Cases in Test Run'
            : 'Add Test Cases to Test Run'}
        </h2>
      </header>

      <div className="flex bg-gray-50 flex-1 min-h-0">
        {/* Sidebar */}
        <aside className="w-64 bg-white border-r overflow-auto">
          {loading ? (
            <div className="p-4 text-center">
              <Loader size="small" />
            </div>
          ) : error ? (
            <div className="p-4 text-center text-red-500">
              {error}
              <Button variant="outline" size="sm" onClick={loadSuites}>
                Retry
              </Button>
            </div>
          ) : (
            <ul>
              {suites.map((s) => {
                const all = isAllSelected(s.id);
                const some = isSomeSelected(s.id);
                return (
                  <li
                    key={s.id}
                    className={`${
                      s.id === selectedSuiteId ? 'bg-gray-100' : ''
                    } flex items-center justify-between p-2 hover:bg-gray-50 cursor-pointer`}
                    onClick={() => handleSuiteSelect(s.id)}
                  >
                    <div className="flex items-center space-x-2">
                      <div onClick={(e) => e.stopPropagation()}>
                        <Checkbox
                          // tri-state: false | 'indeterminate' | true
                          checked={all ? true : some ? 'indeterminate' : false}
                          onCheckedChange={(c) =>
                            toggleSuite(s.id, c as boolean)
                          }
                          className="
                          data-[state=indeterminate]:bg-purple-300
                          data-[state=indeterminate]:text-primary-foreground
                         "
                        />
                      </div>
                      <span className="text-sm">{s.name}</span>
                    </div>
                    <span className="text-sm">
                      {selectedCasesBySuite[s.id].size}/{s.total}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        {/* Main */}
        <main className="flex-1 flex flex-col">
          <div className="flex items-center justify-between p-4 border-b">
            <div className="flex items-center gap-2">
              <h3 className="text-lg font-semibold">
                {suites.find((s) => s.id === selectedSuiteId)?.name}
              </h3>
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <HelpCircle className="text-gray-400 cursor-help" />
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>
                      Test suite containing related test cases for your test run
                    </p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
              <Input
                placeholder="Search by title/ID"
                className="w-60"
                value={searchValue}
                onChange={(e) => handleSearchChange(e.target.value)}
              />
              <Select value="" onValueChange={toggleFilter}>
                <SelectTrigger className="w-24">
                  <SelectValue placeholder="Filter" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="high">High Priority</SelectItem>
                  <SelectItem value="medium">Medium Priority</SelectItem>
                  <SelectItem value="low">Low Priority</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="inactive">Inactive</SelectItem>
                </SelectContent>
              </Select>
              {activeFilters.length > 0 && (
                <Button variant="outline" size="sm" onClick={clearFilters}>
                  Clear ({activeFilters.length})
                </Button>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                variant="outline"
                disabled={!selectedCasesBySuite[selectedSuiteId]?.size}
                onClick={removeFromRun}
              >
                Remove from Run
              </Button>
              <Button
                variant="secondary"
                disabled={selectedSuites.size === 0}
                onClick={assignToRunTest}
              >
                {isEditMode ? 'Update Test Run' : 'Assign to Run'}
              </Button>
            </div>
          </div>

          <div className="flex-1 flex flex-col overflow-hidden relative">
            <div className="p-2"></div>

            {/* Loading Overlay */}
            {(loadingCases || initialLoad) && (
              <div className="absolute inset-0 bg-white/80 backdrop-blur-sm flex items-center justify-center z-10 transition-opacity duration-300">
                <div className="flex flex-col items-center justify-center space-y-4 p-6 bg-white rounded-lg shadow-lg border border-gray-200">
                  <div className="animate-pulse">
                    <Loader size="large" />
                  </div>
                  <p className="text-sm font-medium text-gray-700">
                    Loading test cases...
                  </p>
                </div>
              </div>
            )}

            {/* Main Content */}
            {!loadingCases && !initialLoad && (
              <div>
                {currentPageCases.length > 0 ? (
                  <>
                    <div className="overflow-auto border rounded-t-lg border-gray-300 flex-1">
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>
                              <Checkbox
                                checked={
                                  currentPageCases.every((tc) =>
                                    isCaseSelected(selectedSuiteId, tc.id)
                                  )
                                    ? true
                                    : currentPageCases.some((tc) =>
                                          isCaseSelected(selectedSuiteId, tc.id)
                                        )
                                      ? 'indeterminate'
                                      : false
                                }
                                onCheckedChange={(c) =>
                                  currentPageCases.forEach((tc) =>
                                    toggleCase(
                                      selectedSuiteId,
                                      tc.id,
                                      c as boolean
                                    )
                                  )
                                }
                                className="
                          data-[state=indeterminate]:bg-purple-300
                          data-[state=indeterminate]:text-primary-foreground
                         "
                              />
                            </TableHead>
                            <TableHead>ID</TableHead>
                            <TableHead>Title</TableHead>
                            <TableHead>Priority</TableHead>
                            <TableHead>Assigned To</TableHead>
                            <TableHead>Type</TableHead>
                            <TableHead>Status</TableHead>
                            <TableHead />
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {currentPageCases.map((tc) => (
                            <TableRow key={tc.id}>
                              <TableCell>
                                <Checkbox
                                  checked={isCaseSelected(
                                    selectedSuiteId,
                                    tc.id
                                  )}
                                  onCheckedChange={(c) =>
                                    toggleCase(
                                      selectedSuiteId,
                                      tc.id,
                                      c as boolean
                                    )
                                  }
                                />
                              </TableCell>
                              <TableCell>{tc.testCaseId}</TableCell>
                              <TableCell>
                                <span
                                  onClick={() => handleViewDetails(tc.id)}
                                  className="text-primary hover:underline cursor-pointer"
                                >
                                  {tc.title}
                                </span>
                              </TableCell>
                              <TableCell>
                                {(() => {
                                  const priority =
                                    tc.priority?.toLowerCase() || '';
                                  const { bg, text, border } =
                                    priorityBadgeStyles[priority] ||
                                    priorityBadgeStyles.default;
                                  return (
                                    <span
                                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${bg} ${text} ${border} border`}
                                    >
                                      {tc.priority}
                                    </span>
                                  );
                                })()}
                              </TableCell>
                              <TableCell>{tc.assignedTo}</TableCell>
                              <TableCell>
                                {TEST_CASE_TYPES_MAP[tc.type]}
                              </TableCell>
                              <TableCell>
                                {(() => {
                                  const status = tc.status || 'Not Run';
                                  const { bg, text, border } =
                                    statusBadgeStyles[status] ||
                                    statusBadgeStyles.default;
                                  return (
                                    <span
                                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${bg} ${text} ${border} border`}
                                    >
                                      {status}
                                    </span>
                                  );
                                })()}
                              </TableCell>
                              <TableCell>
                                <div>
                                  <DropdownMenu
                                    open={openDropdownId === tc.id}
                                    onOpenChange={(isOpen) => {
                                      if (!isOpen) {
                                        setOpenDropdownId(null);
                                      }
                                    }}
                                  >
                                    <DropdownMenuTrigger asChild>
                                      <Button
                                        variant="ghost"
                                        size="sm"
                                        className="h-8 w-8 p-0 hover:bg-gray-100 data-[state=open]:bg-gray-100 transition-colors dropdown-menu-trigger"
                                        onClick={(e) =>
                                          toggleDropdown(e, tc.id)
                                        }
                                      >
                                        <MoreHorizontalIcon className="h-4 w-4 text-gray-500" />
                                      </Button>
                                    </DropdownMenuTrigger>
                                    <DropdownMenuContent align="end">
                                      <DropdownMenuItem
                                        onClick={() =>
                                          toggleCase(
                                            selectedSuiteId,
                                            tc.id,
                                            !isCaseSelected(
                                              selectedSuiteId,
                                              tc.id
                                            )
                                          )
                                        }
                                        className="px-4 py-2 text-sm cursor-pointer hover:bg-gray-100 rounded transition-colors"
                                      >
                                        {isCaseSelected(selectedSuiteId, tc.id)
                                          ? 'Deselect'
                                          : 'Select'}{' '}
                                        Test Case
                                      </DropdownMenuItem>
                                      <DropdownMenuItem
                                        onClick={() => handleViewDetails(tc.id)}
                                        className="px-4 py-2 text-sm cursor-pointer hover:bg-gray-100 rounded transition-colors"
                                      >
                                        View Details
                                      </DropdownMenuItem>
                                      <DropdownMenuItem
                                        onClick={() =>
                                          handleOpenInNewTab(tc.id)
                                        }
                                        className="px-4 py-2 text-sm cursor-pointer hover:bg-gray-100 rounded transition-colors"
                                      >
                                        Open in New Tab
                                      </DropdownMenuItem>
                                    </DropdownMenuContent>
                                  </DropdownMenu>
                                </div>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>

                    {/* Integrated Pagination Footer - Always Visible */}
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-white px-4 sm:px-6 py-2 border border-t-0 border-gray-300 rounded-b-lg">
                      <div className="flex items-center text-sm text-gray-700">
                        <span className="font-medium">
                          {getSelectedCasesCount()}
                        </span>
                        <span className="mx-1">of</span>
                        <span className="font-medium">
                          {apiPagination.totalCount}
                        </span>
                        <span className="ml-1">items selected</span>
                      </div>

                      <div className="flex items-center gap-6">
                        <div className="flex items-center gap-2">
                          <Label className="text-sm font-medium text-gray-700">
                            Rows per page
                          </Label>
                          <Select
                            value={`${apiPagination.pageSize}`}
                            onValueChange={(value) => {
                              const newPageSize = Number(value);
                              console.log(
                                `Changing rows per page to ${newPageSize}`
                              );

                              // Load data with new page size, reset to page 1
                              loadTestCasesForSuite(
                                selectedSuiteId,
                                1,
                                newPageSize,
                                searchValue,
                                activeFilters
                              );
                            }}
                          >
                            <SelectTrigger className="w-16 h-8 text-sm border-gray-300 focus:border-purple-500 focus:ring-purple-500">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              {[10, 20, 30, 40, 50].map((pageSize) => (
                                <SelectItem
                                  key={pageSize}
                                  value={`${pageSize}`}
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
                            size="sm"
                            className="h-8 w-8 p-0 border-gray-300 hover:bg-gray-100 disabled:opacity-50"
                            onClick={() => {
                              const newPage = Math.max(
                                1,
                                apiPagination.currentPage - 1
                              );
                              console.log(`Going to previous page: ${newPage}`);

                              loadTestCasesForSuite(
                                selectedSuiteId,
                                newPage,
                                apiPagination.pageSize,
                                searchValue,
                                activeFilters
                              );
                            }}
                            disabled={apiPagination.currentPage <= 1}
                          >
                            <ChevronLeftIcon className="h-4 w-4" />
                          </Button>

                          <div className="flex items-center px-3">
                            <span className="text-sm font-medium text-gray-700">
                              Page {apiPagination.currentPage} of{' '}
                              {apiPagination.totalPages || 1}
                            </span>
                          </div>

                          <Button
                            variant="outline"
                            size="sm"
                            className="h-8 w-8 p-0 border-gray-300 hover:bg-gray-100 disabled:opacity-50"
                            onClick={() => {
                              const newPage = apiPagination.currentPage + 1;
                              console.log(`Going to next page: ${newPage}`);

                              if (
                                apiPagination.currentPage <
                                apiPagination.totalPages
                              ) {
                                loadTestCasesForSuite(
                                  selectedSuiteId,
                                  newPage,
                                  apiPagination.pageSize,
                                  searchValue,
                                  activeFilters
                                );
                              }
                            }}
                            disabled={
                              apiPagination.currentPage >=
                              apiPagination.totalPages
                            }
                          >
                            <ChevronRightIcon className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </>
                ) : (
                  <CardContent className="flex flex-col items-center justify-center h-full">
                    {currentPageCases.length === 0 && (
                      <Button
                        variant="outline"
                        onClick={() => router.push('/test-suites')}
                        className="hover:bg-gray-100 transition-colors duration-200"
                      >
                        <Plus className="h-12 w-12" />
                      </Button>
                    )}
                    <p className="mt-2 font-semibold">
                      {currentPageCases.length === 0
                        ? 'No Test Case Found'
                        : 'No More Test Cases'}
                    </p>
                    <p className="text-sm text-gray-500 text-center">
                      {currentPageCases.length === 0
                        ? 'Please add some test cases.'
                        : 'All available test cases are listed above.'}
                    </p>
                  </CardContent>
                )}
              </div>
            )}
          </div>
        </main>
      </div>

      {/* View Test Case Details Modal */}
      {openViewTestCaseModal && selectedTestCaseForView && (
        <Dialog
          open={openViewTestCaseModal}
          onOpenChange={setOpenViewTestCaseModal}
        >
          <DialogContent className="h-[90vh] w-[95vw] max-w-[1800px] p-0 overflow-hidden">
            <DialogHeader className="px-4 sm:px-6 pt-4 sm:pt-6 pb-3 sm:pb-4 border-b sticky top-0 bg-background z-10">
              <div className="flex items-center justify-between">
                <div>
                  <DialogTitle className="text-lg sm:text-xl font-semibold">
                    Test Case Details
                  </DialogTitle>
                  <DialogDescription className="text-sm sm:text-base">
                    Viewing test case details
                  </DialogDescription>
                </div>
              </div>
            </DialogHeader>
            <div className="h-[calc(90vh-80px)] flex flex-col overflow-hidden">
              <div className="flex-1 overflow-auto">
                <ViewTestCaseDetails testCaseId={selectedTestCaseForView} />
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
};

export default SelectTestCases;
