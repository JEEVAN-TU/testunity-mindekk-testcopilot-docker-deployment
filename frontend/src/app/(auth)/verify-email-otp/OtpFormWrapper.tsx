'use client'

import dynamic from 'next/dynamic'
import { Suspense } from 'react'

// Dynamically import the OtpForm component with SSR disabled to prevent hydration issues
const OtpForm = dynamic(() => import('./OtpForm'), { ssr: false })

export default function OtpFormWrapper() {
  return (
    <Suspense fallback={
      <div className="w-full max-w-sm space-y-6">
        <div className="h-8 w-full animate-pulse rounded-md bg-gray-200" />
        <div className="h-24 w-full animate-pulse rounded-md bg-gray-200" />
        <div className="h-12 w-full animate-pulse rounded-md bg-gray-200" />
      </div>
    }>
      <OtpForm />
    </Suspense>
  )
}
