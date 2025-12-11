'use client';
import { useEffect, useRef } from 'react';
import TestPlanTable from './testPlanTable';
import TestPlanTopbar from './testPlanTopbar';

import { getCurrentProjectId } from '@/utils/userUtils';
import { useRouter } from 'next/navigation';
export default function Page() {
  const router = useRouter();
  const tableRef = useRef<{ refreshData: () => void }>(null);
  // Guard: If no active project, redirect to onboarding
  useEffect(() => {
    const projectId = getCurrentProjectId();
    if (!projectId) {
      router.replace('/onboarding');
    }
  }, [router]);

  const handleTestPlanCreated = () => {
    tableRef.current?.refreshData();
  };

  return (
    <div>
      <TestPlanTopbar onTestPlanCreated={handleTestPlanCreated} />
      <TestPlanTable ref={tableRef} />
    </div>
  );
}
