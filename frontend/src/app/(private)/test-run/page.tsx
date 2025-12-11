'use client';

import { useEffect, useState } from 'react';
import TestPlanTopbar from './testPlanTopbar';
import TestRunTable from './testRunTable';

import { getCurrentProjectId } from '@/utils/userUtils';
import { useRouter } from 'next/navigation';
export default function TestRunPage() {
  const router = useRouter();
  const [refreshTrigger, setRefreshTrigger] = useState<boolean>(false);
  // Guard: If no active project, redirect to onboarding
  useEffect(() => {
    const projectId = getCurrentProjectId();
    if (!projectId) {
      router.replace('/onboarding');
    }
  }, [router]);

  const handleTestRunSuccess = (success: boolean) => {
    // Toggle the refresh trigger to cause table to refresh
    console.log('🔄 handleTestRunSuccess called with success:', success);
    console.log('🔄 Current refreshTrigger:', refreshTrigger);
    if (success) {
      setRefreshTrigger((prev) => {
        console.log('🔄 Toggling refreshTrigger from', prev, 'to', !prev);
        return !prev;
      });
    }
  };

  return (
    <div>
      <TestPlanTopbar onTestRunSuccess={handleTestRunSuccess} />
      <TestRunTable refreshTrigger={refreshTrigger} />
    </div>
  );
}
