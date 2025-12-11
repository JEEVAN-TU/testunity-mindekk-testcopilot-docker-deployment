import React, { useState } from 'react';
import dynamic from 'next/dynamic';

// Inline SVG fallback for when Lottie fails
const SpinnerSVG = ({ size = 40 }: { size?: number }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    xmlns="http://www.w3.org/2000/svg"
    className="animate-spin"
  >
    <circle
      className="opacity-25"
      cx="12"
      cy="12"
      r="10"
      stroke="currentColor"
      strokeWidth="4"
      fill="none"
    />
    <path
      className="opacity-75"
      fill="currentColor"
      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
    />
  </svg>
);

interface LoaderProps {
  size?: 'small' | 'medium' | 'large';
}

const sizeMap = {
  small: { width: 30, height: 30, className: 'h-6 w-6' },
  medium: { width: 60, height: 60, className: 'h-12 w-12' },
  large: { width: 90, height: 90, className: 'h-16 w-16' },
};

// Dynamically import the Lottie component with no SSR
const LottieLoader = dynamic(
  () =>
    import('@lottiefiles/dotlottie-react').then((mod) => mod.DotLottieReact),
  {
    ssr: false,
    loading: () => <SpinnerSVG size={sizeMap.medium.width} />,
  }
);

const Loader: React.FC<LoaderProps> = ({ size = 'medium' }) => {
  const [hasError, setHasError] = useState(false);
  const currentSize = sizeMap[size] || sizeMap.medium;

  // Handle any potential errors from the Lottie animation
  const handleAnimationError = () => {
    console.warn('Lottie animation failed to load, using fallback spinner');
    setHasError(true);
  };

  if (hasError) {
    return (
      <div
        className={`flex items-center justify-center ${currentSize.className}`}
      >
        <SpinnerSVG size={currentSize.width} />
      </div>
    );
  }

  return (
    <div className={currentSize.className}>
      <LottieLoader
        src="https://lottie.host/cfb80ec8-d21b-4dee-a553-a751934b1356/PuCj7YX1Vx.lottie"
        loop
        autoplay
        onError={handleAnimationError}
      />
    </div>
  );
};

export default Loader;
