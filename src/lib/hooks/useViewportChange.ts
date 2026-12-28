'use client';

import { useEffect } from 'react';

import type { IUseViewportChangeOptions } from '@interfaces';

export const useViewportChange = ({
  onScroll,
  onResize,
  enabled = true,
  capture = false,
}: IUseViewportChangeOptions): void => {
  useEffect(() => {
    if (!enabled) return;

    const { visualViewport } = window;
    const listeners = new AbortController();
    const { signal } = listeners;

    if (onScroll) {
      window.addEventListener('scroll', onScroll, { capture, signal });
      visualViewport?.addEventListener('scroll', onScroll, { signal });
    }
    if (onResize) {
      window.addEventListener('resize', onResize, { capture, signal });
      visualViewport?.addEventListener('resize', onResize, { signal });
    }

    return () => listeners.abort();
  }, [onScroll, onResize, enabled, capture]);
};
