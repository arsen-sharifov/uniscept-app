'use client';

import type { IRect, IScreenPoint, ISize, IVisibleViewport } from '@interfaces';
import { ON_SCREEN_KEYBOARD_MIN_HEIGHT_PX, PINCH_ZOOM_MIN_SCALE } from '@constants';

export const readVisibleViewport = (): IVisibleViewport => {
  const { innerWidth, innerHeight, visualViewport } = window;
  const scale = visualViewport?.scale ?? 1;
  const unzoomedHeight = Math.round((visualViewport?.height ?? innerHeight) * scale);
  const width = Math.max(innerWidth, Math.round((visualViewport?.width ?? innerWidth) * scale));
  const layoutHeight = Math.max(innerHeight, unzoomedHeight);
  const coveredHeight = layoutHeight - unzoomedHeight;

  if (coveredHeight < ON_SCREEN_KEYBOARD_MIN_HEIGHT_PX) {
    return { x: 0, y: 0, width, height: layoutHeight, keyboardInset: 0, isKeyboardOpen: false };
  }

  const isPinchZoomed = scale > PINCH_ZOOM_MIN_SCALE;
  const offsetTop = isPinchZoomed ? 0 : Math.round(visualViewport?.offsetTop ?? 0);
  const y = Math.min(Math.max(offsetTop, 0), coveredHeight);

  return { x: 0, y, width, height: unzoomedHeight, keyboardInset: coveredHeight - y, isKeyboardOpen: true };
};

const readSafeInset = (styles: CSSStyleDeclaration, side: 'top' | 'right' | 'bottom' | 'left'): number =>
  Number.parseFloat(styles.getPropertyValue(`--safe-${side}`)) || 0;

export const readUsableArea = (): IRect => {
  const { x, y, width, height, isKeyboardOpen } = readVisibleViewport();
  const styles = getComputedStyle(document.documentElement);
  const top = readSafeInset(styles, 'top');
  const left = readSafeInset(styles, 'left');
  const bottom = isKeyboardOpen ? 0 : readSafeInset(styles, 'bottom');

  return {
    x: x + left,
    y: y + top,
    width: width - left - readSafeInset(styles, 'right'),
    height: height - top - bottom,
  };
};

const clampAxis = (start: number, size: number, areaStart: number, areaSize: number): number =>
  Math.max(areaStart, Math.min(start, areaStart + areaSize - size));

export const clampToArea = (
  { x, y }: IScreenPoint,
  { width, height }: ISize,
  area: IRect,
  margin: number,
): IScreenPoint => ({
  x: clampAxis(x, width, area.x + margin, area.width - margin * 2),
  y: clampAxis(y, height, area.y + margin, area.height - margin * 2),
});

export const overlaps = (first: IRect, second: IRect): boolean =>
  first.x < second.x + second.width &&
  second.x < first.x + first.width &&
  first.y < second.y + second.height &&
  second.y < first.y + first.height;

export const cutFromArea = (area: IRect, obstacle: IRect): IRect => {
  if (!overlaps(area, obstacle)) return area;

  const right = area.x + area.width;
  const bottom = area.y + area.height;
  const obstacleRight = obstacle.x + obstacle.width;
  const obstacleBottom = obstacle.y + obstacle.height;
  const strips = [
    { ...area, height: obstacle.y - area.y },
    { ...area, y: obstacleBottom, height: bottom - obstacleBottom },
    { ...area, width: obstacle.x - area.x },
    { ...area, x: obstacleRight, width: right - obstacleRight },
  ].filter(({ width, height }) => width > 0 && height > 0);
  const [roomiest = area] = strips.toSorted(
    (first, second) => second.width * second.height - first.width * first.height,
  );

  return roomiest;
};

export const revealFocusedField = (container: HTMLElement | null): void => {
  const focused = document.activeElement;
  if (!focused || !container?.contains(focused) || focused === container) return;
  if (!readVisibleViewport().isKeyboardOpen) return;

  focused.scrollIntoView({ block: 'nearest', behavior: 'instant' });
};
