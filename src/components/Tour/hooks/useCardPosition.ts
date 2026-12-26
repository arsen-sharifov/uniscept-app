'use client';

import { type RefObject, useCallback, useEffect, useState } from 'react';

import type { IAnchorRect, TTourPlacement } from '@interfaces';
import { useViewportChange } from '@hooks';
import { readUsableArea, readVisibleViewport } from '@/lib/utils';

import { placeCardInArea, readCardSide } from '../utils';

const readScreen = () => ({ area: readUsableArea(), isKeyboardOpen: readVisibleViewport().isKeyboardOpen });

export const useCardPosition = (
  cardRef: RefObject<HTMLElement | null>,
  rect: IAnchorRect | null,
  placement: TTourPlacement,
) => {
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [{ area, isKeyboardOpen }, setScreen] = useState(readScreen);
  const measureScreen = useCallback(() => setScreen(readScreen()), []);

  useViewportChange({ onScroll: measureScreen, onResize: measureScreen });

  useEffect(() => {
    const element = cardRef.current;
    if (!element) return;

    const observer = new ResizeObserver(() => setSize({ width: element.offsetWidth, height: element.offsetHeight }));
    observer.observe(element);

    return () => observer.disconnect();
  }, [cardRef]);

  const position = placeCardInArea(rect, placement, size, area);

  return { ...position, side: readCardSide(position.top, size, area), isKeyboardOpen, measured: size.width > 0 };
};
