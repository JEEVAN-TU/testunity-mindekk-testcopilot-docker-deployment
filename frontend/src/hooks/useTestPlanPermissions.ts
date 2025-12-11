'use client';

import { checkTestPlanEditPermission } from '@/utils/permissions';
import { useCallback, useEffect, useState } from 'react';

export function useTestPlanPermissions(): {
  hasPermission: boolean;
  isLoading: boolean;
} {
  const [hasPermission, setHasPermission] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const checkPermission = useCallback(async () => {
    try {
      console.log('🔍 [useTestPlanPermissions] Checking permissions...');
      const permission = await checkTestPlanEditPermission();
      console.log('🔍 [useTestPlanPermissions] Permission result:', permission);
      setHasPermission(permission);
    } catch (error) {
      console.error(
        '🔴 [useTestPlanPermissions] Error checking test plan permissions:',
        error
      );
      setHasPermission(false);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    checkPermission();
  }, [checkPermission]);

  return { hasPermission, isLoading };
}
