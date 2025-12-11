/* eslint-disable @typescript-eslint/no-explicit-any */
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { useProjectMembers } from '@/hooks/useProjectMembers';
import { ChevronDown } from 'lucide-react';
import { Step } from '../testRunTypes';
import Image from 'next/image';

type Defect = {
  title?: string;
  actualResult?: string;
  severity?: string;
  assignee?: string | { name: string; _id: string };
  [key: string]: any;
};

type DefectDetailsProps = {
  defect?: {
    step: Step;
    defect: Defect;
    stepIndex: number;
    defectIndex: number;
    assignee?: string | { name: string; _id: string };
  };
};

export default function DefectDetails({ defect }: DefectDetailsProps = {}) {
  const { data: projectMembers } = useProjectMembers();
  return (
    <div className="space-y-3 max-w-[500px]">
      <div className="text-xs text-muted-foreground flex items-center gap-2">
        <span className="text-base">🚫</span>
        <div>
          <div className="text-sm font-semibold">Defect Details</div>
          <p className="text-xs">View and manage defect information</p>
        </div>
      </div>

      <div className="p-0 border-muted shadow-sm">
        <div className="p-2 space-y-3">
          <div className="flex justify-between items-center">
            <div className="text-xs font-semibold truncate max-w-[300px]">
              <span className="text-purple-600">
                D
                {defect?.defectIndex !== undefined
                  ? defect.defectIndex + 1
                  : ''}{' '}
                -{' '}
              </span>
              <span className="text-muted-foreground">
                {defect?.defect?.title || 'Defect Title'}
              </span>
              <span className="text-xs text-gray-400 ml-2">
                (Step{' '}
                {defect?.stepIndex !== undefined ? defect.stepIndex + 1 : '?'})
              </span>
            </div>
            <Button
              size="sm"
              variant="outline"
              className={`h-6 px-2 py-0 text-xs shrink-0 ${(() => {
                const currentDefect = defect?.defect;
                return currentDefect?.status === 'failed'
                  ? 'text-red-500 border-red-200 bg-red-50 hover:bg-red-100 hover:text-red-600'
                  : currentDefect?.status === 'blocked'
                    ? 'text-yellow-500 border-yellow-200 bg-yellow-50 hover:bg-yellow-100 hover:text-yellow-600'
                    : 'text-orange-500 border-orange-200 bg-orange-50 hover:bg-orange-100 hover:text-orange-600';
              })()}`}
            >
              {(() => {
                const currentDefect = defect?.defect;
                return currentDefect?.status
                  ? currentDefect.status.charAt(0).toUpperCase() +
                      currentDefect.status.slice(1)
                  : 'Open';
              })()}
              <ChevronDown className="ml-1 h-3 w-3" />
            </Button>
          </div>

          <Separator />

          <div className="space-y-2 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Status:</span>
              <Badge
                className={`text-[10px] px-2 py-0.5 ${(() => {
                  const currentDefect = defect?.defect;
                  return currentDefect?.status === 'failed'
                    ? 'bg-red-50 text-red-600 border border-red-200'
                    : currentDefect?.status === 'blocked'
                      ? 'bg-yellow-50 text-yellow-600 border border-yellow-200'
                      : 'bg-orange-50 text-orange-600 border border-orange-200';
                })()}`}
              >
                {(() => {
                  const currentDefect = defect?.defect;
                  return currentDefect?.status
                    ? currentDefect.status.charAt(0).toUpperCase() +
                        currentDefect.status.slice(1)
                    : 'Open';
                })()}
              </Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Milestone:</span>
              <span className="font-medium">
                {defect?.defect?.milestone || 'Release 1.0'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Time:</span>
              <span className="font-medium">
                {defect?.defect?.timeSpent || 'N/A'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Actual Result:</span>
              <span
                className="font-medium max-w-[250px] text-right truncate"
                title={defect?.defect?.actualResult || 'N/A'}
              >
                {defect?.defect?.actualResult || 'N/A'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Assignee:</span>
              <span className="font-medium">
                {(() => {
                  // Handle both nested defect.assignee and direct defect.assignee
                  const assignee = defect?.defect?.assignee || defect?.assignee;
                  if (!assignee) return 'Unassigned';

                  // If assignee is an object with name
                  if (typeof assignee === 'object' && assignee !== null) {
                    // Handle both { name } and { _id, name } formats
                    if ('name' in assignee) {
                      return assignee.name;
                    }
                    // Handle case where assignee is an object but doesn't have a name
                    return 'Unassigned';
                  }

                  // If assignee is a string (ID), try to find the member
                  if (typeof assignee === 'string') {
                    // If we have project members, try to find the matching one
                    if (projectMembers && projectMembers.length > 0) {
                      const member = projectMembers.find(
                        (m) => m._id === assignee
                      );
                      return member?.name || 'Unassigned';
                    }
                    // If no project members loaded yet, show a loading state
                    return 'Loading...';
                  }

                  return 'Unassigned';
                })()}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Severity:</span>
              <span className="font-medium">
                {defect?.defect?.severity || 'Medium'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Step Description:</span>
              <span
                className="font-medium max-w-[250px] text-right truncate"
                title={defect?.step?.stepDescription || 'N/A'}
              >
                {defect?.step?.stepDescription || 'N/A'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Expected Result:</span>
              <span
                className="font-medium max-w-[250px] text-right truncate"
                title={defect?.step?.expectedResult || 'N/A'}
              >
                {defect?.step?.expectedResult || 'N/A'}
              </span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Link with App</span>
              <div className="flex items-center gap-1">
                <Image
                  src="https://cdn.jsdelivr.net/gh/devicons/devicon/icons/jira/jira-original.svg"
                  width={16}
                  height={16}
                  alt="Jira"
                  className="h-4 w-4"
                />
                <span className="text-xs font-medium">Jira</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
