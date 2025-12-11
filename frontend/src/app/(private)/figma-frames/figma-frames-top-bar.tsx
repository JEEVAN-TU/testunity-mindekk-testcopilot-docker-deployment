'use client';
import { Button } from '@/components/ui/button';
import { ArrowLeft } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';

export default function FigmaFramesTopBar() {
  const router = useRouter();
  const [isNavigating, setIsNavigating] = useState(false);

  // Handle back navigation
  const handleBack = () => {
    setIsNavigating(true);
    // Use replace to avoid adding to browser history
    router.replace('/figma-auth');
  };

  // Handle browser back/forward buttons
  useEffect(() => {
    const handlePopState = (event: PopStateEvent) => {
      // Prevent the default back/forward behavior
      event.preventDefault();
      // Always redirect to figma-auth when back/forward buttons are pressed
      router.replace('/figma-auth');
    };

    // Add the event listener
    window.addEventListener('popstate', handlePopState);

    // Add a new history entry when the component mounts
    window.history.pushState(null, '', window.location.pathname);

    // Cleanup
    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [router]);

  return (
    <div className="relative flex items-center justify-between border-b border-gray-300 bg-white p-4 shadow-none">
      {/* Left Side */}
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          onClick={handleBack}
          disabled={isNavigating}
          aria-label="Go back to Figma file selection"
        >
          <ArrowLeft />
        </Button>
        <span className="text-lg font-semibold">Back to Figma Input</span>
      </div>

      {/* Middle - Empty Space */}
      <div className="flex-1"></div>
    </div>
  );
}

{
  /* Right Side - Two Buttons */
}
{
  /* <div className="flex gap-3">
        <Button disabled variant="outline">
          Generate Test Case
        </Button>
        <Button disabled variant="secondary">
          Generate Test Case
        </Button>
      </div> */
}
