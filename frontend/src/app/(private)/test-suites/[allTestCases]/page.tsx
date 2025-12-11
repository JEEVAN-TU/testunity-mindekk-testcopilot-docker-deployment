'use client';

import { CustomBreadcrumb } from '@/components/custom';
import { closeApiRequest } from '@/utils/api-resolver/api';
import React, { useCallback, useEffect, useState } from 'react';
import { AllTestCases } from './allTestCases';
import { TestCasesTopBar } from './testCasesTopBar';

// Define the response type for the test suite data
interface TestSuiteData {
  id: string;
  title: string;
  totalCases: number;
  createdAt: string;
}

interface TestSuiteResponse {
  success: boolean;
  data: TestSuiteData;
}

interface PageProps {
  params: Promise<{ allTestCases: string }>;
}

export default function AddTestCasesToTestSuite({ params }: PageProps) {
  // Use React.use to unwrap the Promise
  const { allTestCases } = React.use(params);
  const testSuiteId = allTestCases;
  const [suiteData, setSuiteData] = useState<TestSuiteData | null>(null);
  const [, setIsLoading] = useState<boolean>(true);
  const [selectedRows, setSelectedRows] = useState<Record<string, boolean>>({});

  const getSuiteData = useCallback(async () => {
    try {
      setIsLoading(true);
      const response = await closeApiRequest<TestSuiteResponse>({
        method: 'get',
        url: `/api/v1/testSuits/getTestSuiteById/${testSuiteId}`,
        headers: { 'Content-Type': 'application/json' },
      });

      if (response.success && response.data) {
        setSuiteData(response.data);
      } else {
        console.error('Failed to fetch test suite data:', response);
      }
    } catch (error) {
      console.error('Error fetching test suite data:', error);
    } finally {
      setIsLoading(false);
    }
  }, [testSuiteId, setSuiteData, setIsLoading]);

  useEffect(() => {
    if (testSuiteId) {
      getSuiteData();
    }
  }, [testSuiteId, getSuiteData]);

  const getSelectedTestCaseIdsRef = React.useRef<() => string[]>(() => []);
  const clearSelectionsRef = React.useRef<() => void>(() => {});

  // Function that will be passed to TestCasesTopBar
  const getSelectedTestCaseIds = useCallback(() => {
    return getSelectedTestCaseIdsRef.current();
  }, []);

  // Refresh data after successful assignment
  const handleAssignSuccess = useCallback(() => {
    // Clear selection using the ref function
    clearSelectionsRef.current();
    // Refresh data if needed
    getSuiteData();
  }, [getSuiteData]);
  
  // Handle test case deletion
  const handleTestCaseDeleted = useCallback(async (deletedTestSuiteId: string) => {
    // If the deleted test case was from this test suite, refresh the suite data
    if (deletedTestSuiteId === testSuiteId) {
      await getSuiteData();
    }
  }, [testSuiteId, getSuiteData]);

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <TestCasesTopBar
        testSuiteId={testSuiteId}
        selectedRows={selectedRows}
        getSelectedTestCaseIds={getSelectedTestCaseIds}
        onAssignSuccess={handleAssignSuccess}
      />
      <CustomBreadcrumb
        items={[
          { label: 'Test Suites', href: '/test-suites' },
          {
            label: suiteData?.title || '',
            href: '/test-suites',
            onClick: () => {
              // Store the testSuiteId in localStorage before redirecting
              localStorage.setItem('selectedTestSuiteId', testSuiteId);
            },
          },
          { label: 'Add Test Cases', isCurrentPage: true },
        ]}
        className="p-2 bg-white"
      />
      <div className="flex-1 overflow-auto border-t">
        <AllTestCases
          selectedId={testSuiteId}
          onSelectionChange={setSelectedRows}
          setGetSelectedTestCaseIds={(fn) => {
            getSelectedTestCaseIdsRef.current = fn;
          }}
          setClearSelections={(fn) => {
            clearSelectionsRef.current = fn;
          }}
          onTestCaseDeleted={handleTestCaseDeleted}
        />
      </div>
    </div>
  );
}
