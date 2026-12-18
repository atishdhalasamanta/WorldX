'use client';

import { useSyncExternalStore } from 'react';

/**
 * Subscribe to changes for a media query.
 */
function subscribe(query: string) {
  return (onStoreChange: () => void) => {
    if (typeof window === 'undefined') {
      return () => {};
    }

    const mediaQueryList = window.matchMedia(query);

    const handleChange = () => {
      onStoreChange();
    };

    mediaQueryList.addEventListener('change', handleChange);

    return () => {
      mediaQueryList.removeEventListener('change', handleChange);
    };
  };
}

/**
 * Get the current value of the media query.
 */
function getSnapshot(query: string): boolean {
  if (typeof window === 'undefined') {
    return false;
  }

  return window.matchMedia(query).matches;
}

/**
 * Server-side snapshot.
 */
function getServerSnapshot(): boolean {
  return false;
}

/**
 * React hook for media queries.
 */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    subscribe(query),
    () => getSnapshot(query),
    getServerSnapshot
  );
}

/**
 * Predefined breakpoint hooks.
 * Based on Tailwind CSS default breakpoints.
 */
export const useIsMobile = (): boolean =>
  useMediaQuery('(max-width: 767px)');

export const useIsTablet = (): boolean =>
  useMediaQuery('(min-width: 768px) and (max-width: 1023px)');

export const useIsDesktop = (): boolean =>
  useMediaQuery('(min-width: 1024px)');

export const useIsLargeDesktop = (): boolean =>
  useMediaQuery('(min-width: 1280px)');