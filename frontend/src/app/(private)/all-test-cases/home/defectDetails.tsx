import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { ChevronDown } from 'lucide-react';
import Image from 'next/image';
import { Step } from '../allTestCaseTypes';

type DefectDetailsProps = {
  defect?: {
    step: Step;
    index: number;
  };
};

export default function DefectDetails({ defect }: DefectDetailsProps = {}) {
  // Only show defect details if there's an actual defect with a title
  // Don't show default/empty defect information
  const hasActualDefect =
    defect?.step?.defect?.title && defect.step.defect.title.trim() !== '';

  if (!hasActualDefect) {
    return (
      <div className="space-y-3 max-w-[500px]">
        <div className="text-xs text-muted-foreground flex items-center gap-2">
          <span className="text-base">🚫</span>
          <div>
            <div className="text-sm font-semibold">No Defect Found</div>
            <p className="text-xs">
              This step does not have a defect. Create a defect to view details
              here.
            </p>
          </div>
        </div>
      </div>
    );
  }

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
              D -{' '}
              <span className="text-muted-foreground">
                {defect?.step?.defect?.title || 'Defect Title'}
              </span>
            </div>
            <Button
              size="sm"
              variant="outline"
              className={`h-6 px-2 py-0 text-xs shrink-0 ${
                defect?.step?.defect?.status === 'failed'
                  ? 'text-red-500 border-red-200 bg-red-50 hover:bg-red-100 hover:text-red-600'
                  : defect?.step?.defect?.status === 'blocked'
                    ? 'text-yellow-500 border-yellow-200 bg-yellow-50 hover:bg-yellow-100 hover:text-yellow-600'
                    : 'text-orange-500 border-orange-200 bg-orange-50 hover:bg-orange-100 hover:text-orange-600'
              }`}
            >
              {defect?.step?.defect?.status
                ? defect.step.defect.status.charAt(0).toUpperCase() +
                  defect.step.defect.status.slice(1)
                : 'Open'}{' '}
              <ChevronDown className="ml-1 h-3 w-3" />
            </Button>
          </div>

          <Separator />

          <div className="space-y-2 text-xs">
            <div className="flex justify-between items-center">
              <span className="text-muted-foreground">Status:</span>
              <Badge
                className={`text-[10px] px-2 py-0.5 ${
                  defect?.step?.defect?.status === 'failed'
                    ? 'bg-red-50 text-red-600 border border-red-200'
                    : defect?.step?.defect?.status === 'blocked'
                      ? 'bg-yellow-50 text-yellow-600 border border-yellow-200'
                      : 'bg-orange-50 text-orange-600 border border-orange-200'
                }`}
              >
                {defect?.step?.defect?.status
                  ? defect.step.defect.status.charAt(0).toUpperCase() +
                    defect.step.defect.status.slice(1)
                  : 'Open'}
              </Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Milestone:</span>
              <span className="font-medium">
                {defect?.step?.defect?.milestone || 'Release 1.0'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Time:</span>
              <span className="font-medium">
                {defect?.step?.defect?.timeSpent || 'N/A'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Actual Result:</span>
              <span
                className="font-medium max-w-[250px] text-right truncate"
                title={defect?.step?.defect?.actualResult || 'N/A'}
              >
                {defect?.step?.defect?.actualResult || 'N/A'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Assignee:</span>
              <span className="font-medium">
                {defect?.step?.defect?.assignee || 'Unassigned'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Severity:</span>
              <span className="font-medium">
                {defect?.step?.defect?.severity || 'Medium'}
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
                  src="/images/jira-icon.svg"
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
