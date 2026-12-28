'use client';

import { useReactFlow, useStoreApi } from '@xyflow/react';
import { type RefObject, useEffect } from 'react';

import { pickOnlySelected } from '@/lib/canvas/actions';
import { useCanvasStore } from '@/lib/stores';
import { prefersReducedMotion } from '@/lib/utils';

import { BAR_STRIP_SELECTOR, SELECTION_REVEAL_DELAY_MS, SELECTION_REVEAL_DURATION_MS } from '../consts';
import { findNodeElement, isCoveredBy, readRevealShift, shiftViewport } from '../utils';

export const useSelectionReveal = (surfaceRef: RefObject<HTMLElement | null>): void => {
  const { getViewport, setViewport } = useReactFlow();
  const storeApi = useStoreApi();
  const restingNodeId = useCanvasStore((state) => {
    const node = pickOnlySelected(state.nodes, state.edges);

    return node && !node.dragging ? node.id : null;
  });

  useEffect(() => {
    if (!restingNodeId) return;

    const timer = window.setTimeout(() => {
      const surface = surfaceRef.current;
      const strip = document.querySelector(BAR_STRIP_SELECTOR);
      const node = surface && findNodeElement(surface, restingNodeId);
      if (!surface || !strip || !node || storeApi.getState().paneDragging || !isCoveredBy(node, strip)) return;

      setViewport(shiftViewport(getViewport(), readRevealShift(node, surface)), {
        duration: prefersReducedMotion() ? 0 : SELECTION_REVEAL_DURATION_MS,
      });
    }, SELECTION_REVEAL_DELAY_MS);

    return () => window.clearTimeout(timer);
  }, [restingNodeId, surfaceRef, storeApi, getViewport, setViewport]);
};
