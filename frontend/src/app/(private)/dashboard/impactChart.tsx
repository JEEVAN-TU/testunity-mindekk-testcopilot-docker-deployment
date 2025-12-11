'use client';

import { Card, CardContent } from '@/components/ui/card';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  TooltipProps,
  XAxis,
} from 'recharts';

type DataPoint = {
  month: string;
  total: number;
  untested: number;
  completionPercent: number;
};

interface ImpactChartProps {
  data?: DataPoint[];
  loading?: boolean;
  error?: string | null;
}

const CustomTooltip = ({
  active,
  payload,
  label,
}: TooltipProps<number, string>) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload as DataPoint;
    return (
      <div className="rounded-md bg-black px-3 py-2 text-xs text-white shadow">
        <p className="font-medium">{label}</p>
        <p>Completion: {payload[0].value}%</p>
        <p>Total: {data.total}</p>
        <p>Untested: {data.untested}</p>
      </div>
    );
  }
  return null;
};

export function ImpactChart({
  data = [],
  loading = false,
  error = null,
}: ImpactChartProps) {
  if (error) {
    return (
      <Card className="w-full max-w-md rounded-2xl shadow-sm">
        <CardContent className="p-4 h-full flex flex-col items-center justify-center min-h-[200px]">
          <div className="text-center">
            <p className="text-sm text-red-600 mb-2">
              Error loading impact data
            </p>
            <p className="text-xs text-gray-500">{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return (
      <Card className="w-full max-w-md rounded-2xl shadow-sm">
        <CardContent className="p-4">
          <div className="flex justify-between items-start">
            <div>
              <div className="w-16 h-6 bg-gray-200 rounded animate-pulse mb-2"></div>
              <div className="w-32 h-4 bg-gray-200 rounded animate-pulse"></div>
            </div>
            <div className="w-5 h-5 bg-gray-200 rounded animate-pulse"></div>
          </div>

          <div className="mt-6 h-36 w-full">
            {/* Loading chart skeleton */}
            <div className="w-full h-full bg-gray-100 rounded animate-pulse relative">
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-6 h-6 border-2 border-gray-200 border-t-purple-600 rounded-full animate-spin"></div>
              </div>
              {/* Skeleton line */}
              <svg className="w-full h-full opacity-20">
                <path
                  d="M 20 120 Q 60 100 100 80 T 180 60 T 260 70 T 340 50"
                  stroke="#8B5CF6"
                  strokeWidth="2"
                  fill="none"
                  className="animate-pulse"
                />
              </svg>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-md rounded-2xl shadow-sm transition-all duration-300 ease-in-out">
      <CardContent className="p-4 animate-in fade-in duration-500">
        <div className="flex justify-between items-start">
          <div>
            <h2 className="text-lg font-semibold">Impact</h2>
            <p className="text-muted-foreground text-sm mt-1">
              Test Completion Status
            </p>
          </div>
          <button className="text-muted-foreground hover:text-primary">
            <span className="sr-only">Options</span>
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth={1.5}
              stroke="currentColor"
              className="w-5 h-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M12 6.75a.75.75 0 100-1.5.75.75 0 000 1.5zm0 6a.75.75 0 100-1.5.75.75 0 000 1.5zm0 6a.75.75 0 100-1.5.75.75 0 000 1.5z"
              />
            </svg>
          </button>
        </div>

        <div className="mt-6 h-36 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={data}
              margin={{ top: 20, right: 10, left: 10, bottom: 0 }}
            >
              <CartesianGrid
                vertical={false}
                strokeDasharray="3 3"
                strokeOpacity={0.05}
              />
              <XAxis
                dataKey="month"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 12 }}
              />
              <Tooltip
                content={<CustomTooltip />}
                cursor={{ stroke: 'transparent' }}
              />
              <Line
                type="monotone"
                dataKey="completionPercent"
                stroke="#8B5CF6"
                strokeWidth={3}
                dot={{ stroke: '#8B5CF6', strokeWidth: 2, r: 4, fill: 'white' }}
                activeDot={{ r: 6 }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
