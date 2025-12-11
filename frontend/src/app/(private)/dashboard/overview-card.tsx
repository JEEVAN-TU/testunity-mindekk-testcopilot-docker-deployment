'use client';

import { Card, CardContent } from '@/components/ui/card';
import { TrendingUp } from 'lucide-react';
import React from 'react';

interface OverviewCardProps {
  total: number;
  passed: number;
  failed: number;
  blocked: number;
  growthPercentage: number;
  loading?: boolean;
  error?: string | null;
}

const OverviewCard: React.FC<OverviewCardProps> = ({
  total,
  passed,
  failed,
  blocked,
  growthPercentage,
  loading = false,
  error = null,
}) => {
  const getBarWidth = (count: number) =>
    `${total > 0 ? (count / total) * 100 : 0}%`;

  if (error) {
    return (
      <Card className="rounded-2xl shadow-sm h-[254px] overflow-hidden">
        <CardContent className="px-3 py-3 h-full flex flex-col items-center justify-center">
          <div className="text-center">
            <p className="text-sm text-red-600 mb-2">Error loading data</p>
            <p className="text-xs text-gray-500">{error}</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return (
      <Card className="rounded-2xl shadow-sm h-[254px] overflow-hidden">
        <CardContent className="px-3 py-3 h-full flex flex-col">
          <div className="mb-3">
            <div className="w-20 h-6 bg-gray-200 rounded animate-pulse mb-2"></div>
            <div className="flex items-center justify-between mb-1.5">
              <div className="w-24 h-3 bg-gray-200 rounded animate-pulse"></div>
              <div className="flex items-center">
                <TrendingUp className="w-3 h-3 mr-0.5 text-gray-300" />
                <div className="w-8 h-3 bg-gray-200 rounded animate-pulse"></div>
              </div>
            </div>
            <div className="w-16 h-7 bg-gray-200 rounded animate-pulse"></div>
          </div>

          <div className="space-y-3 flex-grow">
            {/* Loading Passed Test Cases */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <div className="w-28 h-3 bg-gray-200 rounded animate-pulse"></div>
                <div className="w-6 h-3 bg-gray-200 rounded animate-pulse"></div>
              </div>
              <div className="w-full h-2 bg-gray-200 rounded-full">
                <div className="h-full bg-gray-300 rounded-full animate-pulse w-3/4"></div>
              </div>
            </div>

            {/* Loading Failed Test Cases */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <div className="w-28 h-3 bg-gray-200 rounded animate-pulse"></div>
                <div className="w-6 h-3 bg-gray-200 rounded animate-pulse"></div>
              </div>
              <div className="w-full h-2 bg-gray-200 rounded-full">
                <div className="h-full bg-gray-300 rounded-full animate-pulse w-1/4"></div>
              </div>
            </div>

            {/* Loading Blocked Test Cases */}
            <div>
              <div className="flex justify-between items-center mb-1">
                <div className="w-28 h-3 bg-gray-200 rounded animate-pulse"></div>
                <div className="w-6 h-3 bg-gray-200 rounded animate-pulse"></div>
              </div>
              <div className="w-full h-2 bg-gray-200 rounded-full">
                <div className="h-full bg-gray-300 rounded-full animate-pulse w-1/2"></div>
              </div>
            </div>
          </div>

          {/* Loading indicator */}
          <div className="flex justify-center mt-4">
            <div className="w-5 h-5 border-2 border-gray-200 border-t-blue-600 rounded-full animate-spin"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-2xl shadow-sm h-[254px] overflow-hidden transition-all duration-300 ease-in-out">
      <CardContent className="px-3 py-3 h-full flex flex-col animate-in fade-in duration-500">
        <div className="mb-3">
          <h2 className="text-lg font-semibold text-gray-900 leading-tight mb-2">
            Overview
          </h2>
          <div className="flex items-center justify-between mb-1.5">
            <p className="text-xs text-gray-600">Total Test Cases</p>
            <div className="flex items-center text-green-600 text-xs font-medium">
              <TrendingUp className="w-3 h-3 mr-0.5" />
              {growthPercentage}%
            </div>
          </div>
          <span className="text-xl font-bold text-gray-900">
            {total.toLocaleString()}
          </span>
        </div>

        <div className="space-y-3 flex-grow">
          {/* Passed Test Cases */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <p className="text-xs text-gray-700">Passed Test Cases</p>
              <p className="text-xs text-gray-700">{passed}</p>
            </div>
            <div className="w-full h-2 bg-gray-200 rounded-full">
              <div
                className="h-full bg-green-500 rounded-full transition-all duration-500 ease-out"
                style={{ inlineSize: getBarWidth(passed) }}
              ></div>
            </div>
          </div>

          {/* Failed Test Cases */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <p className="text-xs text-gray-700">Failed Test Cases</p>
              <p className="text-xs text-gray-700">{failed}</p>
            </div>
            <div className="w-full h-2 bg-gray-200 rounded-full">
              <div
                className="h-full bg-red-500 rounded-full transition-all duration-500 ease-out"
                style={{ inlineSize: getBarWidth(failed) }}
              ></div>
            </div>
          </div>

          {/* Blocked Test Cases */}
          <div>
            <div className="flex justify-between items-center mb-1">
              <p className="text-xs text-gray-700">Blocked Test Cases</p>
              <p className="text-xs text-gray-700">{blocked}</p>
            </div>
            <div className="w-full h-2 bg-gray-200 rounded-full">
              <div
                className="h-full bg-orange-400 rounded-full transition-all duration-500 ease-out"
                style={{ inlineSize: getBarWidth(blocked) }}
              ></div>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default OverviewCard;
