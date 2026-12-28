'use client';

import { useEffect, useRef } from 'react';

import { prefersReducedMotion } from '@/lib/utils';

export const useActiveSectionInView = (activeSection: string) => {
  const navRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    navRef.current?.querySelector('[aria-current="page"]')?.scrollIntoView({
      behavior: prefersReducedMotion() ? 'instant' : 'smooth',
      block: 'nearest',
      inline: 'center',
    });
  }, [activeSection]);

  return navRef;
};
