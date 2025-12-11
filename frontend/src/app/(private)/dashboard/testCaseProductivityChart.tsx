'use client';

import { Card, CardContent } from '@/components/ui/card';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

interface TestSummaryStatusData {
  month: string;
  finished: number;
  unfinished: number;
}

interface TestCaseProductivityChartProps {
  data: TestSummaryStatusData[];
  loading?: boolean;
  error?: string | null;
}

export default function TestCaseProductivityChart({
  data,
  loading = false,
  error = null,
}: TestCaseProductivityChartProps) {
  if (loading) {
    return (
      <Card className="w-full max-w-md rounded-2xl shadow-sm">
        <CardContent className="pt-6">
          <div className="flex justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Progress</h2>
              <p className="text-sm text-gray-500">Test Case productivity</p>
            </div>
            <div className="text-gray-400 cursor-pointer">⋮</div>
          </div>
          <div className="h-48 mt-4 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-violet-600"></div>
          </div>
          <div className="flex justify-center mt-4 gap-6 text-sm">
            <div className="flex items-center gap-1 text-violet-600">
              <div className="w-2 h-2 bg-violet-600 rounded-full"></div>{' '}
              Finished
            </div>
            <div className="flex items-center gap-1 text-gray-600">
              <div className="w-2 h-2 bg-gray-300 rounded-full"></div>{' '}
              Unfinished
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="w-full max-w-md rounded-2xl shadow-sm">
        <CardContent className="pt-6">
          <div className="flex justify-between">
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Progress</h2>
              <p className="text-sm text-gray-500">Test Case productivity</p>
            </div>
            <div className="text-gray-400 cursor-pointer">⋮</div>
          </div>
          <div className="h-48 mt-4 flex items-center justify-center">
            <div className="text-center">
              <div className="text-red-500 text-sm">Error loading data</div>
              <div className="text-gray-400 text-xs mt-1">{error}</div>
            </div>
          </div>
          <div className="flex justify-center mt-4 gap-6 text-sm">
            <div className="flex items-center gap-1 text-violet-600">
              <div className="w-2 h-2 bg-violet-600 rounded-full"></div>{' '}
              Finished
            </div>
            <div className="flex items-center gap-1 text-gray-600">
              <div className="w-2 h-2 bg-gray-300 rounded-full"></div>{' '}
              Unfinished
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md rounded-2xl shadow-sm">
      <CardContent className="pt-6">
        <div className="flex justify-between">
          <div>
            <h2 className="text-lg font-semibold text-gray-900">Progress</h2>
            <p className="text-sm text-gray-500">Test Case productivity</p>
          </div>
          <div className="text-gray-400 cursor-pointer">⋮</div>
        </div>
        <div className="h-48 mt-4">
          {data.length === 0 ? (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="text-gray-400 text-sm">No data available</div>
              </div>
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data} barCategoryGap={10}>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis
                  dataKey="month"
                  tick={{ fill: '#6B7280', fontSize: 12 }}
                />
                <YAxis hide />
                <Tooltip cursor={{ fill: 'transparent' }} />
                <Bar
                  dataKey="unfinished"
                  stackId="a"
                  fill="#E5E7EB"
                  radius={[4, 4, 0, 0]}
                />
                <Bar
                  dataKey="finished"
                  stackId="a"
                  fill="#8B5CF6"
                  radius={[4, 4, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
        <div className="flex justify-center mt-4 gap-6 text-sm">
          <div className="flex items-center gap-1 text-violet-600">
            <div className="w-2 h-2 bg-violet-600 rounded-full"></div> Finished
          </div>
          <div className="flex items-center gap-1 text-gray-600">
            <div className="w-2 h-2 bg-gray-300 rounded-full"></div> Unfinished
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
