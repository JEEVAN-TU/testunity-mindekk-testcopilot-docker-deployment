import { Button } from '@/components/ui/button';
import { closeApiRequest } from '@/utils/api-resolver/api';
import { useRouter } from 'next/navigation';
import { toast } from 'sonner';

interface AssignTestCasesResponse {
  success: boolean;
  message: string;
}

interface TestCasesTopBarProps {
  testSuiteId: string;
  selectedRows: Record<string, boolean>;
  getSelectedTestCaseIds: () => string[];
  onAssignSuccess?: () => void;
}

export function TestCasesTopBar({
  testSuiteId,
  selectedRows,
  getSelectedTestCaseIds,
  onAssignSuccess,
}: TestCasesTopBarProps) {
  const hasSelectedRows = Object.keys(selectedRows).length > 0;
  const router = useRouter();

  const handleAssignSelectedTestCasesToTestSuite = async () => {
    try {
      // Check if getSelectedTestCaseIds is a function
      if (typeof getSelectedTestCaseIds !== 'function') {
        console.error(
          'getSelectedTestCaseIds is not a function:',
          getSelectedTestCaseIds
        );
        toast.error('Unable to get selected test cases. Please try again.');
        return;
      }

      const selectedIds = getSelectedTestCaseIds();
      console.log('Selected IDs:', selectedIds);

      if (!selectedIds || selectedIds.length === 0) {
        toast.info('Please select at least one test case before assigning.');
        return;
      }

      const response = await closeApiRequest<AssignTestCasesResponse>({
        method: 'post',
        url: `/api/v1/testCases/assignTestCasesToTestSuite/${testSuiteId}`,
        headers: { 'Content-Type': 'application/json' },
        data: { testCaseIds: selectedIds },
      });

      if (response.success) {
        toast.success(response?.message || 'Test cases assigned successfully');

        // Call the callback if provided
        if (onAssignSuccess) {
          onAssignSuccess();
        }

        // Store the testSuiteId in localStorage before redirecting
        // Make sure to convert to string if it's not already
        localStorage.setItem('selectedTestSuiteId', String(testSuiteId));

        // Add a small delay to ensure localStorage is set before navigation
        setTimeout(() => {
          // Redirect back to the test-suites page
          router.push('/test-suites');
        }, 100);
      } else {
        toast.error(
          response?.message || 'Failed to assign test cases to test suite'
        );
        console.warn('Failed to assign test cases:', response.message);
      }
    } catch (error) {
      console.error('Error assigning test cases to test suite:', error);
      toast.error('An error occurred while assigning test cases');
    }
  };

  return (
    <div className="relative flex flex-col bg-white shadow-none">
      <div className="flex flex-wrap items-center justify-between p-2">
        <div className="flex items-center gap-2">
          <span className="text-lg font-semibold">Add Test Cases</span>
        </div>

        <div className="flex space-x-2">
          <Button
            variant="secondary"
            disabled={!hasSelectedRows}
            onClick={handleAssignSelectedTestCasesToTestSuite}
          >
            Add Selected
          </Button>
        </div>

        <div className="w-full md:absolute md:left-1/2 md:mt-0 md:w-auto md:-translate-x-1/2"></div>
      </div>
      <div className="h-px w-full bg-gray-200"></div>
    </div>
  );
}
