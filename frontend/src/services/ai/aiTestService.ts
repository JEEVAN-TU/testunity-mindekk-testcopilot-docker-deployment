import { closeApiRequest } from '@/utils/api-resolver/api';

interface AITestCaseResponse {
  success: boolean;
  data?: {
    description: string;
    preCondition: string;
    steps: { text: string }[];
    expectedResult: string;
    priority: 'Low' | 'Medium' | 'High';
    tags: string[];
  };
  message?: string;
}

export const generateAITestCase = async (
  title: string
): Promise<AITestCaseResponse> => {
  try {
    const response = await closeApiRequest<AITestCaseResponse>({
      method: 'post',
      url: '/api/v1/ai/test-cases/generate',
      data: { title },
    });

    return response;
  } catch (error) {
    console.error('Error generating AI test case:', error);
    return {
      success: false,
      message:
        error instanceof Error ? error.message : 'Failed to generate test case',
    };
  }
};
