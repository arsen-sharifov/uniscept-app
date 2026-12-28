'use client';

import { useEffect, useState } from 'react';

import type { IAnchorRect } from '@interfaces';

import { readFocusedFieldRect, sameRect } from '@/lib/onboarding';

export const useFocusedFieldRect = (enabled: boolean): IAnchorRect | null => {
  const [rect, setRect] = useState<IAnchorRect | null>(null);

  useEffect(() => {
    if (!enabled) return;

    let animationFrameId = 0;

    const track = () => {
      const next = readFocusedFieldRect();
      setRect((shown) => (sameRect(shown, next) ? shown : next));
      animationFrameId = requestAnimationFrame(track);
    };

    animationFrameId = requestAnimationFrame(track);

    return () => cancelAnimationFrame(animationFrameId);
  }, [enabled]);

  return enabled ? rect : null;
};
