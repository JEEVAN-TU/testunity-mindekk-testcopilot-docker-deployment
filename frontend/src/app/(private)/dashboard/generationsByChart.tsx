'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

interface TestCaseSourceData {
  source: string;
  count: number;
  percentage: number;
}

interface GenerationsByCardProps {
  data: TestCaseSourceData[];
  loading?: boolean;
  error?: string | null;
}

// Define colors for different sources
const getSourceColor = (source: string): string => {
  const colorMap: { [key: string]: string } = {
    figma: '#8B5CF6',
    jira: '#3B82F6',
    screenshot: '#10B981',
    website: '#D946EF',
    api: '#FACC15',
    custom: '#9CA3AF',
  };
  return colorMap[source.toLowerCase()] || '#6B7280';
};

export default function GenerationsByCard({
  data,
  loading = false,
  error = null,
}: GenerationsByCardProps) {
  // Transform API data to chart format
  const chartData = data.map((item) => ({
    name: item.source.charAt(0).toUpperCase() + item.source.slice(1),
    value: item.count,
    percentage: item.percentage,
    color: getSourceColor(item.source),
  }));

  if (loading) {
    return (
      <Card className="rounded-xl shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Generations by</CardTitle>
          <CardDescription>AI Generation by Tools</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-between gap-4 py-2">
          <div className="h-32 w-32 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-violet-600"></div>
          </div>
          <div className="space-y-2 text-sm">
            <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
            <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
            <div className="h-4 bg-gray-200 rounded animate-pulse"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="rounded-xl shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Generations by</CardTitle>
          <CardDescription>AI Generation by Tools</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-between gap-4 py-2">
          <div className="h-32 w-32 flex items-center justify-center">
            <div className="text-center">
              <div className="text-red-500 text-sm">Error</div>
              <div className="text-gray-400 text-xs mt-1">Failed to load</div>
            </div>
          </div>
          <div className="space-y-2 text-sm">
            <div className="text-red-500 text-xs">{error}</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (data.length === 0) {
    return (
      <Card className="rounded-xl shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">Generations by</CardTitle>
          <CardDescription>AI Generation by Tools</CardDescription>
        </CardHeader>
        <CardContent className="flex items-center justify-between gap-4 py-2">
          <div className="h-32 w-32 flex items-center justify-center">
            <div className="text-center">
              <div className="text-gray-400 text-sm">No data</div>
              <div className="text-gray-400 text-xs mt-1">available</div>
            </div>
          </div>
          <div className="space-y-2 text-sm">
            <div className="text-gray-400 text-xs">No sources found</div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-xl shadow-sm">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">Generations by</CardTitle>
        <CardDescription>AI Generation by Tools</CardDescription>
      </CardHeader>
      <CardContent className="flex items-center justify-between gap-4 py-2">
        <div className="h-32 w-32 flex items-center justify-center">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={chartData}
                cx="50%"
                cy="50%"
                innerRadius={25}
                outerRadius={45}
                dataKey="value"
                strokeWidth={0}
              >
                {chartData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                formatter={(value: number, name: string, entry: any) => [
                  `${value} (${entry.payload.percentage}%)`,
                  name,
                ]}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="space-y-2 text-sm">
          {chartData.map((item) => (
            <div key={item.name} className="flex items-center gap-2">
              <span
                className="h-3 w-3 rounded-full"
                style={{ backgroundColor: item.color }}
              />
              <span
                className={`${
                  item.name.toLowerCase() === 'figma'
                    ? 'text-[#8B5CF6] font-medium'
                    : 'text-muted-foreground'
                }`}
              >
                {item.name}
              </span>
              <span className="text-xs text-gray-400 ml-auto">
                {item.percentage}%
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
