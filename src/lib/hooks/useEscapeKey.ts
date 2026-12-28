'use client';

import { useEffect } from 'react';

export const useEscapeKey = (
  onEscape: (event: KeyboardEvent) => void,
  enabled: boolean = true,
  capture: boolean = false,
): void => {
  useEffect(() => {
    if (!enabled) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onEscape(event);
    };

    window.addEventListener('keydown', handleKeyDown, capture);

    return () => window.removeEventListener('keydown', handleKeyDown, capture);
  }, [onEscape, enabled, capture]);
};
