'use client';

import Image from 'next/image';
import { useState } from 'react';
import CreateNewProject from './components/CreateNewProject';
import OnboardingSteps from './components/OnboardingSteps';
import PersonalizationForm from './components/PersonalizationForm';
import WelcomeCompletion from './components/WelcomeCompletion';
import WelcomeScreen from './components/WelcomeScreen';

export default function OnboardingPage() {
  const [currentStep, setCurrentStep] = useState(0);
  const totalSteps = 4;

  const steps = [
    { id: 0, name: 'Welcome', description: 'Welcome to TestUnity' },
    { id: 1, name: 'Personalization', description: 'Setup your preferences' },
    { id: 2, name: 'New Project', description: 'Create your first project' },
    { id: 3, name: 'Completed', description: 'Ready to start' },
  ];

  // We'll use the same steps array for the sidebar after welcome

  const handleNext = () => {
    if (currentStep < totalSteps - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevious = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleComplete = () => {
    // Navigate to dashboard or another page after onboarding
    window.location.href = '/dashboard';
  };

  const renderStepContent = () => {
    switch (currentStep) {
      case 0:
        return <WelcomeScreen onNext={handleNext} />;
      case 1:
        return <PersonalizationForm onNext={handleNext} />;
      case 2:
        return (
          <CreateNewProject onComplete={handleNext} onBack={handlePrevious} />
        );
      case 3:
        return <WelcomeCompletion onComplete={handleComplete} />;
      default:
        return <WelcomeScreen onNext={handleNext} />;
    }
  };

  return (
    <div
      className="bg-white rounded-lg overflow-hidden shadow-sm border-2 bg-gradient-to-b from-white to-purple-50/30 max-w-7xl mx-auto w-full"
      style={{ borderColor: '#7F56D9' }}
    >
      {/* Progress bar at the top, visible on all screens */}
      <div className="w-full px-4 pt-5">
        <div className="flex justify-between gap-1 w-[185px] mb-4">
          <Image
            src={'icon/Logo-tb-copilot.svg'}
            height={30}
            width={30}
            alt="icon/Logo-tb-copilot.svg"
          />
          <h1 className="font-bold text-xl text-gray-800">Getting Started</h1>
        </div>
        <div className="flex items-center justify-between">
          <div className="flex-grow h-4 flex items-center mr-4">
            <div
              className="rounded-full transition-all duration-300 ease-in-out"
              style={{
                width: `${Math.min(((currentStep + 1) / totalSteps) * 100, 100)}%`,
                height: '8px',
                backgroundColor: '#079455',
              }}
            ></div>
          </div>
          <div className="text-xs font-medium whitespace-nowrap">
            {Math.min(Math.round(((currentStep + 1) / totalSteps) * 100), 100)}%
            Complete
          </div>
        </div>
        <div className="h-4"></div> {/* Spacer to maintain vertical spacing */}
      </div>

      {currentStep === 0 ? (
        /* Full-width welcome screen without sidebar */
        <div style={{ height: '600px' }}>
          <div className="h-full overflow-y-auto">
            <div className="h-full flex flex-col">{renderStepContent()}</div>
          </div>
        </div>
      ) : (
        /* Two-column layout with sidebar for middle steps */
        <div className="flex flex-col md:flex-row" style={{ height: '600px' }}>
          {/* Left sidebar with steps - increased width */}
          <div className="w-full md:w-2/5 lg:w-1/3 p-6 pt-10 border-r-1 overflow-y-auto">
            <div className="sticky top-0">
              <OnboardingSteps steps={steps} currentStep={currentStep} />
            </div>
          </div>

          {/* Main content area - fixed height with scrolling */}
          <div className="w-full md:w-3/5 lg:w-2/3 overflow-y-auto">
            <div className="h-full flex flex-col">{renderStepContent()}</div>
          </div>
        </div>
      )}
    </div>
  );
}
