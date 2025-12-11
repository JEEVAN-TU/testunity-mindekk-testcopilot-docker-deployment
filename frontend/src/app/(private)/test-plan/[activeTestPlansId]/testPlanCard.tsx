'use client';

import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { formatDateToReadable } from '@/lib/formatDateToReadable';
import { closeApiRequest } from '@/utils/api-resolver/api';
import { useCallback, useEffect, useState } from 'react';
import { getRemainingDays } from '../helper';
import { TestPlanItem } from '../testPlanTypes';
import { FileIcon, Download } from 'lucide-react';

interface TestPlanProgressData {
  progress: number;
  completedRuns: number;
  totalTestRuns: number;
}

export default function TestPlanCard({ testPlan }: { testPlan: TestPlanItem }) {
  // Progress state
  const [progressData, setProgressData] = useState<TestPlanProgressData>({
    progress: 0,
    completedRuns: 0,
    totalTestRuns: 0,
  });
  const [loadingProgress, setLoadingProgress] = useState(true);

  // Fetch test plan progress
  const fetchTestPlanProgress = useCallback(async () => {
    if (!testPlan?.testPlanId) return;

    setLoadingProgress(true);
    try {
      const response = await closeApiRequest<TestPlanProgressData>({
        method: 'get',
        url: `/api/v1/testPlan/getTestPlanProgress/${testPlan._id}`,
        headers: { 'Content-Type': 'application/json' },
      });
      setProgressData(response);
    } catch (e) {
      console.error('Failed to fetch test plan progress:', e);
      // Keep default progress data on error
    } finally {
      setLoadingProgress(false);
    }
  }, [testPlan._id, testPlan?.testPlanId]);

  // Fetch progress on component mount
  useEffect(() => {
    fetchTestPlanProgress();
  }, [fetchTestPlanProgress]);

  const getTagColor = (index: number) => {
    const colorPairs = [
      { bg: 'bg-blue-100', text: 'text-blue-700' },
      { bg: 'bg-green-100', text: 'text-green-700' },
      { bg: 'bg-purple-100', text: 'text-purple-700' },
      { bg: 'bg-pink-100', text: 'text-pink-700' },
      { bg: 'bg-yellow-100', text: 'text-yellow-700' },
      { bg: 'bg-red-100', text: 'text-red-700' },
      { bg: 'bg-indigo-100', text: 'text-indigo-700' },
      { bg: 'bg-teal-100', text: 'text-teal-700' },
      { bg: 'bg-orange-100', text: 'text-orange-700' },
      { bg: 'bg-cyan-100', text: 'text-cyan-700' },
    ];

    const colorIndex = index % colorPairs.length;
    return colorPairs[colorIndex];
  };

  return (
    <div className="h-auto w-auto bg-white">
      {/* Header */}
      <div className="flex h-[46px] items-center gap-3 border-b pt-2 pr-6 pb-2 pl-6">
        <div className="text-muted-foreground text-sm">
          {formatDateToReadable(testPlan?.startDate)} -{' '}
          {formatDateToReadable(testPlan?.endDate)}
        </div>
        <Badge
          className={`${
            getRemainingDays(testPlan.startDate, testPlan.endDate) < 0
              ? 'bg-red-100 text-red-700'
              : 'bg-green-100 text-purple-700'
          }`}
        >
          {getRemainingDays(testPlan.startDate, testPlan.endDate) < 0
            ? `overdue ${Math.abs(getRemainingDays(testPlan.startDate, testPlan.endDate))} days`
            : `${getRemainingDays(testPlan.startDate, testPlan.endDate)} days left`}
        </Badge>
      </div>

      {/* Content */}
      <div className="space-y-0">
        <div className="space-y-0 px-5 pt-0">
          <div className="mt-0 grid h-[32px] grid-cols-[120px_1fr] items-center pt-0 text-sm">
            <div className="font-body text-muted-foreground text-xs leading-tight font-semibold tracking-normal">
              ID
            </div>
            <div className="font-body text-sm leading-normal font-normal tracking-normal">
              {testPlan?.testPlanId}
            </div>
          </div>
          {/* Section: Title */}
          <div className="grid h-[32px] grid-cols-[120px_1fr] items-center text-sm">
            <div className="font-body text-muted-foreground text-xs leading-tight font-semibold tracking-normal">
              Title
            </div>
            <div className="font-body text-sm leading-normal font-normal tracking-normal">
              {testPlan?.title}
            </div>
          </div>
          {/* Section: Description */}
          <div className="grid h-[32px] grid-cols-[120px_1fr] items-center text-sm">
            <div className="font-body text-muted-foreground text-xs leading-tight font-semibold tracking-normal">
              Description
            </div>
            <div className="font-body truncate text-sm leading-normal font-normal tracking-normal">
              {testPlan?.description}
            </div>
          </div>
          {/* Section: Owner */}
          <div className="grid h-[32px] grid-cols-[120px_1fr] items-center text-sm">
            <div className="font-body text-muted-foreground text-xs leading-tight font-semibold tracking-normal">
              Owner
            </div>
            <div className="font-body text-sm leading-normal font-normal tracking-normal">
              {testPlan?.createdBy?.name}
            </div>
          </div>
          {/* Section: Tags */}
          <div className="grid h-[32px] grid-cols-[120px_1fr] items-center text-sm">
            <div className="font-body text-muted-foreground text-xs leading-tight font-semibold tracking-normal">
              Tags
            </div>
            <div className="flex gap-2 overflow-hidden">
              {testPlan?.tags?.length > 0 &&
                testPlan?.tags.map((tag, index) => {
                  const { bg, text } = getTagColor(index);
                  return (
                    <Badge
                      key={tag}
                      variant="outline"
                      className={`${bg} ${text}`}
                    >
                      {tag}
                    </Badge>
                  );
                })}
            </div>
          </div>
        </div>
        {/* Section: Progress */}
        <div className="mt-2 border-t border-b border-gray-300 px-6 py-4">
          <div className="text-muted-foreground flex items-center text-sm">
            <span className="font-body mr-2 text-xs leading-tight font-semibold tracking-normal">
              In Progress
            </span>
            <Progress
              value={progressData.progress}
              className="mx-2 h-2 flex-1 bg-gray-200 [&>div]:bg-[#7F56D9] transition-all duration-300 ease-in-out"
            />
            <span className="font-body ml-2 align-middle text-sm leading-snug font-medium tracking-normal">
              {loadingProgress ? (
                <span className="text-gray-400">Loading...</span>
              ) : (
                <>
                  {progressData.progress}% ({progressData.completedRuns}/
                  {progressData.totalTestRuns})
                </>
              )}
            </span>
          </div>
          {/* Section: Attachments */}
          {testPlan?.attachments?.length > 0 && (
            <div className="mt-4 border-t border-gray-200 pt-4">
              <div className="mb-2 font-body text-muted-foreground text-xs leading-tight font-semibold tracking-normal">
                Attachments
              </div>
              <div className="space-y-2">
                {testPlan.attachments.map((attachment, index) => {
                  const fileName = attachment.split('/').pop() || 'Attachment';
                  return (
                    <div
                      key={`attachment-${index}`}
                      className="flex items-center justify-between rounded-md border p-2 hover:bg-gray-50"
                    >
                      <div className="flex items-center gap-2">
                        <FileIcon className="h-4 w-4 text-gray-500" />
                        <span className="text-sm">{fileName}</span>
                      </div>
                      <a
                        href={attachment}
                        target="_blank"
                        rel="noopener noreferrer"
                        download
                        className="text-muted-foreground hover:text-primary"
                      >
                        <Download className="h-4 w-4" />
                      </a>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
