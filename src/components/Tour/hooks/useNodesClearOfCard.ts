'use client';

import { useCallback, useEffect, useRef } from 'react';

import type { TTourAnchor } from '@interfaces';
import { useViewportChange } from '@hooks';
import { canReadAllNodes, fitAroundCard, parseAnchors } from '@/lib/onboarding';
import { useCanvasStore } from '@/lib/stores';

import { NODE_SETTLE_MS } from '../consts';
import { findNodeElements, isClearOfCard, readCoveredHeight } from '../utils';

export const useNodesClearOfCard = (nodesKey: string | null, stepIndex: number, anchor: TTourAnchor | null) => {
  const editingNodeId = useCanvasStore((state) => state.editingNodeId);
  const timerRef = useRef(0);

  const scheduleReveal = useCallback(() => {
    window.clearTimeout(timerRef.current);
    if (nodesKey === null) return;

    timerRef.current = window.setTimeout(() => {
      const elements = findNodeElements(parseAnchors(nodesKey), editingNodeId);
      if (elements.every(isClearOfCard)) return;

      const reserve = { bottom: readCoveredHeight() };
      const nodeIds = elements.flatMap(({ dataset }) => dataset.id ?? []);
      fitAroundCard(editingNodeId === null && canReadAllNodes(reserve) ? undefined : nodeIds, reserve);
    }, NODE_SETTLE_MS);
  }, [nodesKey, editingNodeId]);

  useEffect(() => {
    scheduleReveal();

    return () => window.clearTimeout(timerRef.current);
  }, [scheduleReveal, stepIndex, anchor]);

  useEffect(() => {
    if (nodesKey === null || editingNodeId === null) return;

    const observer = new ResizeObserver(scheduleReveal);
    findNodeElements([], editingNodeId).forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, [nodesKey, editingNodeId, scheduleReveal]);

  useViewportChange({ onResize: scheduleReveal, enabled: nodesKey !== null });
};
