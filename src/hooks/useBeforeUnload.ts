'use client';

import { useEffect, useCallback } from 'react';

/**
 * Hook to warn users before leaving the page when there's unsaved work
 */
export function useBeforeUnload(
  shouldWarn: boolean,
  message: string = 'You have unsaved changes. Are you sure you want to leave?'
) {
  const handleBeforeUnload = useCallback(
    (event: BeforeUnloadEvent) => {
      if (!shouldWarn) return;
      
      event.preventDefault();
      // Modern browsers ignore this message but still show a generic warning
      event.returnValue = message;
      return message;
    },
    [shouldWarn, message]
  );

  useEffect(() => {
    if (shouldWarn) {
      window.addEventListener('beforeunload', handleBeforeUnload);
      return () => window.removeEventListener('beforeunload', handleBeforeUnload);
    }
    return undefined;
  }, [shouldWarn, handleBeforeUnload]);
}

/**
 * Hook to handle navigation away from the page (for Next.js router)
 */
export function useNavigationWarning(
  shouldWarn: boolean,
  message: string = 'You have unsaved changes. Are you sure you want to leave?'
) {
  useEffect(() => {
    if (!shouldWarn) return;

    // Handle browser back/forward buttons
    const handlePopState = (event: PopStateEvent) => {
      if (shouldWarn) {
        const confirmed = window.confirm(message);
        if (!confirmed) {
          // Push state back to prevent navigation
          window.history.pushState(null, '', window.location.href);
        }
      }
    };

    // Push initial state
    window.history.pushState(null, '', window.location.href);
    window.addEventListener('popstate', handlePopState);

    return () => {
      window.removeEventListener('popstate', handlePopState);
    };
  }, [shouldWarn, message]);

  // Also use beforeunload for tab close/refresh
  useBeforeUnload(shouldWarn, message);
}

