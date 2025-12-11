'use client';

import { Button } from '@/components/ui/button';
import { closeApiRequest } from '@/utils/api-resolver/api';
import { getUserId, updateUserInCookies } from '@/utils/userUtils';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from 'sonner';

interface WelcomeCompletionProps {
  onComplete: () => void;
}

interface PersonalizationResponse {
  success: boolean;
  message?: string;
}

const WelcomeCompletion = ({ onComplete }: WelcomeCompletionProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const router = useRouter();

  const handleComplete = async () => {
    try {
      setIsLoading(true);
      const userId = getUserId();

      if (!userId) {
        console.error('User ID not found');
        toast.error('User ID not found. Please try again later.');
        return;
      }

      const response = await closeApiRequest<PersonalizationResponse>({
        method: 'patch',
        url: `/api/v1/user/updateUserPersonalization/${userId}`,
        headers: { 'Content-Type': 'application/json' },
        data: {
          isOnboarded: true,
        },
      });
      // console.log("Response:", response);

      if (response.success) {
        // Call the onComplete prop first (if needed)
        onComplete();
        // Navigate to dashboard
        router.push('/dashboard');
        updateUserInCookies({ isOnboarded: true });
      } else {
        toast.error(response.message || 'Failed to complete onboarding');
      }
    } catch (error) {
      console.error('Error completing onboarding:', error);
      toast.error('An error occurred while completing onboarding');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="h-full flex items-center justify-center p-6">
      <div className="w-full max-w-md space-y-6 text-center mx-auto">
        <div className="text-left">
          <h2 className="text-xl font-semibold">Completed</h2>
          <p className="text-gray-600 mt-2">
            Some questions will help us to personalize your experience.
          </p>
        </div>
        <div className="rounded-xl border p-4 shadow-md">
          <div className="flex justify-between items-center px-4 py-2">
            <span className="text-sm font-medium text-purple-600">
              Test Cases
            </span>
          </div>
          <div className="py-4">
            <Image
              src={'/images/Card.svg'}
              alt="Generate Test Cases UI"
              className="rounded-md"
              width={400}
              height={200}
            />
          </div>
        </div>
        <Button
          variant={'secondary'}
          className="w-full"
          onClick={handleComplete}
          disabled={isLoading}
        >
          {isLoading ? 'Processing...' : 'Lets Start'}
        </Button>
      </div>
    </div>
  );
};

export default WelcomeCompletion;
