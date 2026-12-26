'use client';

import { type Viewport, useReactFlow, useStoreApi } from '@xyflow/react';
import { type RefObject, useCallback, useEffect, useRef } from 'react';

import type { IRevealedViewport, IUseNodeRevealOptions } from '@interfaces';
import { useViewportChange } from '@hooks';
import { recallViewport, rememberViewport } from '@/lib/canvas';
import { useCanvasStore } from '@/lib/stores';
import { prefersReducedMotion, readVisibleViewport } from '@/lib/utils';

import { NODE_ENLARGE_BELOW_ZOOM, NODE_ENLARGE_DURATION_MS } from '../consts';
import {
  enlargeToRead,
  findNodeCard,
  findRevealTarget,
  isCanvasResized,
  isSameViewport,
  keepViewportCenter,
  readRevealShift,
  returnWithCard,
  shiftViewport,
} from '../utils';

export const useNodeReveal = (
  surfaceRef: RefObject<HTMLElement | null>,
  { threadId, shouldEnlarge }: IUseNodeRevealOptions,
): void => {
  const { getViewport, setViewport } = useReactFlow();
  const storeApi = useStoreApi();
  const revealedRef = useRef<IRevealedViewport | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const revealRef = useRef<(() => void) | null>(null);

  const moveTo = useCallback(
    (next: Viewport) => {
      const isZooming = next.zoom !== getViewport().zoom;
      const duration = isZooming && !prefersReducedMotion() ? NODE_ENLARGE_DURATION_MS : 0;

      setViewport(next, { duration });
      if (!isZooming) return;

      settleTimerRef.current = window.setTimeout(
        () =>
          requestAnimationFrame(() => {
            settleTimerRef.current = null;
            revealRef.current?.();
          }),
        duration,
      );
    },
    [getViewport, setViewport],
  );

  const reveal = useCallback(() => {
    const surface = surfaceRef.current;
    if (!surface || settleTimerRef.current !== null) return;

    const revealed = revealedRef.current;
    const current = getViewport();
    const isUntouched = revealed !== null && isSameViewport(revealed.applied, current);
    const { editingNodeId, openCommentsNodeId } = useCanvasStore.getState();
    const target = findRevealTarget(surface, openCommentsNodeId);

    if (!target) {
      if (readVisibleViewport().isKeyboardOpen || editingNodeId) return;

      revealedRef.current = null;
      if (isUntouched) moveTo(returnWithCard(revealed, surface));

      return;
    }

    const card = findNodeCard(target);
    const isTooSmall = shouldEnlarge && revealed?.card !== card && current.zoom < NODE_ENLARGE_BELOW_ZOOM;
    const applied = isTooSmall
      ? enlargeToRead(card, surface, current)
      : shiftViewport(current, readRevealShift(target, surface));
    if (isSameViewport(applied, current)) return;

    revealedRef.current = { origin: isUntouched ? revealed.origin : current, applied, card };
    moveTo(applied);
  }, [surfaceRef, shouldEnlarge, getViewport, moveTo]);

  useViewportChange({ onResize: reveal, onScroll: reveal });

  useEffect(
    () =>
      storeApi.subscribe((state, previous) => {
        const revealed = revealedRef.current;
        if (!revealed || !isCanvasResized(previous, state)) return;

        revealedRef.current = {
          ...revealed,
          origin: keepViewportCenter(revealed.origin, previous, state),
          applied: keepViewportCenter(revealed.applied, previous, state),
        };
      }),
    [storeApi],
  );

  useEffect(
    () => () => {
      const revealed = revealedRef.current;
      const remembered = recallViewport(threadId);
      revealedRef.current = null;
      if (revealed && remembered && isSameViewport(revealed.applied, remembered)) {
        rememberViewport(threadId, revealed.origin);
      }
    },
    [threadId],
  );

  useEffect(() => {
    let frame = 0;
    revealRef.current = reveal;

    const scheduleReveal = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(reveal);
    };

    document.addEventListener('focusin', scheduleReveal);
    document.addEventListener('focusout', scheduleReveal);
    document.addEventListener('selectionchange', scheduleReveal);
    const unsubscribe = useCanvasStore.subscribe((state, previous) => {
      const isSameNode =
        state.openCommentsNodeId === previous.openCommentsNodeId && state.editingNodeId === previous.editingNodeId;
      if (!isSameNode) scheduleReveal();
    });

    return () => {
      revealRef.current = null;
      cancelAnimationFrame(frame);
      document.removeEventListener('focusin', scheduleReveal);
      document.removeEventListener('focusout', scheduleReveal);
      document.removeEventListener('selectionchange', scheduleReveal);
      unsubscribe();
    };
  }, [reveal]);

  useEffect(
    () => () => {
      window.clearTimeout(settleTimerRef.current ?? undefined);
      settleTimerRef.current = null;
    },
    [],
  );
};
