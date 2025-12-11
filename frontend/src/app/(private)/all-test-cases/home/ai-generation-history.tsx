'use client';

import { useState, useEffect, useCallback } from 'react';
import { openApiRequest } from '@/utils/api-resolver/api';
import { getCurrentProjectId } from '@/utils/userUtils';
import {
  ChevronDown,
  ChevronUp,
  Calendar,
  Sparkles,
  Clock,
  TrendingUp,
  Filter,
} from 'lucide-react';
import { Card } from '@/components/ui/card';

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
}

interface HistoryStats {
  totalGenerations: number;
  totalTestCases: number;
  avgTestCasesPerGeneration: number;
  avgProcessingTime: number;
}

const AIGenerationHistory = () => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [history, setHistory] = useState<AIGenerationRecord[]>([]);
  const [stats, setStats] = useState<HistoryStats | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [filterType, setFilterType] = useState<string>('all');
  const [dateRange, setDateRange] = useState<string>('30'); // days

  const fetchHistory = useCallback(async () => {
    const projectId = getCurrentProjectId();
    if (!projectId) return;

    setIsLoading(true);
    try {
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - parseInt(dateRange));

      const params = new URLSearchParams({
        limit: '50',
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
    if (isExpanded) {
      fetchHistory();
    }
  }, [isExpanded, fetchHistory]);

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
    <div className="mb-6">
      <Card className="overflow-hidden border-purple-200 shadow-sm">
        {/* Header */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="w-full px-6 py-4 flex items-center justify-between bg-gradient-to-r from-purple-50 to-indigo-50 hover:from-purple-100 hover:to-indigo-100 transition-colors"
        >
          <div className="flex items-center gap-3">
            <div className="p-2 bg-purple-600 rounded-lg">
              <Sparkles className="h-5 w-5 text-white" />
            </div>
            <div className="text-left">
              <h3 className="text-lg font-semibold text-gray-900">
                AI Generation History
              </h3>
              <p className="text-sm text-gray-600">
                Track when AI was used to generate test cases
              </p>
            </div>
          </div>
          {isExpanded ? (
            <ChevronUp className="h-5 w-5 text-gray-600" />
          ) : (
            <ChevronDown className="h-5 w-5 text-gray-600" />
          )}
        </button>

        {/* Content */}
        {isExpanded && (
          <div className="p-6 bg-white">
            {/* Filters */}
            <div className="mb-6 flex flex-wrap gap-4">
              <div className="flex items-center gap-2">
                <Filter className="h-4 w-4 text-gray-500" />
                <select
                  value={filterType}
                  onChange={(e) => setFilterType(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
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
                <select
                  value={dateRange}
                  onChange={(e) => setDateRange(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
                >
                  <option value="7">Last 7 days</option>
                  <option value="30">Last 30 days</option>
                  <option value="90">Last 90 days</option>
                  <option value="365">Last year</option>
                </select>
              </div>
            </div>

            {/* Statistics */}
            {stats && (
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                <div className="bg-gradient-to-br from-purple-50 to-purple-100 p-4 rounded-lg border border-purple-200">
                  <div className="flex items-center gap-2 text-purple-700 mb-1">
                    <Sparkles className="h-4 w-4" />
                    <span className="text-xs font-medium">
                      Total Generations
                    </span>
                  </div>
                  <p className="text-2xl font-bold text-purple-900">
                    {stats.totalGenerations}
                  </p>
                </div>

                <div className="bg-gradient-to-br from-blue-50 to-blue-100 p-4 rounded-lg border border-blue-200">
                  <div className="flex items-center gap-2 text-blue-700 mb-1">
                    <TrendingUp className="h-4 w-4" />
                    <span className="text-xs font-medium">
                      Test Cases Generated
                    </span>
                  </div>
                  <p className="text-2xl font-bold text-blue-900">
                    {stats.totalTestCases}
                  </p>
                </div>

                <div className="bg-gradient-to-br from-green-50 to-green-100 p-4 rounded-lg border border-green-200">
                  <div className="flex items-center gap-2 text-green-700 mb-1">
                    <TrendingUp className="h-4 w-4" />
                    <span className="text-xs font-medium">
                      Avg per Generation
                    </span>
                  </div>
                  <p className="text-2xl font-bold text-green-900">
                    {stats.avgTestCasesPerGeneration.toFixed(1)}
                  </p>
                </div>

                <div className="bg-gradient-to-br from-orange-50 to-orange-100 p-4 rounded-lg border border-orange-200">
                  <div className="flex items-center gap-2 text-orange-700 mb-1">
                    <Clock className="h-4 w-4" />
                    <span className="text-xs font-medium">
                      Avg Processing Time
                    </span>
                  </div>
                  <p className="text-2xl font-bold text-orange-900">
                    {stats.avgProcessingTime.toFixed(1)}s
                  </p>
                </div>
              </div>
            )}

            {/* History Table */}
            {isLoading ? (
              <div className="text-center py-12 text-gray-500">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-600 mx-auto mb-4"></div>
                <p>Loading history...</p>
              </div>
            ) : history.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                <Sparkles className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                <p>No AI generations found</p>
                <p className="text-sm mt-2">
                  Start generating test cases with AI to see history here
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="px-4 py-3 text-left font-semibold text-gray-700">
                        Date & Time
                      </th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-700">
                        Type
                      </th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-700">
                        Model
                      </th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-700">
                        Detail Level
                      </th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-700">
                        Test Cases
                      </th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-700">
                        Types Focus
                      </th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-700">
                        Review
                      </th>
                      <th className="px-4 py-3 text-left font-semibold text-gray-700">
                        Time
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {history.map((record) => (
                      <tr key={record._id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-gray-900">
                          {formatDate(record.generatedAt)}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getTypeColor(
                              record.generationType
                            )}`}
                          >
                            <span>{getTypeIcon(record.generationType)}</span>
                            {record.generationType.charAt(0).toUpperCase() +
                              record.generationType.slice(1)}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-700 font-mono text-xs">
                          {record.aiConfig.llmModel}
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-1 bg-gray-100 text-gray-700 rounded text-xs">
                            {record.aiConfig.detailLevel}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-center">
                          <span className="inline-flex items-center justify-center h-7 w-7 bg-purple-100 text-purple-700 rounded-full font-semibold">
                            {record.testCasesGenerated}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap gap-1">
                            {record.aiConfig.testCaseTypes
                              .slice(0, 2)
                              .map((type) => (
                                <span
                                  key={type}
                                  className="px-2 py-0.5 bg-blue-50 text-blue-600 rounded text-xs"
                                >
                                  {type}
                                </span>
                              ))}
                            {record.aiConfig.testCaseTypes.length > 2 && (
                              <span className="px-2 py-0.5 bg-gray-100 text-gray-600 rounded text-xs">
                                +{record.aiConfig.testCaseTypes.length - 2}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {record.aiConfig.autoReview ? (
                            <span className="text-green-600 text-xs">
                              ✓ Yes
                            </span>
                          ) : (
                            <span className="text-gray-400 text-xs">—</span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-gray-600">
                          {record.processingTime
                            ? `${record.processingTime.toFixed(1)}s`
                            : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </Card>
    </div>
  );
};

export default AIGenerationHistory;
