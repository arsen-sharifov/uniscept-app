'use client';

import { useEffect } from 'react';

import type { THelpMenuAction } from '@interfaces';

import { useOnboardingStore } from '@/lib/onboarding';

export const useHelpActions = (isMenuOpen: boolean, onShortcuts: () => void): Record<THelpMenuAction, () => void> => {
  const openPicker = useOnboardingStore((state) => state.openPicker);

  useEffect(() => {
    if (isMenuOpen) useOnboardingStore.getState().dismissHint();
  }, [isMenuOpen]);

  return { shortcuts: onShortcuts, guides: openPicker };
};
