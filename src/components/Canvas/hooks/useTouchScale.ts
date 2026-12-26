'use client';

import { useStoreApi } from '@xyflow/react';
import { type RefObject, useEffect } from 'react';

import { COARSE_POINTER_QUERY } from '@constants';
import { useMediaQuery } from '@hooks';

import { TOUCH_SCALE_PROPERTY } from '../consts';
import { toTouchScale } from '../utils';

export const useTouchScale = (surfaceRef: RefObject<HTMLElement | null>): void => {
  const storeApi = useStoreApi();
  const isCoarse = useMediaQuery(COARSE_POINTER_QUERY);

  useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface || !isCoarse) return;

    let published: number | null = null;

    const publish = (zoom: number) => {
      const scale = toTouchScale(zoom);
      if (scale === published) return;

      published = scale;
      surface.style.setProperty(TOUCH_SCALE_PROPERTY, String(scale));
    };

    publish(storeApi.getState().transform[2]);
    const unsubscribe = storeApi.subscribe(({ transform }) => publish(transform[2]));

    return () => {
      unsubscribe();
      surface.style.removeProperty(TOUCH_SCALE_PROPERTY);
    };
  }, [surfaceRef, storeApi, isCoarse]);
};
