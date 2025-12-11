'use client';

import React, { useEffect, useRef, useState } from 'react';
import { closeApiRequest } from '@/utils/api-resolver/api';
import { getCurrentUser, updateUserInCookies } from '@/utils/userUtils';
import dynamic from 'next/dynamic';
// import { useRouter } from 'next/navigation';
import type { CallBackProps, Step } from 'react-joyride';

interface PersonalizationResponse {
  success: boolean;
  message?: string;
}

// Dynamically import Joyride with no SSR to avoid hydration issues
const Joyride = dynamic(() => import('react-joyride'), {
  ssr: false,
});

// Define the steps for the onboarding tour
const onboardingSteps: Step[] = [
  {
    target: '.create-project-section',
    content:
      'Start by creating a new project. This is where your testing journey begins!',
    placement: 'right',
  },
  {
    target: '.test-suite-section',
    content: "Now let's create a test suite to organize your tests.",
    placement: 'right',
  },
  {
    target: '.test-run-section',
    content: 'Here you can run your tests and see the results.',
    placement: 'right',
  },
  {
    target: '.test-plan-section',
    content:
      'Finally, create a test plan to schedule and organize your testing strategy.',
    placement: 'right',
  },
];

const JoyrideWrapper = () => {
  // Use state to control when Joyride is rendered
  const [isMounted, setIsMounted] = useState(false);
  const [runTour, setRunTour] = useState(false);
  const [stepIndex, setStepIndex] = useState(0);
  const [userDetails, setUserDetails] =
    useState<ReturnType<typeof getCurrentUser>>(null);
  const prevUserDetailsRef = useRef<string | null>(null);

  // Helper function to mark tour as completed
  const markTourAsCompleted = async () => {
    if (!userDetails?._id) return;

    try {
      const response = await closeApiRequest<PersonalizationResponse>({
        method: 'patch',
        url: `/api/v1/user/updateUserPersonalization/${userDetails._id}`,
        headers: { 'Content-Type': 'application/json' },
        data: {
          isOnboardingTourCompleted: true,
        },
      });

      if (response.success) {
        updateUserInCookies({ isOnboardingTourCompleted: true });
      }
    } catch (error) {
      console.error('Error updating tour status:', error);
    }
  };

  // Handle tour callbacks
  const handleJoyrideCallback = async (data: CallBackProps) => {
    const { action, status, type } = data;

    // Handle close button click
    if (action === 'stop' || (type === 'step:after' && action === 'close')) {
      setRunTour(false);
      await markTourAsCompleted();
      return;
    }

    // Handle skip button
    if (status === 'skipped') {
      setRunTour(false);
      await markTourAsCompleted();
      return;
    }

    // Handle normal step navigation
    if (['next', 'back', 'go'].includes(action)) {
      setStepIndex(data.index as number);
    }

    // Handle tour completion
    if (status === 'finished') {
      setRunTour(false);
      await markTourAsCompleted();
    }
  };

  // Check for user details and start tour if needed
  useEffect(() => {
    const checkUserAndStartTour = () => {
      const currentUser = getCurrentUser();
      const currentUserStr = JSON.stringify(currentUser);

      if (prevUserDetailsRef.current !== currentUserStr) {
        setUserDetails(currentUser);
        prevUserDetailsRef.current = currentUserStr;

        if (currentUser && currentUser.isOnboardingTourCompleted === false) {
          const timer = setTimeout(() => {
            console.log('Starting tour now after delay');
            setRunTour(true);
          }, 2000);
          return () => clearTimeout(timer);
        }
      }
      return undefined;
    };

    // Initial check
    checkUserAndStartTour();

    // Set up interval for checking user changes
    const intervalId = setInterval(checkUserAndStartTour, 1000);
    return () => clearInterval(intervalId);
  }, []);

  // Check for target elements when tour runs
  useEffect(() => {
    if (runTour) {
      const checkElements = () => {
        const elements = [
          '.create-project-section',
          '.test-suite-section',
          '.test-run-section',
          '.test-plan-section',
        ].map((selector) => document.querySelector(selector));

        if (elements.every((el) => !el)) {
          setRunTour(false);
          const retryTimer = setTimeout(() => {
            console.log('Retrying tour start - elements not found');
            setRunTour(true);
          }, 3000);
          return () => clearTimeout(retryTimer);
        }
      };

      const timer = setTimeout(checkElements, 500);
      return () => clearTimeout(timer);
    }
  }, [runTour]);

  if (!isMounted) {
    setIsMounted(true);
    return null;
  }
  return (
    <Joyride
      steps={onboardingSteps}
      run={runTour}
      stepIndex={stepIndex}
      continuous={true}
      showProgress={true}
      showSkipButton={true}
      disableCloseOnEsc={false}
      disableOverlayClose={false}
      // hideCloseButton={false}
      hideBackButton={true}
      callback={handleJoyrideCallback}
      disableScrolling={false}
      spotlightClicks={false}
      styles={{
        options: {
          primaryColor: '#7F56D9',
          zIndex: 10000,
        },
        tooltipContainer: {
          textAlign: 'center',
        },
        buttonNext: {
          backgroundColor: '#7F56D9',
        },
        buttonBack: {
          marginRight: 10,
        },
        buttonClose: {
          display: 'block',
          color: '#6B7280',
          fontSize: '16px',
          padding: '8px',
        },
      }}
      locale={{
        last: 'Finish',
        skip: 'Skip tour',
        next: 'Next',
        back: 'Back',
      }}
    />
  );
};

export default JoyrideWrapper;
