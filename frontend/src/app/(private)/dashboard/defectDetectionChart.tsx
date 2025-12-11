'use client';

import { Card, CardContent } from '@/components/ui/card';
import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import {
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
} from 'recharts';

interface DefectPercentageData {
  projectId: string;
  testCaseCount: number;
  defectCount: number;
  defectPercentage: number;
  percentChange: number;
}

interface DefectDetectionChartProps {
  data: DefectPercentageData | null;
  loading?: boolean;
  error?: string | null;
}

const gradientId = 'progress-gradient';

const DefectDetectionChart = ({
  data,
  loading = false,
  error = null,
}: DefectDetectionChartProps) => {
  const percentage = data?.defectPercentage || 0;
  const percentChange = data?.percentChange || 0;

  const chartData = [
    {
      name: 'Progress',
      value: percentage,
      fill: `url(#${gradientId})`,
    },
  ];

  if (loading) {
    return (
      <Card className="w-full max-w-sm rounded-xl shadow-sm">
        <CardContent className="p-6">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-lg font-semibold text-black">Decision</h3>
              <p className="text-gray-500 text-sm mt-1">
                Defect Detection Effectiveness
              </p>
            </div>
            <div className="text-gray-400 cursor-pointer">&#8942;</div>
          </div>

          <div className="h-32 mt-4 -mb-4 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-violet-600"></div>
          </div>

          <div className="flex flex-col items-center mt-2">
            <div className="h-6 w-12 bg-gray-200 rounded animate-pulse"></div>
            <div className="h-4 w-16 bg-gray-200 rounded animate-pulse mt-1"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="w-full max-w-sm rounded-xl shadow-sm">
        <CardContent className="p-6">
          <div className="flex justify-between items-start">
            <div>
              <h3 className="text-lg font-semibold text-black">Decision</h3>
              <p className="text-gray-500 text-sm mt-1">
                Defect Detection Effectiveness
              </p>
            </div>
            <div className="text-gray-400 cursor-pointer">&#8942;</div>
          </div>

          <div className="h-32 mt-4 -mb-4 flex items-center justify-center">
            <div className="text-center">
              <div className="text-red-500 text-sm">Error</div>
              <div className="text-gray-400 text-xs mt-1">Failed to load</div>
            </div>
          </div>

          <div className="flex flex-col items-center mt-2">
            <span className="text-red-500 text-xs">{error}</span>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full max-w-sm rounded-xl shadow-sm">
      <CardContent className="p-6">
        <div className="flex justify-between items-start">
          <div>
            <h3 className="text-lg font-semibold text-black">Decision</h3>
            <p className="text-gray-500 text-sm mt-1">
              Defect Detection Effectiveness
            </p>
          </div>
          <div className="text-gray-400 cursor-pointer">&#8942;</div>
        </div>

        <div className="h-32 mt-4 -mb-4">
          <ResponsiveContainer width="100%" height="100%">
            <RadialBarChart
              cx="50%"
              cy="100%"
              innerRadius="80%"
              outerRadius="100%"
              barSize={20}
              data={chartData}
              startAngle={180}
              endAngle={0}
            >
              <defs>
                <linearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#6366F1" />
                  <stop offset="50%" stopColor="#C084FC" />
                  <stop offset="100%" stopColor="#F97316" />
                </linearGradient>
              </defs>
              <PolarAngleAxis
                type="number"
                domain={[0, 100]}
                angleAxisId={0}
                tick={false}
              />
              <RadialBar background dataKey="value" cornerRadius={10} />
            </RadialBarChart>
          </ResponsiveContainer>
        </div>

        <div className="flex flex-col items-center mt-2">
          <span className="text-xl font-semibold text-black">
            {percentage.toFixed(1)}%
          </span>
          <div
            className={`flex items-center gap-1 text-sm mt-1 ${
              percentChange >= 0 ? 'text-green-600' : 'text-red-600'
            }`}
          >
            {percentChange >= 0 ? (
              <ArrowUpRight className="w-4 h-4" />
            ) : (
              <ArrowDownRight className="w-4 h-4" />
            )}
            <span>{Math.abs(percentChange).toFixed(1)}%</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default DefectDetectionChart;
