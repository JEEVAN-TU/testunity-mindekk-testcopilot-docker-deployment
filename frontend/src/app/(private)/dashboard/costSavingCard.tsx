'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

type CostSavingData = {
  date?: string;
  month?: string;
  hour?: string;
  aiGeneratedTestCases: number;
  manualTestCases: number;
  savings: number;
  manualCost: number;
};

interface CostSavingCardProps {
  data?: CostSavingData[];
  currency?: string;
  loading?: boolean;
  error?: string | null;
}

interface TooltipProps {
  active?: boolean;
  payload?: Array<{
    value: number;
    dataKey: string;
    name: string;
    color: string;
    payload: CostSavingData;
  }>;
  label?: string;
}

const CustomTooltip = ({ active, payload }: TooltipProps) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;

    // Get the date value from any of the possible fields
    const getDateValue = (item: CostSavingData): string => {
      return item.date || item.month || item.hour || 'N/A';
    };

    // Safely format date for tooltip
    const formatTooltipDate = (dateValue: string): string => {
      if (!dateValue || dateValue === 'N/A') return 'N/A';

      // If it's already a formatted month name (like "Jan"), return as is
      if (dateValue.length <= 4 && /^[A-Za-z]+$/.test(dateValue)) {
        return dateValue;
      }

      const date = new Date(dateValue);
      if (isNaN(date.getTime())) {
        // Try alternative parsing
        const parsed = Date.parse(dateValue);
        if (!isNaN(parsed)) {
          return new Date(parsed).toLocaleDateString();
        }
        return dateValue; // Fallback to original string
      }
      return date.toLocaleDateString();
    };

    return (
      <div className="rounded-md bg-black px-3 py-2 text-white text-xs shadow">
        <p className="font-medium">{formatTooltipDate(getDateValue(data))}</p>
        <p>Manual Cost: {data.manualCost}</p>
        <p>Savings: {data.savings}</p>
      </div>
    );
  }
  return null;
};

export default function CostSavingCard({
  data = [],
  currency = 'INR',
  loading = false,
  error = null,
}: CostSavingCardProps) {
  // Helper function to get date value from item (handles date, month, hour fields)
  const getDateValue = (item: CostSavingData): string => {
    return item.date || item.month || item.hour || '';
  };

  // Helper function to format date safely
  const formatDate = (dateValue: string): string => {
    if (!dateValue) return '';

    // If it's already a formatted month name (like "Jan", "Feb"), return as is
    if (dateValue.length <= 4 && /^[A-Za-z]+$/.test(dateValue)) {
      return dateValue;
    }

    // Try parsing as a date
    const date = new Date(dateValue);

    // Check if date is valid
    if (isNaN(date.getTime())) {
      // Try to parse common date formats
      const parsedDate = Date.parse(dateValue);
      if (!isNaN(parsedDate)) {
        const validDate = new Date(parsedDate);
        return validDate.toLocaleDateString('en-US', {
          month: 'short',
          day: 'numeric',
        });
      }
      // If still invalid, return empty string
      return '';
    }

    // Format valid date
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  // Transform data for chart display
  const transformedData = data.map((item) => {
    const dateValue = getDateValue(item);
    const formattedDate = formatDate(dateValue);
    return {
      ...item,
      displayDate: formattedDate || dateValue || 'N/A', // Fallback to original if formatting fails
    };
  });
  // Don't filter out items - keep all data points even if they have zero values
  // This ensures all months are displayed on the X-axis

  // Calculate total savings
  const totalSavings = data.reduce((sum, item) => sum + item.savings, 0);

  if (error) {
    return (
      <Card className="rounded-xl shadow-sm">
        <CardContent className="p-4 h-full flex flex-col items-center justify-center min-h-[280px]">
          <div className="text-center">
            <p className="text-sm text-red-600 mb-2">Error loading cost data</p>
            <p className="text-xs text-gray-500">{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return (
      <Card className="rounded-xl shadow-sm">
        <CardHeader className="pb-2">
          <div className="w-24 h-6 bg-gray-200 rounded animate-pulse mb-2"></div>
          <div className="w-48 h-4 bg-gray-200 rounded animate-pulse"></div>
        </CardHeader>
        <CardContent>
          <div className="h-36 w-full">
            {/* Loading chart skeleton */}
            <div className="w-full h-full bg-gray-100 rounded animate-pulse relative">
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-6 h-6 border-2 border-gray-200 border-t-green-600 rounded-full animate-spin"></div>
              </div>
              {/* Skeleton lines */}
              <svg className="w-full h-full opacity-20">
                <path
                  d="M 20 120 Q 60 100 100 80 T 180 60 T 260 70 T 340 50"
                  stroke="#3B82F6"
                  strokeWidth="2"
                  fill="none"
                  className="animate-pulse"
                />
                <path
                  d="M 20 100 Q 60 80 100 60 T 180 40 T 260 50 T 340 30"
                  stroke="#10B981"
                  strokeWidth="2"
                  fill="none"
                  className="animate-pulse"
                />
              </svg>
            </div>
          </div>
          <div className="mt-4 flex items-center gap-4 text-sm">
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-gray-200 animate-pulse" />
              <div className="w-20 h-4 bg-gray-200 rounded animate-pulse"></div>
            </div>
            <div className="flex items-center gap-2">
              <div className="h-2 w-2 rounded-full bg-gray-200 animate-pulse" />
              <div className="w-16 h-4 bg-gray-200 rounded animate-pulse"></div>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-xl shadow-sm transition-all duration-300 ease-in-out">
      <CardHeader className="pb-2">
        <CardTitle className="text-lg">Cost Saving</CardTitle>
        <CardDescription>
          Financial savings achieved by reducing manual testing efforts
        </CardDescription>
        {totalSavings > 0 && (
          <div className="text-sm text-green-600 font-medium">
            Total Saved: {currency} {totalSavings.toLocaleString()}
          </div>
        )}
      </CardHeader>
      <CardContent className="animate-in fade-in duration-500 overflow-visible">
        <div className="h-44 w-full pb-2 overflow-visible">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={transformedData}
              margin={{ bottom: 40, top: 5, right: 15, left: 10 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#f3f4f6"
              />
              <XAxis
                dataKey="displayDate"
                fontSize={11}
                tickLine={false}
                axisLine={false}
                interval={0}
                minTickGap={3}
                height={50}
              />
              <YAxis hide />
              <Tooltip content={<CustomTooltip />} />
              <Line
                type="monotone"
                dataKey="manualCost"
                stroke="#3B82F6"
                strokeWidth={2.5}
                dot={false}
                className="transition-all duration-300"
              />
              <Line
                type="monotone"
                dataKey="savings"
                stroke="#10B981"
                strokeWidth={2.5}
                dot={false}
                className="transition-all duration-300"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-4 flex items-center gap-4 text-sm">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-blue-500" />
            <span className="text-blue-500 font-medium">Manual Cost</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-green-500" />
            <span className="text-green-600 font-medium">Savings</span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
