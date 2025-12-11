import { Button } from '@/components/ui/button';
import { SelectedTestRunIds } from '../testPlanTypes';
import AddTestRunDialog from './addTestRunDialog';

export default function LinkedTestRunHeader({
  open,
  onOpenChange,
  handalLinkTestRunToTestPlan,
  testLinkedCount,
  testPlanStatus,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  handalLinkTestRunToTestPlan: (selectedTestRunId: SelectedTestRunIds) => void;
  testLinkedCount: number;
  testPlanStatus: string;
}) {
  return (
    <div className="mt-4 mb-2 flex w-full items-center justify-between px-4">
      <h2 className="text-lg font-semibold">
        Linked Test Run ({testLinkedCount})
      </h2>
      <Button
        onClick={() => onOpenChange(true)}
        variant="outline"
        className="flex items-center gap-2"
        disabled={testPlanStatus === 'completed'}
      >
        <span className="text-lg">+</span> Add Test Run
      </Button>
      <AddTestRunDialog
        open={open}
        onOpenChange={onOpenChange}
        handalLinkTestRunToTestPlan={handalLinkTestRunToTestPlan}
      />
    </div>
  );
}
