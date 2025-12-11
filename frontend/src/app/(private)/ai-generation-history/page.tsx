'use client';

import { useState, useEffect, useCallback } from 'react';
import { openApiRequest } from '@/utils/api-resolver/api';
import { getCurrentProjectId } from '@/utils/userUtils';
import {
  ArrowLeft,
  Calendar,
  Sparkles,
  Clock,
  TrendingUp,
  Filter,
  Eye,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useRouter } from 'next/navigation';

interface AIGenerationRecord {
  _id: string;
  generationType: 'text' | 'screenshot' | 'figma' | 'jira';
  testCasesGenerated: number;
  aiConfig: {
    llmModel: string;
    detailLevel: string;
    testCaseTypes: string[];
    autoReview: boolean;
    checkerModel?: string;
  };
  context?: string;
  requirements?: string;
  generatedAt: string;
  processingTime?: number;
  testCaseIds?: string[];
}

interface HistoryStats {
  totalGenerations: number;
  totalTestCases: number;
  avgTestCasesPerGeneration: number;
  avgProcessingTime: number;
}

export default function AIGenerationHistoryPage() {
  const router = useRouter();
  const [history, setHistory] = useState<AIGenerationRecord[]>([]);
  const [stats, setStats] = useState<HistoryStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [filterType, setFilterType] = useState<string>('all');
  const [dateRange, setDateRange] = useState<string>('30'); // days

  const fetchHistory = useCallback(async () => {
    const projectId = getCurrentProjectId();
    if (!projectId) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - parseInt(dateRange));

      const params = new URLSearchParams({
        limit: '100',
        skip: '0',
      });

      if (filterType !== 'all') {
        params.append('generationType', filterType);
      }
      params.append('startDate', startDate.toISOString());

      const response = await openApiRequest<{
        success: boolean;
        data: {
          history: AIGenerationRecord[];
          stats: HistoryStats;
        };
      }>({
        method: 'get',
        url: `api/v1/ai-history/project/${projectId}/history?${params.toString()}`,
      });

      if (response?.status === 200 && response.data.success) {
        setHistory(response.data.data.history);
        setStats(response.data.data.stats);
      }
    } catch (error) {
      console.error('Error fetching AI history:', error);
    } finally {
      setIsLoading(false);
    }
  }, [filterType, dateRange]);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const getTypeColor = (type: string) => {
    const colors = {
      text: 'bg-purple-100 text-purple-700',
      screenshot: 'bg-blue-100 text-blue-700',
      figma: 'bg-green-100 text-green-700',
      jira: 'bg-orange-100 text-orange-700',
    };
    return colors[type as keyof typeof colors] || 'bg-gray-100 text-gray-700';
  };

  const getTypeIcon = (type: string) => {
    const icons = {
      text: '📝',
      screenshot: '📸',
      figma: '🎨',
      jira: '🎯',
    };
    return icons[type as keyof typeof icons] || '✨';
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(date);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-purple-50 via-white to-indigo-50">
      {/* Header */}
      <div className="border-b bg-white shadow-sm">
        <div className="mx-auto max-w-7xl px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Button
                variant="outline"
                onClick={() => router.back()}
                className="gap-2"
              >
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gradient-to-br from-purple-600 to-indigo-600 rounded-lg">
                  <Sparkles className="h-6 w-6 text-white" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">
                    AI Generation History
                  </h1>
                  <p className="text-sm text-gray-600">
                    Track all AI-powered test case generations
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="mx-auto max-w-7xl px-4 py-8">
        {/* Filters */}
        <Card className="p-6 mb-6 bg-white">
          <div className="flex flex-wrap gap-4 items-center">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-500" />
              <label className="text-sm font-medium text-gray-700">Type:</label>
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white"
              >
                <option value="all">All Types</option>
                <option value="text">Text</option>
                <option value="screenshot">Screenshot</option>
                <option value="figma">Figma</option>
                <option value="jira">Jira</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-gray-500" />
              <label className="text-sm font-medium text-gray-700">
                Period:
              </label>
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500 bg-white"
              >
                <option value="7">Last 7 days</option>
                <option value="30">Last 30 days</option>
                <option value="90">Last 90 days</option>
                <option value="365">Last year</option>
              </select>
            </div>
          </div>
        </Card>

        {/* Statistics */}
        {stats && !isLoading && (
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
            <Card className="p-6 bg-gradient-to-br from-purple-50 to-purple-100 border-purple-200">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-purple-600 rounded-lg">
                  <Sparkles className="h-5 w-5 text-white" />
                </div>
                <span className="text-sm font-medium text-purple-700">
                  Total Generations
                </span>
              </div>
              <p className="text-3xl font-bold text-purple-900">
                {stats.totalGenerations}
              </p>
            </Card>

            <Card className="p-6 bg-gradient-to-br from-blue-50 to-blue-100 border-blue-200">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-blue-600 rounded-lg">
                  <TrendingUp className="h-5 w-5 text-white" />
                </div>
                <span className="text-sm font-medium text-blue-700">
                  Test Cases Generated
                </span>
              </div>
              <p className="text-3xl font-bold text-blue-900">
                {stats.totalTestCases}
              </p>
            </Card>

            <Card className="p-6 bg-gradient-to-br from-green-50 to-green-100 border-green-200">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-green-600 rounded-lg">
                  <TrendingUp className="h-5 w-5 text-white" />
                </div>
                <span className="text-sm font-medium text-green-700">
                  Avg per Generation
                </span>
              </div>
              <p className="text-3xl font-bold text-green-900">
                {stats.avgTestCasesPerGeneration.toFixed(1)}
              </p>
            </Card>

            <Card className="p-6 bg-gradient-to-br from-orange-50 to-orange-100 border-orange-200">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-orange-600 rounded-lg">
                  <Clock className="h-5 w-5 text-white" />
                </div>
                <span className="text-sm font-medium text-orange-700">
                  Avg Processing Time
                </span>
              </div>
              <p className="text-3xl font-bold text-orange-900">
                {stats.avgProcessingTime.toFixed(1)}s
              </p>
            </Card>
          </div>
        )}

        {/* History Table */}
        <Card className="bg-white overflow-hidden">
          {isLoading ? (
            <div className="text-center py-24 text-gray-500">
              <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-purple-600 mx-auto mb-4"></div>
              <p className="text-lg">Loading history...</p>
            </div>
          ) : history.length === 0 ? (
            <div className="text-center py-24 text-gray-500">
              <Sparkles className="h-16 w-16 mx-auto mb-4 text-gray-400" />
              <p className="text-lg font-medium">No AI generations found</p>
              <p className="text-sm mt-2">
                Start generating test cases with AI to see history here
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Date & Time
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Type
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Model
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Detail Level
                    </th>
                    <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                      Test Cases
                    </th>
                    <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">
                      Types Focus
                    </th>
                    <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                      Auto-Review
                    </th>
                    <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                      Time
                    </th>
                    <th className="px-6 py-4 text-center text-sm font-semibold text-gray-700">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {history.map((record) => (
                    <tr
                      key={record._id}
                      className="hover:bg-gray-50 transition-colors"
                    >
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {formatDate(record.generatedAt)}
                      </td>
                      <td className="px-6 py-4">
                        <span
                          className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${getTypeColor(
                            record.generationType
                          )}`}
                        >
                          <span>{getTypeIcon(record.generationType)}</span>
                          {record.generationType.charAt(0).toUpperCase() +
                            record.generationType.slice(1)}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-700 font-mono">
                        {record.aiConfig.llmModel}
                      </td>
                      <td className="px-6 py-4">
                        <span className="px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm font-medium">
                          {record.aiConfig.detailLevel}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-center">
                        <span className="inline-flex items-center justify-center h-9 w-9 bg-purple-100 text-purple-700 rounded-full font-semibold text-sm">
                          {record.testCasesGenerated}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1">
                          {record.aiConfig.testCaseTypes
                            .slice(0, 3)
                            .map((type) => (
                              <span
                                key={type}
                                className="px-2 py-1 bg-blue-50 text-blue-600 rounded text-xs font-medium"
                              >
                                {type}
                              </span>
                            ))}
                          {record.aiConfig.testCaseTypes.length > 3 && (
                            <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded text-xs font-medium">
                              +{record.aiConfig.testCaseTypes.length - 3}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4 text-center">
                        {record.aiConfig.autoReview ? (
                          <span className="inline-flex items-center px-2 py-1 bg-green-50 text-green-700 rounded text-sm font-medium">
                            ✓ Yes
                          </span>
                        ) : (
                          <span className="text-gray-400 text-sm">—</span>
                        )}
                      </td>
                      <td className="px-6 py-4 text-center text-sm text-gray-600 font-medium">
                        {record.processingTime
                          ? `${record.processingTime.toFixed(1)}s`
                          : '—'}
                      </td>
                      <td className="px-6 py-4 text-center">
                        {record.testCaseIds && record.testCaseIds.length > 0 ? (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              // Store test case IDs in sessionStorage and navigate
                              sessionStorage.setItem(
                                'viewTestCaseIds',
                                JSON.stringify(record.testCaseIds)
                              );
                              sessionStorage.setItem(
                                'viewGenerationType',
                                record.generationType
                              );
                              router.push('/all-test-cases?view=generated');
                            }}
                            className="gap-2"
                          >
                            <Eye className="h-4 w-4" />
                            View
                          </Button>
                        ) : (
                          <span className="text-gray-400 text-sm">—</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
