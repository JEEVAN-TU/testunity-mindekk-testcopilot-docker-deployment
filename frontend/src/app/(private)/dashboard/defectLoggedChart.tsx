'use client';

import { Card, CardContent } from '@/components/ui/card';
import { MoreVertical } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

type DefectLogData = {
  date: string;
  count: number;
};

interface DefectLoggedChartProps {
  data?: DefectLogData[];
  loading?: boolean;
  error?: string | null;
}

// Define the type for the tooltip props
interface CustomTooltipProps {
  active?: boolean;
  payload?: Array<{
    value: number;
    dataKey: string;
    name: string;
    payload: DefectLogData;
  }>;
  label?: string;
}

const CustomTooltip = ({ active, payload }: CustomTooltipProps) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload as DefectLogData;
    return (
      <div className="bg-black text-white text-xs rounded px-3 py-2 shadow">
        <p className="font-medium">
          {new Date(data.date).toLocaleDateString()}
        </p>
        <p>Defects: {payload[0].value}</p>
      </div>
    );
  }
  return null;
};

export default function DefectLoggedChart({
  data = [],
  loading = false,
  error = null,
}: DefectLoggedChartProps) {
  // Transform date to a more readable format for X-axis
  const transformedData = data.map((item) => ({
    ...item,
    displayDate: new Date(item.date).toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    }),
  }));

  if (error) {
    return (
      <Card className="rounded-xl shadow-sm">
        <CardContent className="p-4 h-full flex flex-col items-center justify-center min-h-[280px]">
          <div className="text-center">
            <p className="text-sm text-red-600 mb-2">
              Error loading defect data
            </p>
            <p className="text-xs text-gray-500">{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return (
      <Card className="rounded-xl shadow-sm">
        <CardContent className="p-4">
          <div className="flex justify-between items-start mb-4">
            <div>
              <div className="w-24 h-6 bg-gray-200 rounded animate-pulse mb-2"></div>
              <div className="w-32 h-4 bg-gray-200 rounded animate-pulse"></div>
            </div>
            <div className="w-4 h-4 bg-gray-200 rounded animate-pulse"></div>
          </div>

          <div className="h-48 -ml-4">
            {/* Loading chart skeleton */}
            <div className="w-full h-full bg-gray-100 rounded animate-pulse relative">
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-6 h-6 border-2 border-gray-200 border-t-orange-500 rounded-full animate-spin"></div>
              </div>
              {/* Skeleton bars */}
              <div className="absolute bottom-0 left-0 right-0 flex items-end justify-around h-3/4 px-4">
                {[...Array(5)].map((_, i) => (
                  <div
                    key={i}
                    className="bg-gray-300 rounded-t animate-pulse"
                    style={{
                      width: '20px',
                      height: `${Math.random() * 60 + 20}%`,
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-xl shadow-sm transition-all duration-300 ease-in-out">
      <CardContent className="p-4 animate-in fade-in duration-500">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h2 className="text-lg font-semibold">Defect Logged</h2>
            <p className="text-sm text-muted-foreground">
              Defect logs over time.
            </p>
          </div>
          <MoreVertical className="w-4 h-4 text-muted-foreground" />
        </div>

        <div className="h-48 -ml-4">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={transformedData} barSize={28}>
              <CartesianGrid vertical={false} strokeDasharray="3 3" />
              <XAxis
                dataKey="displayDate"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 12 }}
              />
              <YAxis hide />
              <Tooltip
                content={<CustomTooltip />}
                cursor={{ fill: 'transparent' }}
              />
              <Bar
                dataKey="count"
                radius={[4, 4, 0, 0]}
                fill="#fb923c"
                className="transition-all duration-300"
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
