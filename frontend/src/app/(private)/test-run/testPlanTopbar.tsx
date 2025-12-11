'use client';

import { Button } from '@/components/ui/button';
import { checkTestPlanEditPermission } from '@/utils/permissions';
import { useEffect, useState } from 'react';
import CreateTestRunForm from './createTestRunForm';

interface TestRunTopbarProps {
  onTestRunSuccess?: (success: boolean) => void;
}

export default function TestRunTopbar({
  onTestRunSuccess,
}: TestRunTopbarProps) {
  const [openCreateTestRunModal, setCreateTestRunModal] =
    useState<boolean>(false);
  const [canCreateTestRun, setCanCreateTestRun] = useState<boolean>(false);

  // Check user permissions on component mount
  useEffect(() => {
    const checkCreatePermission = async () => {
      try {
        console.log(
          '🔍 [TestRunTopbar] Checking create test run permissions...'
        );
        // Allow both admin and member roles to create test runs
        const hasPermission = await checkTestPlanEditPermission();
        console.log(
          '🔍 [TestRunTopbar] Permission check result:',
          hasPermission
        );
        setCanCreateTestRun(hasPermission);
      } catch (error) {
        console.error('🔴 [TestRunTopbar] Error checking permissions:', error);
        setCanCreateTestRun(false);
      }
    };

    checkCreatePermission();
  }, []);

  console.log('🔍 TestRunTopbar received onTestRunSuccess:', onTestRunSuccess);

  return (
    <div className="w-full bg-white">
      <div className="flex w-full flex-col gap-1 pt-1">
        {/* Top Row: Title and Action Buttons */}
        <div className="mt-1 flex w-full flex-col items-center justify-between gap-2 border-b border-gray-300 px-4 pb-2 md:flex-row">
          {/* Left Section: Title */}
          <div className="flex w-full items-center gap-2.5">
            <h1 className="text-xl font-bold whitespace-nowrap text-gray-800">
              Test Run
            </h1>
          </div>

          {/* Right Section: Buttons */}
          <div className="flex w-full flex-col gap-2 md:w-auto md:flex-row">
            {canCreateTestRun && (
              <>
                <Button
                  onClick={() => setCreateTestRunModal(true)}
                  variant={'secondary'}
                >
                  Create Test Run
                </Button>

                <CreateTestRunForm
                  isOpen={openCreateTestRunModal}
                  closeModal={setCreateTestRunModal}
                  onSuccess={onTestRunSuccess || (() => {})}
                />
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
