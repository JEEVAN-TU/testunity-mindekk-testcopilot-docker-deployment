'use client';

import { CheckCircle } from 'lucide-react';

interface Step {
  id: number;
  name: string;
  description: string;
}

interface OnboardingStepsProps {
  steps: Step[];
  currentStep: number;
}

export default function OnboardingSteps({
  steps,
  currentStep,
}: OnboardingStepsProps) {
  return (
    <div className="flex flex-col h-full">
      <h3 className="text-xl font-semibold mb-6 text-black">
        Onboarding Progress
      </h3>
      <nav aria-label="Progress" className="flex-1">
        <ol role="list" className="overflow-hidden">
          {steps.map((step, index) => (
            <li
              key={step.id}
              className={`relative ${index !== steps.length - 1 ? 'pb-8' : ''}`}
            >
              {index !== steps.length - 1 ? (
                <div
                  className={`absolute left-4 top-7 -mt-3 h-full w-0.5 ${
                    index < currentStep ? '' : 'bg-green-200'
                  }`}
                  style={{
                    backgroundColor: index < currentStep ? '#079455' : '',
                  }}
                  aria-hidden="true"
                />
              ) : null}
              <div className="group relative flex items-start">
                <span className="flex h-8 items-center">
                  <span
                    className={`relative z-10 flex h-8 w-8 items-center justify-center rounded-full ${
                      index < currentStep
                        ? 'text-white shadow-sm'
                        : index === currentStep
                          ? 'border-2 bg-white shadow-sm'
                          : 'border-2 border-green-300 bg-white'
                    }`}
                    style={{
                      backgroundColor: index < currentStep ? '#079455' : '',
                      borderColor: index === currentStep ? '#079455' : '',
                    }}
                  >
                    {index < currentStep ? (
                      <CheckCircle className="h-5 w-5" />
                    ) : index === currentStep ? (
                      <span
                        className="h-3 w-3 rounded-full"
                        style={{ backgroundColor: '#079455' }}
                      />
                    ) : (
                      <span className="h-2 w-2 rounded-full bg-transparent" />
                    )}
                  </span>
                </span>
                <div className="ml-4 min-w-0 flex-1">
                  <h3 className="text-base font-medium text-black">
                    {step.name}
                  </h3>
                  <p className="text-sm text-gray-700 mt-1">
                    {step.description}
                  </p>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </nav>
    </div>
  );
}
