'use client';

import { type MouseEvent, useCallback, useRef } from 'react';

import type { IUseDoubleClickGuardResult } from '@interfaces';

const isOnButton = ({ target }: MouseEvent): boolean => target instanceof Element && target.closest('button') !== null;

export const useDoubleClickGuard = (): IUseDoubleClickGuardResult => {
  const hasStartedOnButtonRef = useRef(false);

  const trackClick = useCallback((event: MouseEvent) => {
    if (event.detail === 1) hasStartedOnButtonRef.current = isOnButton(event);
  }, []);

  const guardDoubleClick = useCallback((event: MouseEvent) => {
    if (hasStartedOnButtonRef.current) event.stopPropagation();
  }, []);

  return { trackClick, guardDoubleClick };
};
