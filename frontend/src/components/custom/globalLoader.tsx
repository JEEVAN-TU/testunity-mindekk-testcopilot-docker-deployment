import { DotLottieReact } from '@lottiefiles/dotlottie-react';
import React, { useState, useEffect } from 'react';

// Fallback loader component in case the Lottie animation fails
const FallbackLoader = () => (
  <div className="flex items-center justify-center h-10 w-10">
    <div className="animate-spin rounded-full h-3/4 w-3/4 border-b-2 border-gray-900"></div>
  </div>
);

const GlobalLoader: React.FC = () => {
  const [hasError, setHasError] = useState(false);
  const [isClient, setIsClient] = useState(false);

  // Set isClient to true after component mounts (client-side only)
  useEffect(() => {
    setIsClient(true);
  }, []);

  // Return fallback if there's an error or we're not on the client side yet
  if (hasError || !isClient) {
    return (
      <div className="flex items-center justify-center h-screen">
        <FallbackLoader />
      </div>
    );
  }

  return (
    <div className="flex items-center justify-center h-screen">
      <div style={{ width: 40, height: 40 }}>
        <DotLottieReact
          src="https://lottie.host/cfb80ec8-d21b-4dee-a553-a751934b1356/PuCj7YX1Vx.lottie"
          loop
          autoplay
          style={{ width: '100%', height: '100%' }}
          onError={(error) => {
            console.error('Error loading Lottie animation:', error);
            setHasError(true);
          }}
        />
      </div>
    </div>
  );
};

export default GlobalLoader;
