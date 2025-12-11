export interface StartTestPlanResponse {
  success: boolean;
  message: string;
  testPlan: TestPlan;
}

export interface TestPlan {
  _id: string;
  testPlanId: string;
  title: string;
  description: string;
  startDate: string;
  endDate: string;
  status: 'active' | 'inactive';
  tags: string[];
  attachments: string[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  __v: number;
}
