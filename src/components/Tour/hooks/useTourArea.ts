'use client';

import { useCallback, useEffect, useRef } from 'react';

import type { IUseTourAreaOptions } from '@interfaces';

import { parseAnchors, readTourArea } from '@/lib/onboarding';

export const useTourArea = ({
  anchorKey,
  openKey,
  stepIndex,
  lost,
  isDrawerOpen,
  onSidebarChange,
}: IUseTourAreaOptions): void => {
  const area = readTourArea(parseAnchors(anchorKey), parseAnchors(openKey));
  const isDrawerOpenRef = useRef(isDrawerOpen);
  const isOpenedByTourRef = useRef(false);

  const changeSidebar = useCallback(
    (isOpen: boolean) => {
      if (isOpen && !isDrawerOpenRef.current) isOpenedByTourRef.current = true;

      onSidebarChange?.(isOpen);
    },
    [onSidebarChange],
  );

  useEffect(() => {
    isDrawerOpenRef.current = isDrawerOpen;
    if (!isDrawerOpen) isOpenedByTourRef.current = false;
  }, [isDrawerOpen]);

  useEffect(() => {
    if (area !== null) changeSidebar(area === 'sidebar');
  }, [area, stepIndex, changeSidebar]);

  useEffect(() => {
    if (lost && area === 'sidebar') changeSidebar(true);
  }, [area, lost, changeSidebar]);

  useEffect(
    () => () => {
      if (isOpenedByTourRef.current) onSidebarChange?.(false);
    },
    [onSidebarChange],
  );
};
