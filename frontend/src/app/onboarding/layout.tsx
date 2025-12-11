'use client';

import { ReactNode } from 'react';
import Image from 'next/image';

export default function OnboardingLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col items-center bg-gray-50 overflow-hidden">
      <div className="w-full max-w-7xl px-4 sm:px-6 lg:px-8 pt-5">
        <div className="h-10 w-32 relative">
        <Image 
          src="/images/icon.png" 
          alt="testcopilot-logo" 
          fill
          sizes="128px"
          className="object-contain"
          priority
        />
        </div>
      </div>
      <div className="w-full max-w-7xl px-4 sm:px-6 lg:px-8 flex-1 flex items-center">{children}</div>
    </div>
  );
}
