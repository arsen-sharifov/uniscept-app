'use client';

import type { MouseEvent, SyntheticEvent } from 'react';

import { REDUCED_MOTION_QUERY } from '@constants';

export const stopPropagation = (event: SyntheticEvent): void => event.stopPropagation();

export const keepEditorFocus = (event: MouseEvent): void => {
  event.stopPropagation();
  if (!(event.target instanceof HTMLInputElement)) event.preventDefault();
};

export const prefersReducedMotion = (): boolean => window.matchMedia(REDUCED_MOTION_QUERY).matches;
