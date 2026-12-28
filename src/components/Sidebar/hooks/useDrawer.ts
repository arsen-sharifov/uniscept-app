'use client';

import { useCallback, useEffect, useRef } from 'react';

import type { IUseDrawerOptions } from '@interfaces';
import { APP_OVERLAY_SELECTOR, TOUR_CARD_SELECTOR } from '@constants';
import { useEscapeKey, useFocusTrap, useFocusedFieldInView, useReturnFocus } from '@hooks';

import { ownsEscape } from '../utils';

export const useDrawer = ({ isOpen, hasSelection, onClose }: IUseDrawerOptions) => {
  const drawerRef = useRef<HTMLElement>(null);

  useFocusTrap(drawerRef, isOpen);
  useReturnFocus(isOpen);
  useFocusedFieldInView(drawerRef, isOpen);

  const handleEscape = useCallback(
    (event: KeyboardEvent) => {
      if (ownsEscape(event.target)) return;
      if (document.querySelector(`${APP_OVERLAY_SELECTOR}, ${TOUR_CARD_SELECTOR}`)) return;

      event.stopPropagation();
      onClose?.();
    },
    [onClose],
  );

  useEscapeKey(handleEscape, isOpen && !hasSelection, true);

  useEffect(() => {
    const drawer = drawerRef.current;
    if (!isOpen || !drawer) return;

    if (!document.activeElement?.closest(TOUR_CARD_SELECTOR)) drawer.focus();

    return () => {
      const focused = document.activeElement;
      if (focused instanceof HTMLElement && drawer.contains(focused)) focused.blur();
    };
  }, [isOpen]);

  return drawerRef;
};
