'use client';

import { useTestPlanPermissions } from '@/hooks/useTestPlanPermissions';
import { useState } from 'react';
import CreateTestPlanModal from './CreateTestPlanModal';

interface TestPlanTopbarProps {
  onTestPlanCreated?: () => void;
}

export default function TestPlanTopbar({
  onTestPlanCreated,
}: TestPlanTopbarProps) {
  const [openCreateTestPlan, setOpenCreateTestPlan] = useState<boolean>(false);
  const { hasPermission, isLoading } = useTestPlanPermissions();

  console.log('🔍 [TestPlanTopbar] Permission state:', {
    hasPermission,
    isLoading,
  });

  if (isLoading) {
    return <div>Loading permissions...</div>; // or a loading spinner
  }

  return (
    <div className="w-full bg-white">
      <div className="flex w-full flex-col gap-2.5 pt-2">
        {/* Top Row: Title and Action Buttons */}
        <div className="mt-3 flex w-full flex-col items-center justify-between gap-2.5 border-b border-gray-300 px-4 pb-4 md:flex-row">
          {/* Left Section: Title */}
          <div className="flex w-full items-center gap-2.5">
            <h1 className="text-xl font-bold whitespace-nowrap text-gray-800">
              Test Plan
            </h1>
          </div>

          {/* Right Section: Buttons */}
          <div className="flex w-full flex-col gap-2 md:w-auto md:flex-row">
            {hasPermission && (
              <CreateTestPlanModal
                isEdit={false}
                isOpen={openCreateTestPlan}
                setIsOpen={setOpenCreateTestPlan}
                onSuccess={onTestPlanCreated}
                hasCreatePermission={hasPermission}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
