'use client';

import type { IAnchorRect, IResolvedAnchor, ITourGeometry, TTourAnchor, TTourArea } from '@interfaces';
import {
  ANCHOR_SEPARATOR,
  APP_OVERLAY_SELECTOR,
  CANVAS_ANCHOR_PATTERN,
  CANVAS_CONTENT_PATTERN,
  CANVAS_MENU_SELECTOR,
  SIDEBAR_ANCHOR_PATTERN,
  TOUR_ANCHORS,
  TOUR_ANCHOR_SELECTORS,
  TOUR_PANEL_ATTRIBUTE,
  TOUR_SURFACE_SELECTOR,
} from '@constants';
import { isTypingTarget } from '@/lib/utils';

const ANCHOR_SET: ReadonlySet<string> = new Set(TOUR_ANCHORS);

const isTourAnchor = (value: string | undefined): value is TTourAnchor => value !== undefined && ANCHOR_SET.has(value);

const isVisible = (element: Element): boolean =>
  typeof element.checkVisibility !== 'function' ||
  element.checkVisibility({ opacityProperty: true, visibilityProperty: true });

const isRendered = (element: Element): boolean =>
  typeof element.checkVisibility !== 'function' || element.checkVisibility({ visibilityProperty: true });

const toRect = (element: Element): IAnchorRect | null => {
  const { top, left, width, height } = element.getBoundingClientRect();
  if (width === 0 && height === 0) return null;

  return { top, left, width, height };
};

const isAppOverlay = (overlay: Element): boolean => overlay.querySelector(`[${TOUR_PANEL_ATTRIBUTE}]`) === null;

const readAppOverlays = (test: (element: Element) => boolean): Element[] =>
  [...document.querySelectorAll(APP_OVERLAY_SELECTOR)].filter(test).filter(isAppOverlay);

const isCanvasMenu = (overlay: Element, openAnchors: readonly TTourAnchor[]): boolean =>
  openAnchors.includes('canvas') && overlay.matches(CANVAS_MENU_SELECTOR);

const overlayAround = (hit: Element, target: Element): Element | null => {
  const holding = hit.closest(APP_OVERLAY_SELECTOR);
  if (holding && !holding.contains(target)) return holding;

  return (
    [hit, hit.parentElement, hit.parentElement?.parentElement]
      .filter((node) => node instanceof Element)
      .map((node) => node.querySelector(APP_OVERLAY_SELECTOR))
      .find((overlay) => overlay !== null && !overlay.contains(target)) ?? null
  );
};

const findBlocker = (
  target: Element,
  { top, left, width, height }: IAnchorRect,
  expected: Element[],
): Element | null => {
  if (typeof document.elementsFromPoint !== 'function') return null;

  const stack = document.elementsFromPoint(left + width / 2, top + height / 2);
  const hit = stack.find((element) => element.closest(TOUR_SURFACE_SELECTOR) === null) ?? null;
  if (!hit || hit === target || target.contains(hit) || hit.contains(target)) return null;

  const overlay = overlayAround(hit, target);

  return overlay && !expected.some((element) => overlay.contains(element)) ? overlay : null;
};

export const dismissOverlays = (): void => {
  if (typeof document === 'undefined' || readAppOverlays(isRendered).length === 0) return;

  document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
};

export const parseAnchors = (key: string): TTourAnchor[] => key.split(ANCHOR_SEPARATOR).filter(isTourAnchor);

export const joinAnchors = (anchors: readonly TTourAnchor[] = []): string => anchors.join(ANCHOR_SEPARATOR);

export const findAnchorElement = (anchor: TTourAnchor): HTMLElement | null => {
  const element = document.querySelector<HTMLElement>(TOUR_ANCHOR_SELECTORS[anchor] ?? `[data-tour="${anchor}"]`);

  return element && isRendered(element) && toRect(element) !== null ? element : null;
};

export const findAnchorOpener = (anchor: TTourAnchor): HTMLElement | null => {
  const opener = document.querySelector<HTMLElement>(`[data-tour-opens~="${anchor}"]`);

  return opener && isRendered(opener) ? opener : null;
};

const toResolved = (anchor: TTourAnchor): IResolvedAnchor | null => {
  const element = findAnchorElement(anchor);

  return element ? { anchor, element } : null;
};

export const readFocusedFieldRect = (): IAnchorRect | null => {
  const focused = document.activeElement;

  return isTypingTarget(focused) ? toRect(focused) : null;
};

export const isCanvasContent = (anchor: TTourAnchor): boolean => CANVAS_CONTENT_PATTERN.test(anchor);

export const readVisibleAnchors = (): ReadonlySet<TTourAnchor> => {
  const visible = new Set<TTourAnchor>();

  document.querySelectorAll<HTMLElement>('[data-tour]').forEach((element) => {
    if (isTourAnchor(element.dataset.tour) && isVisible(element)) visible.add(element.dataset.tour);
  });

  return visible;
};

export const readTourArea = (
  anchors: readonly TTourAnchor[],
  openAnchors: readonly TTourAnchor[],
): TTourArea | null => {
  const [anchor = openAnchors[0]] = anchors;
  if (!anchor) return null;
  if (SIDEBAR_ANCHOR_PATTERN.test(anchor)) return 'sidebar';

  return CANVAS_ANCHOR_PATTERN.test(anchor) ? 'canvas' : null;
};

export const readTourGeometry = (
  anchors: readonly TTourAnchor[],
  openAnchors: readonly TTourAnchor[],
): ITourGeometry => {
  const resolved = anchors.reduce<IResolvedAnchor | null>((found, candidate) => found ?? toResolved(candidate), null);
  const anchor = resolved?.anchor ?? null;
  const target = resolved?.element ?? null;
  const rect = target ? toRect(target) : null;
  const expected = openAnchors.map(findAnchorElement).filter((element) => element !== null);
  const blocker = target && rect ? findBlocker(target, rect, expected) : null;
  const blocked = blocker && !isCanvasMenu(blocker, openAnchors) ? toRect(blocker) : null;

  if (blocked) return { rect, anchor, blocked, lit: [blocked], open: [blocked] };

  const open = [
    rect,
    ...expected.map(toRect),
    ...readAppOverlays(isVisible).map(toRect),
    readFocusedFieldRect(),
  ].filter((candidate) => candidate !== null);

  return { rect, anchor, blocked: null, lit: rect ? [rect] : [], open };
};

export const sameRect = (first: IAnchorRect | null, second: IAnchorRect | null): boolean => {
  if (first === null || second === null) return first === second;

  return (
    first.top === second.top &&
    first.left === second.left &&
    first.width === second.width &&
    first.height === second.height
  );
};

export const sameRects = (first: readonly IAnchorRect[], second: readonly IAnchorRect[]): boolean =>
  first.length === second.length && first.every((rect, index) => sameRect(rect, second[index] ?? null));
