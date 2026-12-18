'use client';

import {
  createContext,
  useContext,
  type RefObject,
} from 'react';

interface ScrollContextValue {
  scrollRef: RefObject<HTMLDivElement | null>;
  scrollY: number;
}

const ScrollContext = createContext<ScrollContextValue | undefined>(
  undefined
);

export function useScrollContainer() {
  const context = useContext(ScrollContext);

  if (!context) {
    throw new Error('useScroll must be used within a ScrollProvider');
  }

  return context;
}

export default ScrollContext;