'use client';

import type { Node } from '@xyflow/react';

import type { IAnchorRect, ISize, THandleId } from '@interfaces';
import {
  TOUR_CARD_CLEARANCE_PX,
  TOUR_CARD_SELECTOR,
  TOUR_FIT_MARGIN,
  TOUR_FIT_PADDING_MAX_SHARE,
  TOUR_FIT_READABLE_ZOOM,
} from '@constants';
import { HANDLE_IDS, toNodeRect } from '@/lib/canvas';
import { useCanvasStore } from '@/lib/stores';

import { findAnchorElement } from './anchors';

const measureContent = (nodes: readonly Node[]): ISize => {
  const rects = nodes.map(toNodeRect);
  const left = Math.min(...rects.map(({ x }) => x));
  const top = Math.min(...rects.map(({ y }) => y));

  return {
    width: Math.max(...rects.map(({ x, width }) => x + width)) - left,
    height: Math.max(...rects.map(({ y, height }) => y + height)) - top,
  };
};

const measureReach = (canvas: IAnchorRect, card: IAnchorRect): Record<THandleId, number> => ({
  top: card.top + card.height - canvas.top,
  right: canvas.left + canvas.width - card.left,
  bottom: canvas.top + canvas.height - card.top,
  left: card.left + card.width - canvas.left,
});

const measureZoom = (canvas: IAnchorRect, padding: Record<THandleId, number>, content: ISize) =>
  Math.min(
    (canvas.width - padding.left - padding.right) / Math.max(content.width, 1),
    (canvas.height - padding.top - padding.bottom) / Math.max(content.height, 1),
  );

export const pickTourFitPadding = (
  canvas: IAnchorRect,
  card: IAnchorRect | null,
  content: ISize,
  reserve: Partial<Record<THandleId, number>> = {},
): Record<THandleId, number> => {
  const measureMargin = (side: THandleId, extent: number) => extent * TOUR_FIT_MARGIN[side] + (reserve[side] ?? 0);
  const margins: Record<THandleId, number> = {
    top: measureMargin('top', canvas.height),
    right: measureMargin('right', canvas.width),
    bottom: measureMargin('bottom', canvas.height),
    left: measureMargin('left', canvas.width),
  };
  if (!card) return margins;

  const reach = measureReach(canvas, card);
  if (HANDLE_IDS.some((side) => reach[side] <= 0)) return margins;

  const [roomiest = margins] = HANDLE_IDS.map((side) => ({
    ...margins,
    [side]: Math.max(margins[side], reach[side] + TOUR_CARD_CLEARANCE_PX),
  })).toSorted((first, second) => measureZoom(canvas, second, content) - measureZoom(canvas, first, content));

  return roomiest;
};

const limitPadding = (canvas: IAnchorRect, padding: Record<THandleId, number>): Record<THandleId, number> => {
  const horizontal = Math.min(1, (canvas.width * TOUR_FIT_PADDING_MAX_SHARE) / (padding.left + padding.right));
  const vertical = Math.min(1, (canvas.height * TOUR_FIT_PADDING_MAX_SHARE) / (padding.top + padding.bottom));

  return {
    top: padding.top * vertical,
    right: padding.right * horizontal,
    bottom: padding.bottom * vertical,
    left: padding.left * horizontal,
  };
};

const readFit = (nodes: readonly Node[], reserve?: Partial<Record<THandleId, number>>) => {
  const canvas = findAnchorElement('canvas')?.getBoundingClientRect();
  if (!canvas) return null;

  const content = measureContent(nodes);
  const card = document.querySelector(TOUR_CARD_SELECTOR)?.getBoundingClientRect() ?? null;
  const padding = limitPadding(canvas, pickTourFitPadding(canvas, card, content, reserve));

  return { padding, zoom: measureZoom(canvas, padding, content) };
};

export const canReadAllNodes = (reserve?: Partial<Record<THandleId, number>>): boolean =>
  (readFit(useCanvasStore.getState().nodes, reserve)?.zoom ?? 0) >= TOUR_FIT_READABLE_ZOOM;

export const fitAroundCard = (nodeIds?: readonly string[], reserve?: Partial<Record<THandleId, number>>) => {
  const { nodes, requestFit } = useCanvasStore.getState();
  const padding = readFit(nodeIds ? nodes.filter((node) => nodeIds.includes(node.id)) : nodes, reserve)?.padding;

  requestFit({
    padding: padding && {
      top: `${Math.round(padding.top)}px`,
      right: `${Math.round(padding.right)}px`,
      bottom: `${Math.round(padding.bottom)}px`,
      left: `${Math.round(padding.left)}px`,
    },
    nodeIds,
  });
};
