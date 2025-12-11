'use client';

import { Card, CardContent } from '@/components/ui/card';
import { TrendingUp } from 'lucide-react';
import React from 'react';
import { Cell, Pie, PieChart } from 'recharts';

interface AutomationChartProps {
  data: {
    automationCoveragePercent: number;
    growthPercent: number;
    automatedCount: number;
    manualCount: number;
    totalTestCases: number;
    timeMetrics?: {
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
  } | null;
  loading?: boolean;
  error?: string | null;
}

const AutomationChart: React.FC<AutomationChartProps> = ({
  data,
  loading = false,
  error = null,
}) => {
  // Handle loading state
  if (loading) {
    return (
      <Card className="rounded-2xl shadow-sm h-[254px]">
        <CardContent className="p-4">
          <div className="animate-pulse">
            <div className="h-6 w-24 bg-gray-200 rounded mb-4"></div>
            <div className="flex items-center justify-center h-32 bg-gray-100 rounded-lg">
              <div className="h-20 w-20 rounded-full bg-gray-200"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Handle error state
  if (error) {
    return (
      <Card className="rounded-2xl shadow-sm h-[254px]">
        <CardContent className="p-4 h-full flex flex-col items-center justify-center">
          <div className="text-center">
            <p className="text-sm text-red-600 mb-2">
              Error loading automation data
            </p>
            <p className="text-xs text-gray-500">{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Handle no data state
  if (!data) {
    return (
      <Card className="rounded-2xl shadow-sm h-[254px]">
        <CardContent className="p-4 h-full flex flex-col items-center justify-center">
          <p className="text-sm text-gray-500">No automation data available</p>
        </CardContent>
      </Card>
    );
  }

  // Safely access nested properties with defaults
  const coveragePercentage = data?.automationCoveragePercent ?? 0;
  const growthPercentage = data?.growthPercent ?? 0;
  const aiGeneratedCount = data?.automatedCount ?? 0;
  const manualCount = data?.manualCount ?? 0;

  // Calculate hours based on test case type
  // ~0.0167 hours (1 min) per automated test case and 0.08 hours per manual test case
  const aiHours = parseFloat((aiGeneratedCount * 0.0167).toFixed(3)); // ~1 min per automated test case
  const manualHours = parseFloat((manualCount * 0.08).toFixed(2)); // 0.08 hours per manual test case

  const chartData = [
    { name: 'Covered', value: coveragePercentage },
    { name: 'Remaining', value: Math.max(0, 100 - coveragePercentage) },
  ];

  const COLORS = ['#8b5cf6', '#f5f3ff']; // purple, light purple

  return (
    <Card className="rounded-2xl shadow-sm h-[254px] transition-all duration-300 ease-in-out">
      <CardContent className="p-4 animate-in fade-in duration-500">
        <div className="flex items-start justify-between mb-2">
          <h2 className="text-lg font-semibold text-gray-900">Automation</h2>
          <div className="flex items-center text-green-600 text-sm font-medium">
            <TrendingUp className="w-4 h-4 mr-1" />
            {growthPercentage}%
          </div>
        </div>

        <div className="flex items-center">
          {/* Donut chart */}
          <div className="relative w-[100px] h-[100px]">
            <PieChart width={100} height={100}>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={35}
                outerRadius={48}
                paddingAngle={0}
                dataKey="value"
              >
                {chartData.map((_, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={COLORS[index % COLORS.length]}
                  />
                ))}
              </Pie>
            </PieChart>
            <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 text-center">
              <span className="text-lg font-bold text-gray-900">
                {coveragePercentage}%
              </span>
            </div>
          </div>

          {/* Coverage Details */}
          <div className="ml-4">
            <h3 className="font-semibold text-gray-900 mb-1.5">
              Automation Coverage
            </h3>

            <div className="flex items-start space-x-2 mb-1.5">
              <div
                className="w-2.5 h-2.5 rounded-full mt-1"
                style={{ backgroundColor: COLORS[0] }}
              ></div>
              <div>
                <p className="text-sm text-gray-800">
                  Automated: {aiGeneratedCount.toLocaleString()}
                </p>
                <p className="text-xs text-gray-500">{aiHours}h spent</p>
              </div>
            </div>

            <div className="flex items-start space-x-2">
              <div
                className="w-2.5 h-2.5 rounded-full mt-1"
                style={{ backgroundColor: COLORS[1] }}
              ></div>
              <div>
                <p className="text-sm text-gray-800">Manual: {manualCount}</p>
                <p className="text-xs text-gray-500">{manualHours}h spent</p>
              </div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default AutomationChart;
