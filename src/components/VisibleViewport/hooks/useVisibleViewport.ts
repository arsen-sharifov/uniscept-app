'use client';

import { useEffect } from 'react';

import { useViewportChange } from '@hooks';
import { readVisibleViewport } from '@/lib/utils';

const publishViewport = () => {
  const { style } = document.documentElement;
  const { y, height, keyboardInset, isKeyboardOpen } = readVisibleViewport();
  const properties = {
    '--visible-top': `${y}px`,
    '--visible-height': `${height}px`,
    '--keyboard-inset': `${keyboardInset}px`,
  };

  Object.entries(properties).forEach(([property, value]) => {
    if (isKeyboardOpen) style.setProperty(property, value);
    else style.removeProperty(property);
  });
};

export const useVisibleViewport = (): void => {
  useEffect(publishViewport, []);

  useViewportChange({ onScroll: publishViewport, onResize: publishViewport });
};
