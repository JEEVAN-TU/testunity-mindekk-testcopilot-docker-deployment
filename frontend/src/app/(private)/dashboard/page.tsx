'use client';

import { closeApiRequest } from '@/utils/api-resolver/api';
import { getCurrentProjectId } from '@/utils/userUtils';
import { useCallback, useEffect, useState } from 'react';
import AutomationChart from './automation-chart';
import CostSavingCard from './costSavingCard';
import DashboardTopbar from './dashboardTopbar';
import DefectDetectionChart from './defectDetectionChart';
import DefectLoggedChart from './defectLoggedChart';
import GenerationsByCard from './generationsByChart';
import { ImpactChart } from './impactChart';
import OverviewCard from './overview-card';
import TestCaseProductivityChart from './testCaseProductivityChart';

// interface Project {
//   _id: string;
//   title: string;
//   testingType: string[];
//   createdBy: {
//     _id: string;
//     name: string;
//     email: string;
//   };
//   createdAt: string;
//   updatedAt: string;
//   __v: number;
// }

interface TestCaseStatusSummary {
  passed: number;
  failed: number;
  blocked: number;
  totalTestCases: number;
  percent: {
    percentDifference: number;
  };
}

interface AutomationCoverageStats {
  success: boolean;
  data: {
    totalTestCases: number;
    automatedCount: number;
    manualCount: number;
    automationCoveragePercent: number;
    growthPercent: number;
    aiGenerated: {
      count: number;
      estimatedTime: {
        hours: number;
        readable: string;
      };
    };
    manuallyCreated: {
      count: number;
      estimatedTime: {
        hours: number;
        readable: string;
      };
    };
    timeMetrics: {
      timeSaved: {
        hours: number;
        readable: string;
      };
      timeSavedPercent: number;
      totalTimeSpent: {
        hours: number;
        readable: string;
      };
    };
    lastUpdated: string;
  };
}

interface TestCompletionImpactData {
  month: string;
  total: number;
  untested: number;
  completionPercent: number;
}

interface TestCompletionImpactResponse {
  projectId: string;
  filter: string;
  data: TestCompletionImpactData[];
}

interface DefectLogData {
  date: string;
  count: number;
}

interface DefectLogResponse {
  projectId: string;
  filter: string;
  results: DefectLogData[];
}

interface CostSavingData {
  date?: string;
  month?: string;
  hour?: string;
  aiGeneratedTestCases: number;
  manualTestCases: number;
  savings: number;
  manualCost: number;
}

interface CostSavingResponse {
  projectId: string;
  currency: string;
  costPerTestCase: number;
  filter: string;
  data: CostSavingData[];
}

interface TestSummaryStatusData {
  month: string;
  finished: number;
  unfinished: number;
}

interface TestSummaryStatusResponse {
  projectId: string;
  filter: string;
  data: TestSummaryStatusData[];
}

interface TestCaseSourceData {
  source: string;
  count: number;
  percentage: number;
}

interface TestCaseSourceDistributionResponse {
  success: boolean;
  message: string;
  response: TestCaseSourceData[];
}

interface DefectPercentageData {
  projectId: string;
  testCaseCount: number;
  defectCount: number;
  defectPercentage: number;
  percentChange: number;
}

import { useRouter } from 'next/navigation';
export default function Dashboard() {
  const router = useRouter();
  const [currentFilter, setCurrentFilter] = useState<string>('12months');
  const [dashboardData, setDashboardData] =
    useState<TestCaseStatusSummary | null>(null);
  const [automationData, setAutomationData] =
    useState<AutomationCoverageStats | null>(null);
  const [impactData, setImpactData] = useState<
    TestCompletionImpactData[] | null
  >(null);
  const [defectLogData, setDefectLogData] = useState<DefectLogData[] | null>(
    null
  );
  const [costSavingData, setCostSavingData] = useState<CostSavingData[] | null>(
    null
  );
  const [costSavingCurrency, setCostSavingCurrency] = useState<string>('INR');
  const [testSummaryStatusData, setTestSummaryStatusData] = useState<
    TestSummaryStatusData[] | null
  >(null);
  const [testCaseSourceData, setTestCaseSourceData] = useState<
    TestCaseSourceData[] | null
  >(null);
  const [defectPercentageData, setDefectPercentageData] =
    useState<DefectPercentageData | null>(null);
  const [loading, setLoading] = useState<boolean>(false);
  const [automationLoading, setAutomationLoading] = useState<boolean>(false);
  const [impactLoading, setImpactLoading] = useState<boolean>(false);
  const [defectLogLoading, setDefectLogLoading] = useState<boolean>(false);
  const [costSavingLoading, setCostSavingLoading] = useState<boolean>(false);
  const [testSummaryStatusLoading, setTestSummaryStatusLoading] =
    useState<boolean>(false);
  const [testCaseSourceLoading, setTestCaseSourceLoading] =
    useState<boolean>(false);
  const [defectPercentageLoading, setDefectPercentageLoading] =
    useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [automationError, setAutomationError] = useState<string | null>(null);
  const [impactError, setImpactError] = useState<string | null>(null);
  const [defectLogError, setDefectLogError] = useState<string | null>(null);
  const [costSavingError, setCostSavingError] = useState<string | null>(null);
  const [testSummaryStatusError, setTestSummaryStatusError] = useState<
    string | null
  >(null);
  const [testCaseSourceError, setTestCaseSourceError] = useState<string | null>(
    null
  );
  const [defectPercentageError, setDefectPercentageError] = useState<
    string | null
  >(null);

  // Guard: If no active project, redirect to onboarding
  useEffect(() => {
    const projectId = getCurrentProjectId();
    if (!projectId) {
      router.replace('/onboarding');
    }
  }, [router]);

  // Fetch dashboard data
  const fetchDashboardData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await closeApiRequest<TestCaseStatusSummary>({
        method: 'get',
        url: `/api/v1/dashboard/getTestCaseStatusSummary?filter=${currentFilter}`,
        headers: { 'Content-Type': 'application/json' },
      });

      setDashboardData(response);
    } catch (err) {
      console.error('Error fetching dashboard data:', err);
      setError(
        err instanceof Error ? err.message : 'Failed to fetch dashboard data'
      );
    } finally {
      setLoading(false);
    }
  }, [currentFilter]);

  // Fetch automation coverage data
  const fetchAutomationData = useCallback(async () => {
    try {
      setAutomationLoading(true);
      setAutomationError(null);

      const response = await closeApiRequest<AutomationCoverageStats>({
        method: 'get',
        url: `/api/v1/dashboard/getAutomationCoverageStats?filter=${currentFilter}`,
        headers: { 'Content-Type': 'application/json' },
      });

      setAutomationData(response);
    } catch (err) {
      console.error('Error fetching automation data:', err);
      setAutomationError(
        err instanceof Error ? err.message : 'Failed to fetch automation data'
      );

      // Set default values on error
      setAutomationData({
        success: false,
        data: {
          totalTestCases: 0,
          automatedCount: 0,
          manualCount: 0,
          automationCoveragePercent: 0,
          growthPercent: 0,
          aiGenerated: {
            count: 0,
            estimatedTime: {
              hours: 0,
              readable: '0h 0m',
            },
          },
          manuallyCreated: {
            count: 0,
            estimatedTime: {
              hours: 0,
              readable: '0h 0m',
            },
          },
          timeMetrics: {
            timeSaved: {
              hours: 0,
              readable: '0h 0m',
            },
            timeSavedPercent: 0,
            totalTimeSpent: {
              hours: 0,
              readable: '0h 0m',
            },
          },
          lastUpdated: new Date().toISOString(),
        },
      });
    } finally {
      setAutomationLoading(false);
    }
  }, [currentFilter]);

  // Fetch test completion impact data
  const fetchImpactData = useCallback(async () => {
    try {
      setImpactLoading(true);
      setImpactError(null);

      const response = await closeApiRequest<TestCompletionImpactResponse>({
        method: 'get',
        url: `/api/v1/dashboard/getTestCompletionImpact?filter=${currentFilter}`,
        headers: { 'Content-Type': 'application/json' },
      });

      setImpactData(response.data);
    } catch (err) {
      console.error('Error fetching impact data:', err);
      setImpactError(
        err instanceof Error ? err.message : 'Failed to fetch impact data'
      );
    } finally {
      setImpactLoading(false);
    }
  }, [currentFilter]);

  // Fetch defect logs data
  const fetchDefectLogData = useCallback(async () => {
    try {
      setDefectLogLoading(true);
      setDefectLogError(null);

      const response = await closeApiRequest<DefectLogResponse>({
        method: 'get',
        url: `/api/v1/dashboard/getDefectLogsByTimeRange?filter=${currentFilter}`,
        headers: { 'Content-Type': 'application/json' },
      });

      setDefectLogData(response.results);
    } catch (err) {
      console.error('Error fetching defect log data:', err);
      setDefectLogError(
        err instanceof Error ? err.message : 'Failed to fetch defect log data'
      );
    } finally {
      setDefectLogLoading(false);
    }
  }, [currentFilter]);

  // Fetch cost saving data
  const fetchCostSavingData = useCallback(async () => {
    try {
      setCostSavingLoading(true);
      setCostSavingError(null);

      const response = await closeApiRequest<CostSavingResponse>({
        method: 'get',
        url: `/api/v1/dashboard/getCostSavingData?filter=${currentFilter}`,
        headers: { 'Content-Type': 'application/json' },
      });

      setCostSavingData(response.data);
      setCostSavingCurrency(response.currency);
    } catch (err) {
      console.error('Error fetching cost saving data:', err);
      setCostSavingError(
        err instanceof Error ? err.message : 'Failed to fetch cost saving data'
      );
    } finally {
      setCostSavingLoading(false);
    }
  }, [currentFilter]);

  // Fetch test summary status data
  const fetchTestSummaryStatusData = useCallback(async () => {
    try {
      setTestSummaryStatusLoading(true);
      setTestSummaryStatusError(null);

      const response = await closeApiRequest<TestSummaryStatusResponse>({
        method: 'get',
        url: `/api/v1/dashboard/getTestSummaryStatus?filter=${currentFilter}`,
        headers: { 'Content-Type': 'application/json' },
      });

      setTestSummaryStatusData(response.data);
    } catch (err) {
      console.error('Error fetching test summary status data:', err);
      setTestSummaryStatusError(
        err instanceof Error
          ? err.message
          : 'Failed to fetch test summary status data'
      );
    } finally {
      setTestSummaryStatusLoading(false);
    }
  }, [currentFilter]);

  // Fetch test case source distribution data
  const fetchTestCaseSourceData = useCallback(async () => {
    try {
      setTestCaseSourceLoading(true);
      setTestCaseSourceError(null);

      const response =
        await closeApiRequest<TestCaseSourceDistributionResponse>({
          method: 'get',
          url: `/api/v1/dashboard/getTestCaseSourceDistribution?filter=${currentFilter}`,
          headers: { 'Content-Type': 'application/json' },
        });

      setTestCaseSourceData(response.response);
    } catch (err) {
      console.error('Error fetching test case source data:', err);
      setTestCaseSourceError(
        err instanceof Error
          ? err.message
          : 'Failed to fetch test case source data'
      );
    } finally {
      setTestCaseSourceLoading(false);
    }
  }, [currentFilter]);

  // Fetch defect percentage data
  const fetchDefectPercentageData = useCallback(async () => {
    try {
      setDefectPercentageLoading(true);
      setDefectPercentageError(null);

      const response = await closeApiRequest<DefectPercentageData>({
        method: 'get',
        url: `/api/v1/dashboard/getDefectPercentageByProject?filter=${currentFilter}`,
        headers: { 'Content-Type': 'application/json' },
      });

      setDefectPercentageData(response);
    } catch (err) {
      console.error('Error fetching defect percentage data:', err);
      setDefectPercentageError(
        err instanceof Error
          ? err.message
          : 'Failed to fetch defect percentage data'
      );
    } finally {
      setDefectPercentageLoading(false);
    }
  }, [currentFilter]);

  // Fetch data when component mounts or filter changes
  useEffect(() => {
    fetchDashboardData();
    fetchAutomationData();
    fetchImpactData();
    fetchDefectLogData();
    fetchCostSavingData();
    fetchTestSummaryStatusData();
    fetchTestCaseSourceData();
    fetchDefectPercentageData();
  }, [
    fetchDashboardData,
    fetchAutomationData,
    fetchImpactData,
    fetchDefectLogData,
    fetchCostSavingData,
    fetchTestSummaryStatusData,
    fetchTestCaseSourceData,
    fetchDefectPercentageData,
  ]);

  // Handle filter change
  const handleFilterChange = (filter: string) => {
    setCurrentFilter(filter);
  };
  return (
    <div className="w-full min-h-screen bg-background pb-8">
      {/* Dashboard Topbar */}
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border">
        <DashboardTopbar
          currentFilter={currentFilter}
          onFilterChange={handleFilterChange}
        />
      </div>

      {/* Dashboard Content */}
      <div className="container mx-auto px-4 sm:px-6 py-6">
        {/* Top Row - Overview and Automation Chart */}
        <div className="mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <OverviewCard
              total={dashboardData?.totalTestCases || 0}
              passed={dashboardData?.passed || 0}
              failed={dashboardData?.failed || 0}
              blocked={dashboardData?.blocked || 0}
              growthPercentage={dashboardData?.percent?.percentDifference || 0}
              loading={loading}
              error={error}
            />
            <AutomationChart
              data={automationData?.data || null}
              loading={automationLoading}
              error={automationError}
            />
          </div>
        </div>

        {/* Key Metrics Section - 3 Column Grid */}
        <div className="mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <ImpactChart
              data={impactData || []}
              loading={impactLoading}
              error={impactError}
            />
            <DefectDetectionChart
              data={defectPercentageData}
              loading={defectPercentageLoading}
              error={defectPercentageError}
            />
            <TestCaseProductivityChart
              data={testSummaryStatusData || []}
              loading={testSummaryStatusLoading}
              error={testSummaryStatusError}
            />
          </div>
        </div>

        {/* Performance Analytics Section - 3 Column Grid */}
        <div className="mb-8">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <DefectLoggedChart
              data={defectLogData || []}
              loading={defectLogLoading}
              error={defectLogError}
            />
            <GenerationsByCard
              data={testCaseSourceData || []}
              loading={testCaseSourceLoading}
              error={testCaseSourceError}
            />
            <CostSavingCard
              data={costSavingData || []}
              currency={costSavingCurrency}
              loading={costSavingLoading}
              error={costSavingError}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
