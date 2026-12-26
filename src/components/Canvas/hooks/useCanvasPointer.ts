'use client';

import { type PointerEvent, useCallback, useRef, useState } from 'react';

import type { IUseCanvasPointerResult } from '@interfaces';
import { COARSE_POINTER_QUERY } from '@constants';
import { isCanvasPanelOpen } from '@/lib/canvas';
import { useCanvasStore } from '@/lib/stores';

const isFingerLike = ({ pointerType }: PointerEvent): boolean =>
  pointerType === 'touch' || (pointerType === 'pen' && window.matchMedia(COARSE_POINTER_QUERY).matches);

export const useCanvasPointer = (): IUseCanvasPointerResult => {
  const [isTouch, setIsTouch] = useState(false);
  const wasBusyRef = useRef(false);

  const trackMove = useCallback((event: PointerEvent) => setIsTouch(isFingerLike(event)), []);

  const trackPress = useCallback((event: PointerEvent) => {
    setIsTouch(isFingerLike(event));
    wasBusyRef.current = isCanvasPanelOpen(useCanvasStore.getState());
  }, []);

  const wasBusyOnPress = useCallback(() => wasBusyRef.current, []);

  return { isTouch, trackPress, trackMove, wasBusyOnPress };
};
