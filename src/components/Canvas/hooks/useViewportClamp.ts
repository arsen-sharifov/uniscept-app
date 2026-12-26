'use client';

import { type RefObject, useCallback, useLayoutEffect } from 'react';

import type { IRect, IScreenPoint } from '@interfaces';
import { useViewportChange } from '@hooks';
import { clampToArea, cutFromArea, readUsableArea } from '@/lib/utils';

import { OVERLAY_VIEWPORT_MARGIN, TOOLBAR_SELECTOR } from '../consts';

const readAreaBesideToolbar = (): IRect => {
  const area = readUsableArea();
  const toolbar = document.querySelector(TOOLBAR_SELECTOR);

  return toolbar ? cutFromArea(area, toolbar.getBoundingClientRect()) : area;
};

export const useViewportClamp = (
  elementRef: RefObject<HTMLElement | null>,
  { x, y }: IScreenPoint,
  enabled: boolean = true,
): void => {
  const place = useCallback(() => {
    const element = elementRef.current;
    if (!element) return;

    const position = clampToArea(
      { x, y },
      { width: element.offsetWidth, height: element.offsetHeight },
      readAreaBesideToolbar(),
      OVERLAY_VIEWPORT_MARGIN,
    );

    element.style.left = `${position.x}px`;
    element.style.top = `${position.y}px`;
  }, [elementRef, x, y]);

  useLayoutEffect(() => {
    const element = elementRef.current;
    if (!enabled || !element) return;

    place();

    const observer = new ResizeObserver(place);
    observer.observe(element);

    return () => observer.disconnect();
  }, [elementRef, enabled, place]);

  useViewportChange({ onResize: place, onScroll: place, enabled });
};
