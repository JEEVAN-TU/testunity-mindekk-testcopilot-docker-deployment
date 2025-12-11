'use client';

import { Button } from '@/components/ui/button';
import Image from 'next/image';

interface WelcomeScreenProps {
  onNext: () => void;
}

export default function WelcomeScreen({ onNext }: WelcomeScreenProps) {
  return (
    <div className="h-full flex items-center justify-center bg-white">
      <div className="flex flex-col md:flex-row items-center gap-12 w-full px-8">
        {/* Left Side - Illustration */}
        <div className="flex-1 hidden md:block">
          <Image
            src="/images/welcome.svg"
            alt="TestBuddy Illustration"
            width={550}
            height={450}
            className="rounded-xl"
            priority
          />
        </div>

        {/* Right Side - Content */}
        <div className="flex-1 max-w-md text-center md:text-left">
          <h1 className="text-2xl font-semibold mb-3">Welcome</h1>
          <p className="text-gray-600 mb-4 text-sm">
            TestBuddy Co-Pilot is your AI-powered assistant for generating,
            managing, and automating test cases effortlessly.
          </p>

          <ul className="space-y-2 text-left mb-1">
            <li className="flex items-center gap-3">
              <Image
                src="icon/Verified-tick.svg"
                height={20}
                width={20}
                alt="Verified-tick.svg"
              />
              <span className="text-xl">AI-driven test case creation</span>
            </li>
            <li className="flex items-center gap-3">
              <Image
                src="icon/Verified-tick.svg"
                height={20}
                width={20}
                alt="Verified-tick.svg"
              />
              <span className="text-xl">Easy project & team collaboration</span>
            </li>
            <li className="flex items-center gap-2">
              <Image
                src="icon/Verified-tick.svg"
                height={20}
                width={20}
                alt="Verified-tick.svg"
              />
              <span className="text-xl">Seamless integration</span>
            </li>
          </ul>

          <div className="flex justify-center md:justify-start mt-3">
            <Button
              onClick={onNext}
              variant={'secondary'}
              className="w-full h-10 md:w-auto md:px-8"
            >
              Continue
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
