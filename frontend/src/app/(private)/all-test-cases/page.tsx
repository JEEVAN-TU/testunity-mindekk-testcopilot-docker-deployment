'use client';

import { TestCaseTable } from '@/app/(private)/all-test-cases/home/test-case-table';
import TopBar from '@/app/(private)/all-test-cases/home/top-bar';
import { useSearchParams, useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';

export default function AllTestCases() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [filterTestCaseIds, setFilterTestCaseIds] = useState<string[] | null>(
    null
  );
  const [generationType, setGenerationType] = useState<string | null>(null);
  const refreshTableRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    // Check if the create parameter is present in the URL
    const createParam = searchParams.get('create');
    if (createParam === '1') {
      setShowCreateModal(true);
      // Clean up the URL without causing a page reload
      const newUrl = new URL(window.location.href);
      newUrl.searchParams.delete('create');
      window.history.replaceState({}, '', newUrl.toString());
    }

    // Check if viewing generated test cases
    const viewParam = searchParams.get('view');
    if (viewParam === 'generated') {
      const storedIds = sessionStorage.getItem('viewTestCaseIds');
      const storedType = sessionStorage.getItem('viewGenerationType');
      if (storedIds) {
        try {
          const ids = JSON.parse(storedIds);
          setFilterTestCaseIds(ids);
          setGenerationType(storedType);
        } catch (e) {
          console.error('Failed to parse test case IDs:', e);
        }
      }
    }
  }, [searchParams]);

  const clearFilter = useCallback(() => {
    setFilterTestCaseIds(null);
    setGenerationType(null);
    sessionStorage.removeItem('viewTestCaseIds');
    sessionStorage.removeItem('viewGenerationType');
    router.push('/all-test-cases');
  }, [router]);

  const handleRefresh = useCallback(() => {
    if (refreshTableRef.current) {
      refreshTableRef.current();
    }
  }, []);

  const setRefreshTable = useCallback((refreshFn: (() => void) | null) => {
    refreshTableRef.current = refreshFn;
  }, []);

  return (
    <div className="w-ful">
      <TopBar
        onRefresh={handleRefresh}
        initialShowCreateModal={showCreateModal}
        onCloseCreateModal={() => setShowCreateModal(false)}
      />
      {filterTestCaseIds && (
        <div className="mx-4 mt-4 mb-2 p-4 bg-blue-50 border border-blue-200 rounded-lg flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-blue-600 rounded-lg">
              <svg
                className="h-5 w-5 text-white"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                />
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                />
              </svg>
            </div>
            <div>
              <p className="text-sm font-semibold text-blue-900">
                Viewing {filterTestCaseIds.length} test case
                {filterTestCaseIds.length !== 1 ? 's' : ''} from AI Generation
                History
              </p>
              <p className="text-xs text-blue-700">
                {generationType &&
                  `Generated via ${generationType.charAt(0).toUpperCase() + generationType.slice(1)}`}
                {' • '}Click &quot;Show All Test Cases&quot; to view your
                complete test case library
              </p>
            </div>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={clearFilter}
            className="gap-2 bg-white hover:bg-blue-50"
          >
            <X className="h-4 w-4" />
            Show All Test Cases
          </Button>
        </div>
      )}
      <TestCaseTable
        onRefresh={setRefreshTable}
        filterByIds={filterTestCaseIds || undefined}
      />
    </div>
  );
}
