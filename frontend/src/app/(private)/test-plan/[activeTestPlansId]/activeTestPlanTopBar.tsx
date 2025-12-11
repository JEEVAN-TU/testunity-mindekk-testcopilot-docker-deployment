'use client';

import { DeleteDialog } from '@/components/custom/deleteDialog';
import ActionDropdown from '@/components/ui/ActionDropdown';
import { Button } from '@/components/ui/button';
import { openApiRequest } from '@/utils/api-resolver/api';
import { isCurrentUserProjectAdmin } from '@/utils/permissions';
import { ArrowLeft, Edit, MoreHorizontalIcon, Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import EndTestPlanDialog from '../_components/endTestPlanDialog';
import StartTestPlanDialog from '../_components/startTestPlanDialog';
import CreateTestPlanModal from '../CreateTestPlanModal';
import { TestPlanItem, TestPlanListResponse } from '../testPlanTypes';

export default function ActiveTestPlanTopBar({
  testPlan,
  onTestPlanUpdated,
}: {
  testPlan: TestPlanItem;
  onTestPlanUpdated?: () => void;
}) {
  const [isDialogOpen, setIsDialogOpen] = useState<boolean>(false);
  const [openDeleteModal, setOpenDeleteModal] = useState<boolean>(false);
  const [endTestplanDialog, setEndTestplanDialog] = useState<boolean>(false);
  const [openEditModal, setOpenEditModal] = useState<boolean>(false);
  const [isLoadingDelete, setIsLoadingDelete] = useState<boolean>(false);
  const [hasEditPermission, setHasEditPermission] = useState<boolean>(false);
  const [hasEndPlanPermission, setHasEndPlanPermission] =
    useState<boolean>(false);
  const [endStartTestPlanState, setEndStartTestPlanState] = useState<string>(
    testPlan.status
  );
  const Router = useRouter();

  // Check edit/end plan permissions
  useEffect(() => {
    const checkPermissions = async () => {
      try {
        const isAdmin = await isCurrentUserProjectAdmin();
        setHasEditPermission(isAdmin);
        setHasEndPlanPermission(isAdmin);
      } catch (error) {
        console.error('Error checking permissions:', error);
        setHasEditPermission(false);
        setHasEndPlanPermission(false);
      }
    };

    checkPermissions();
  }, []);

  const handleDialogOpenChange = (open: boolean) => {
    setIsDialogOpen(open);
  };

  const handleEndPlanDialogOpenChange = (open: boolean) => {
    setEndTestplanDialog(open);
  };

  const handleDelete = async () => {
    try {
      setIsLoadingDelete(true);

      const response = await openApiRequest<TestPlanListResponse>({
        method: 'delete',
        url: `/api/v1/testPlan/deleteTestPlan${testPlan?._id}`,
        headers: { 'Content-Type': 'application/json' },
      });

      if (response?.status === 200 && response?.data.success) {
        toast.success('Test plan deleted successfully');
        setOpenDeleteModal(false);
        Router.push('/test-plan');
      } else {
        toast.error('Failed to delete test plan');
      }
    } catch (error) {
      console.error('Error deleting test plan:', error);
      toast.error('Something went wrong. Please try again.');
    } finally {
      setIsLoadingDelete(false);
    }
  };

  useEffect(() => {
    if (!endStartTestPlanState) {
      setEndStartTestPlanState(testPlan.status);
    }
  }, [endStartTestPlanState, setEndStartTestPlanState, testPlan]);

  const getTestPlanButtonText = () => {
    switch (endStartTestPlanState) {
      case 'completed':
        return 'Completed';
      case 'inActive':
        return 'Start Test Plan';
      default:
        return 'End Test Plan';
    }
  };

  return (
    <div className="flex h-[72px] w-auto items-center border-b">
      <div className="flex w-full items-center justify-between gap-4 px-6">
        <div className="flex items-center gap-2">
          <Button variant={'ghost'} onClick={() => Router.back()}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <span className="text-base font-medium">{testPlan?.title}</span>
        </div>
        <div className="flex items-center gap-2">
          {endStartTestPlanState !== 'completed' && (
            <Button
              disabled={!hasEndPlanPermission}
              variant={'secondary'}
              onClick={() => {
                if (endStartTestPlanState === 'inActive') {
                  handleDialogOpenChange(true);
                } else if (endStartTestPlanState === 'active') {
                  setEndTestplanDialog(true);
                }
              }}
            >
              {getTestPlanButtonText()}
            </Button>
          )}
          {hasEditPermission && (
            <ActionDropdown
              items={[
                {
                  label: 'Edit Test Plan',
                  icon: <Edit className="text-muted-foreground" />,
                  onClick: () => {
                    setOpenEditModal(true);
                  },
                },
                {
                  label: 'Delete',
                  icon: <Trash2 className="text-muted-foreground" />,
                  onClick: () => {
                    setOpenDeleteModal(true);
                  },
                },
              ]}
              triggerIcon={<MoreHorizontalIcon />}
              variant="outline"
            />
          )}
        </div>
      </div>
      <StartTestPlanDialog
        open={isDialogOpen}
        onOpenChange={handleDialogOpenChange}
        testPlanName={testPlan.title}
        testPlanId={testPlan._id}
        setEndStartTestPlanState={setEndStartTestPlanState}
      />
      <EndTestPlanDialog
        open={endTestplanDialog}
        onOpenChange={handleEndPlanDialogOpenChange}
        testPlanName={testPlan.title}
        testPlanId={testPlan._id}
        setEndStartTestPlanState={setEndStartTestPlanState}
      />
      <DeleteDialog
        openDeleteModal={openDeleteModal}
        onOpenChange={setOpenDeleteModal}
        onDelete={handleDelete}
        title="Delete Test Plan"
        description="Are you sure you want to delete this Test Plan? This action cannot be undone"
        isLoading={isLoadingDelete}
      />
      <CreateTestPlanModal
        isEdit={true}
        editedData={{
          _id: testPlan._id,
          testPlanId: testPlan.testPlanId,
          title: testPlan.title,
          description: testPlan.description || '',
          startDate: testPlan.startDate,
          endDate: testPlan.endDate,
          status: testPlan.status,
          tags: testPlan.tags || [],
          attachments: testPlan.attachments || [],
          createdBy: testPlan.createdBy,
          createdAt: testPlan.createdAt,
          updatedAt: testPlan.updatedAt,
          __v: testPlan.__v,
        }}
        isOpen={openEditModal}
        setIsOpen={setOpenEditModal}
        onSuccess={onTestPlanUpdated}
      />
    </div>
  );
}
