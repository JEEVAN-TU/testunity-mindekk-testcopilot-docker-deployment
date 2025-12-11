'use client';

import Loader from '@/components/custom/loder';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import Logo from '@/components/ui/logo';
import { closeApiRequest } from '@/utils/api-resolver/api';
import { getAuthToken, setCurrentProjectId } from '@/utils/userUtils';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

interface AcceptInviteResponse {
  success: boolean;
  message: string;
  memberId?: string;
}

export default function InviteAcceptPage() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [status, setStatus] = useState<
    'loading' | 'success' | 'error' | 'auth-required' | 'already-member'
  >('loading');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const handleInviteAcceptance = async () => {
      try {
        // Extract parameters from URL
        const projectId = searchParams.get('projectId');
        const userId = searchParams.get('userId');
        const role = searchParams.get('role');

        // Validate required parameters
        if (!projectId || !userId || !role) {
          setStatus('error');
          setMessage('Invalid invitation link. Missing required parameters.');
          return;
        }

        // Check if user is authenticated
        const token = getAuthToken();
        if (!token) {
          setStatus('auth-required');
          setMessage('Please log in to accept this project invitation.');
          return;
        }

        // User is authenticated, proceed with invitation acceptance
        await acceptInvitation(projectId, userId, role);
      } catch (error) {
        console.error('Error in invite acceptance flow:', error);
        setStatus('error');
        setMessage('An unexpected error occurred. Please try again.');
      }
    };

    const acceptInvitation = async (
      projectId: string,
      userId: string,
      role: string
    ) => {
      try {
        // Prepare payload
        const payload = {
          projectId,
          userId,
          role: role.toLowerCase(), // Convert to lowercase as per API requirement
        };

        // Make API call
        const response = await closeApiRequest<AcceptInviteResponse>({
          method: 'post',
          url: '/api/v1/projects/acceptProjectInvite',
          data: payload,
        });

        console.log('API Response:', response);

        // Handle successful response
        if (response?.success) {
          setStatus('success');
          setMessage(response.message || 'Successfully joined the project!');
          toast.success(response.message || 'Successfully joined the project!');

          // Set the project as current project
          setCurrentProjectId(projectId);

          // Redirect to dashboard after 3 seconds
          setTimeout(() => {
            router.push('/dashboard');
          }, 3000);
        } else {
          // Check if user is already a member
          const errorMessage =
            response?.message ||
            'Failed to join the project. Please try again.';
          if (errorMessage.toLowerCase().includes('already a member')) {
            setStatus('already-member');
            setMessage(errorMessage);
          } else {
            setStatus('error');
            setMessage(errorMessage);
          }
        }
      } catch (error) {
        console.error('Error accepting invite:', error);
        setStatus('error');

        // Handle specific error messages
        if (error instanceof Error) {
          setMessage(error.message);
        } else {
          setMessage(
            'Failed to join the project. Please try again or contact support.'
          );
        }

        toast.error('Failed to join the project');
      }
    };

    handleInviteAcceptance();
  }, [searchParams, router]);

  const handleRetry = () => {
    setStatus('loading');
    setMessage('');
    // Trigger the effect again by reloading the page
    window.location.reload();
  };

  const handleGoToDashboard = () => {
    router.push('/dashboard');
  };

  const handleGoToLogin = () => {
    // Store the current URL to redirect back after login
    const currentUrl = window.location.href;
    sessionStorage.setItem('redirectAfterLogin', currentUrl);
    router.push('/login');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-indigo-100 p-4">
      <Logo />
      <Card className="w-full max-w-md bg-white rounded-2xl shadow-2xl border-0 overflow-hidden py-0">
        <CardContent className="p-0">
          {/* Header with gradient background */}
          <div className="px-8 pt-6 text-center">
            <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto px-3 pt-3 bg-gradient-to-br from-purple-50 to-indigo-50 border border-purple-100">
              <Image
                src="/icon/add-members.svg"
                alt="Project Invitation"
                width={50}
                height={50}
                className="drop-shadow-sm"
              />
            </div>
            {/* <h1 className="text-2xl font-bold mb-1">
              {status === 'success'
                ? 'Welcome to the Team!'
                : status === 'already-member'
                  ? 'Already a Member'
                  : status === 'auth-required'
                    ? 'Login Required'
                    : status === 'error'
                      ? 'Invitation Error'
                      : 'Project Invitation'}
            </h1>
            <p className="text-sm">
              {status === 'success'
                ? 'You have successfully joined the project'
                : status === 'already-member'
                  ? 'You are already part of this team'
                  : status === 'auth-required'
                    ? 'Please authenticate to continue'
                    : status === 'error'
                      ? 'Something went wrong with your invitation'
                      : 'Join your team collaboration'}
            </p> */}
          </div>

          {/* Content area */}
          <div className="p-8 text-center">
            {/* Loading State */}
            {status === 'loading' && (
              <div className="space-y-6 py-4">
                <div>
                  <h2 className="text-lg font-semibold text-gray-800 mb-3">
                    Processing Invitation
                  </h2>
                  <div className="flex justify-center mb-3">
                    <Loader size="small" />
                  </div>
                  <p className="text-gray-600">
                    Please wait while we add you to the project...
                  </p>
                </div>
              </div>
            )}

            {/* Success State */}
            {status === 'success' && (
              <div className="space-y-6 py-4 ">
                <div>
                  <h2 className="text-xl font-bold text-gray-800 mb-2">
                    Welcome to the Team! 🎉
                  </h2>
                  <p className="text-gray-600 mb-4">{message}</p>
                  <div className="bg-purple-50 rounded-lg p-3 mb-4">
                    <p className="text-sm text-purple-700">
                      Redirecting to dashboard in 3 seconds...
                    </p>
                  </div>
                </div>
                <Button
                  onClick={handleGoToDashboard}
                  variant={'secondary'}
                  className="w-full"
                >
                  Go to Dashboard
                </Button>
              </div>
            )}

            {/* Authentication Required State */}
            {status === 'auth-required' && (
              <div className="space-y-6 py-4">
                <div>
                  <h2 className="text-xl font-bold text-gray-800 mb-2">
                    Login Required
                  </h2>
                  <p className="text-gray-600 mb-4">{message}</p>
                  <div className="bg-purple-50 rounded-lg p-3 mb-4">
                    <p className="text-sm text-purple-700">
                      {/* You'll be redirected back here after logging in. */}
                    </p>
                  </div>
                </div>
                <Button
                  onClick={handleGoToLogin}
                  variant={'secondary'}
                  className="w-full"
                >
                  Login to Accept Invitation
                </Button>
              </div>
            )}

            {/* Already Member State */}
            {status === 'already-member' && (
              <div className="space-y-6 py-4">
                <div>
                  <h2 className="text-xl font-bold text-gray-800 mb-2">
                    Already a Team Member! 👋
                  </h2>
                  <p className="text-gray-600 mb-4">{message}</p>
                  <div className="bg-purple-50 rounded-lg p-3 mb-4">
                    <p className="text-sm text-purple-700">
                      You can access the project from your dashboard.
                    </p>
                  </div>
                </div>
                <Button
                  onClick={handleGoToDashboard}
                  variant={'secondary'}
                  className="w-full"
                >
                  Go to Dashboard
                </Button>
              </div>
            )}

            {/* Error State */}
            {status === 'error' && (
              <div className="space-y-6 py-4">
                <div>
                  <h2 className="text-xl font-bold text-gray-800 mb-2">
                    Unable to Join Project
                  </h2>
                  <p className="text-gray-600 mb-4">{message}</p>
                </div>
                <div className="space-y-3">
                  <Button
                    onClick={handleRetry}
                    className="w-full bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-700 text-white border-0"
                  >
                    Try Again
                  </Button>
                  <Button
                    onClick={handleGoToLogin}
                    className="w-full border-purple-300 text-purple-700 hover:bg-purple-50"
                    variant="outline"
                  >
                    Go to Login
                  </Button>
                </div>
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="px-8 py-4 bg-gray-50 border-t border-gray-100">
            <p className="text-xs text-gray-500 text-center">
              Need help? Contact our support team for assistance.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
