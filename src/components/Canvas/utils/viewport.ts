import type { Node, Viewport, XYPosition } from '@xyflow/react';

import type { ISize } from '@interfaces';

import { TOUCH_SCALE_MAX, TOUCH_SCALE_MIN, TOUCH_SCALE_STEP } from '../consts';

export const hasNodeOutsideView = (nodes: Node[], { x, y, zoom }: Viewport, { width, height }: ISize): boolean =>
  nodes.some((node) => {
    const left = node.position.x * zoom + x;
    const top = node.position.y * zoom + y;
    const right = left + (node.measured?.width ?? 0) * zoom;
    const bottom = top + (node.measured?.height ?? 0) * zoom;

    return right < 0 || bottom < 0 || left > width || top > height;
  });

export const shiftViewport = (viewport: Viewport, { x, y }: XYPosition): Viewport => ({
  ...viewport,
  x: viewport.x + x,
  y: viewport.y + y,
});

export const keepViewportCenter = ({ x, y, zoom }: Viewport, previous: ISize, next: ISize): Viewport => ({
  x: x + (next.width - previous.width) / 2,
  y: y + (next.height - previous.height) / 2,
  zoom,
});

export const isCanvasResized = (previous: ISize, next: ISize): boolean =>
  (previous.width !== next.width || previous.height !== next.height) &&
  Math.min(previous.width, previous.height, next.width, next.height) > 0;

export const toTouchScale = (zoom: number): number => {
  const scale = Math.min(Math.max(1 / zoom, TOUCH_SCALE_MIN), TOUCH_SCALE_MAX);

  return Math.round(scale / TOUCH_SCALE_STEP) * TOUCH_SCALE_STEP;
};
