'use client';

import type { ITourGeometry, TTourAnchor } from '@interfaces';
import { FLOW_NODE_SELECTOR, TOUR_CARD_SELECTOR } from '@constants';
import { findAnchorElement, sameRect, sameRects } from '@/lib/onboarding';
import { overlaps, readUsableArea } from '@/lib/utils';

import { CANVAS_ANCHOR_SELECTOR, SCROLLING_OVERFLOW_VALUES } from '../consts';

export const isInside = (inner: DOMRect, outer: DOMRect): boolean =>
  inner.top >= outer.top && inner.bottom <= outer.bottom && inner.left >= outer.left && inner.right <= outer.right;

export const findNodeElements = (anchors: readonly TTourAnchor[], editingNodeId: string | null): HTMLElement[] => {
  const edited = [...document.querySelectorAll<HTMLElement>(FLOW_NODE_SELECTOR)].find(
    ({ dataset }) => dataset.id === editingNodeId,
  );
  if (edited) return [edited];

  return anchors
    .map((anchor) => findAnchorElement(anchor)?.closest<HTMLElement>(FLOW_NODE_SELECTOR) ?? null)
    .filter((element) => element !== null);
};

export const isClearOfCard = (element: Element): boolean => {
  const box = element.getBoundingClientRect();
  const canvas = element.closest(CANVAS_ANCHOR_SELECTOR)?.getBoundingClientRect();
  const card = document.querySelector(TOUR_CARD_SELECTOR)?.getBoundingClientRect();
  const { y, height } = readUsableArea();
  const isVisible = (!canvas || isInside(box, canvas)) && box.top >= y && box.bottom <= y + height;

  return isVisible && !(card && overlaps(box, card));
};

export const readCoveredHeight = (): number => {
  const canvas = findAnchorElement('canvas')?.getBoundingClientRect();
  const { y, height } = readUsableArea();

  return canvas ? Math.max(canvas.bottom - y - height, 0) : 0;
};

export const isScrolledIntoView = (element: Element, box = element.getBoundingClientRect()): boolean => {
  const parent = element.parentElement;
  if (!parent) {
    const { y, height } = readUsableArea();

    return box.top >= y && box.bottom <= y + height;
  }

  const { overflowX, overflowY } = getComputedStyle(parent);
  const bounds = parent.getBoundingClientRect();
  const fitsHeight =
    !SCROLLING_OVERFLOW_VALUES.has(overflowY) || (box.top >= bounds.top && box.bottom <= bounds.bottom);
  const fitsWidth = !SCROLLING_OVERFLOW_VALUES.has(overflowX) || (box.left >= bounds.left && box.right <= bounds.right);

  return fitsHeight && fitsWidth && isScrolledIntoView(parent, box);
};

export const sameGeometry = (first: ITourGeometry, second: ITourGeometry): boolean =>
  first.anchor === second.anchor &&
  sameRect(first.rect, second.rect) &&
  sameRect(first.blocked, second.blocked) &&
  sameRects(first.lit, second.lit) &&
  sameRects(first.open, second.open);
