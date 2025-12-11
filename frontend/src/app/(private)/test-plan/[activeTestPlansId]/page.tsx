'use client';

import { openApiRequest } from '@/utils/api-resolver/api';
import React, { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { TestPlanItem } from '../testPlanTypes';
import ActiveTestPlanTopBar from './activeTestPlanTopBar';
import LinkedPlanTable from './linkedTestRunTable';
import TestPlanCard from './testPlanCard';

export default function ActiveTestPlan({
  params,
}: {
  params: Promise<{ activeTestPlansId: string }>;
}) {
  const { activeTestPlansId } = React.use(params);

  const [activeTestPlandata, setActiveTestPlandata] = useState<TestPlanItem>(
    {} as TestPlanItem
  );

  const getTestPlanById = async ({ id }: { id: string }) => {
    const response = await openApiRequest<{ data: TestPlanItem }>({
      method: 'get',
      url: `/api/v1/testPlan/getTestPlanById${id}`,
      headers: { 'Content-Type': 'application/json' },
    });

    if (response?.status === 200 && response?.data) {
      setActiveTestPlandata(response?.data.data);
    } else {
      toast.error('Failed to fetch Test Plan');
    }
  };

  useEffect(() => {
    if (activeTestPlansId) {
      getTestPlanById({ id: activeTestPlansId });
    }
  }, [activeTestPlansId]);

  const refreshTestPlan = () => {
    if (activeTestPlansId) {
      getTestPlanById({ id: activeTestPlansId });
    }
  };

  return (
    <div className="h-full flex flex-col">
      <ActiveTestPlanTopBar
        testPlan={activeTestPlandata}
        onTestPlanUpdated={refreshTestPlan}
      />
      <TestPlanCard testPlan={activeTestPlandata} />
      <div className="flex-1 min-h-0">
        <LinkedPlanTable
          testPlan={activeTestPlandata}
          activeTestPlansId={activeTestPlansId}
        />
      </div>
    </div>
  );
}
