'use client';

import { type RefObject, useCallback } from 'react';

import { revealFocusedField } from '@/lib/utils';

import { useViewportChange } from './useViewportChange';

export const useFocusedFieldInView = (
  containerRef: RefObject<HTMLElement | null>,
  enabled: boolean = true,
): (() => void) => {
  const reveal = useCallback(() => revealFocusedField(containerRef.current), [containerRef]);

  useViewportChange({ onResize: reveal, enabled });

  return reveal;
};
