'use client';

import { useState } from 'react';

import { COMPACT_SCREEN_QUERY } from '@constants';
import { useMediaQuery } from '@hooks';

export const useSidebarDrawer = () => {
  const isCompact = useMediaQuery(COMPACT_SCREEN_QUERY);
  const [isDrawerOpen, setIsDrawerOpen] = useState(false);

  if (!isCompact && isDrawerOpen) setIsDrawerOpen(false);

  return {
    isCompact,
    isDrawerOpen,
    isSidebarHidden: isCompact && !isDrawerOpen,
    setIsDrawerOpen,
  };
};
