'use client';

import { useLoading } from '@/context/loadingContext/loadingContext';
import { usePathname } from 'next/navigation';
import { useEffect } from 'react';
import GlobalLoader from './globalLoader';

const RouteChangeLoader: React.FC = () => {
  const pathname = usePathname();
  const { isLoading, setIsLoading } = useLoading();

  useEffect(() => {
    setIsLoading(true);
    const timer = setTimeout(() => {
      setIsLoading(false);
    }, 2000);
    return () => clearTimeout(timer);
  }, [pathname, setIsLoading]);

  return isLoading ? <GlobalLoader /> : null;
};

export default RouteChangeLoader;
