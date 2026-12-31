import type { Locator, Page } from '@playwright/test';

import type { IScreenPoint } from '@interfaces';

import {
  HIDDEN_HINT_STYLE,
  MIN_TAP_TARGET_PX,
  MIN_TOUCH_FONT_SIZE_PX,
  NODE_SELECTOR,
  OVERLAY_PROBE_INSET_PX,
  TAP_TARGET_SELECTOR,
  TAP_TARGET_TOLERANCE_PX,
  TEXT_FIELD_SELECTOR,
  TOUR_CARD_SELECTOR,
  VIEWPORT_SELECTOR,
} from '../consts';
import { getPane } from './canvas';

export const canScrollSideways = (scroller: Locator): Promise<boolean> =>
  scroller.evaluate((element) => element.scrollWidth > element.clientWidth);

export const readScrollingShares = (container: Locator): Promise<number[]> =>
  container.evaluate((root) =>
    [...root.querySelectorAll('*')]
      .filter(
        (element) =>
          !element.closest('[inert]') &&
          ['auto', 'scroll'].includes(getComputedStyle(element).overflowY) &&
          element.scrollHeight > element.clientHeight + 1,
      )
      .map((element) => element.clientHeight / root.clientHeight),
  );

export const readGapBelowHeader = async (page: Page, sectionSelector: string): Promise<number> => {
  const [header, section] = await Promise.all([
    page.getByRole('banner').boundingBox(),
    page.locator(sectionSelector).boundingBox(),
  ]);

  return (section?.y ?? 0) - ((header?.y ?? 0) + (header?.height ?? 0));
};

export const readTallestHeight = (elements: Locator): Promise<number> =>
  elements.evaluateAll((all) => Math.max(...all.map((element) => element.getBoundingClientRect().height)));

export const readClippedTexts = (containers: Locator, userTexts: readonly string[] = []): Promise<string[]> =>
  containers.evaluateAll((roots, shortenedTexts) => {
    const findClipper = (element: Element | null): Element | null => {
      if (!element) return null;

      const { overflowX } = getComputedStyle(element);
      if (overflowX === 'hidden' || overflowX === 'clip') return element;

      return overflowX === 'visible' ? findClipper(element.parentElement) : null;
    };
    const isScreenReaderOnly = (clipper: Element) => clipper.clientWidth <= 1;
    const isShortenedUserText = (text: Text, clipper: Element) =>
      getComputedStyle(clipper).textOverflow === 'ellipsis' && shortenedTexts.includes(text.textContent.trim());
    const isClipped = (text: Text) => {
      const clipper = findClipper(text.parentElement);
      if (!clipper || isScreenReaderOnly(clipper) || isShortenedUserText(text, clipper)) return false;

      const range = document.createRange();
      range.selectNodeContents(text);
      const textBox = range.getBoundingClientRect();
      const clipBox = clipper.getBoundingClientRect();

      return textBox.width > 0 && (textBox.left < clipBox.left - 1 || textBox.right > clipBox.right + 1);
    };

    return roots
      .flatMap((root) => [root, ...root.querySelectorAll('*')])
      .filter((element) => !element.closest('[inert]'))
      .flatMap((element) => [...element.childNodes])
      .filter((node): node is Text => node instanceof Text && node.textContent.trim() !== '' && isClipped(node))
      .map((text) => text.textContent.trim());
  }, userTexts);

export const readSmallTargets = (container: Locator): Promise<string[]> =>
  container.evaluate(
    (root, { selector, minimum }) => {
      const listWithAncestors = (element: Element | null): Element[] =>
        element ? [element, ...listWithAncestors(element.parentElement)] : [];

      const measureScale = (element: HTMLElement) =>
        element.offsetWidth > 0 ? element.getBoundingClientRect().width / element.offsetWidth : 1;

      const readAxes = (element: HTMLElement) => {
        const box = element.getBoundingClientRect();
        const scale = measureScale(element);
        const { overflowX, overflowY } = getComputedStyle(element);

        return [
          {
            overflow: overflowX,
            start: box.left + element.clientLeft * scale,
            size: element.clientWidth * scale,
            scrolled: element.scrollLeft * scale,
            content: element.scrollWidth * scale,
          },
          {
            overflow: overflowY,
            start: box.top + element.clientTop * scale,
            size: element.clientHeight * scale,
            scrolled: element.scrollTop * scale,
            content: element.scrollHeight * scale,
          },
        ];
      };

      const measureHitArea = (target: HTMLElement) => {
        const box = target.getBoundingClientRect();
        const after = getComputedStyle(target, '::after');
        const scale = measureScale(target);
        const isExtended =
          after.content !== 'none' && after.position === 'absolute' && getComputedStyle(target).overflowX === 'visible';
        const width = Math.max(box.width, isExtended ? Number.parseFloat(after.width) * scale : 0);
        const height = Math.max(box.height, isExtended ? Number.parseFloat(after.height) * scale : 0);

        return [
          { start: box.left + (box.width - width) / 2, size: width },
          { start: box.top + (box.height - height) / 2, size: height },
        ];
      };

      const measureReach = (target: HTMLElement) => {
        const boundaries = listWithAncestors(target.parentElement)
          .filter((ancestor) => ancestor instanceof HTMLElement)
          .map(readAxes);

        return measureHitArea(target).map(
          ({ start, size }, axis) =>
            boundaries
              .flatMap((axes) => axes[axis] ?? [])
              .filter(({ overflow }) => overflow !== 'visible')
              .reduce(
                (reach, boundary) => {
                  if (reach.isScrolled) return reach;

                  const isScrolled = ['auto', 'scroll'].includes(boundary.overflow) && boundary.content > boundary.size;
                  const contentStart = isScrolled ? boundary.start - boundary.scrolled : boundary.start;
                  const contentEnd = contentStart + (isScrolled ? boundary.content : boundary.size);
                  const visibleStart = Math.max(reach.start, contentStart);
                  const visibleSize = Math.min(reach.start + reach.size, contentEnd) - visibleStart;

                  return { start: visibleStart, size: Math.min(visibleSize, boundary.size), isScrolled };
                },
                { start, size, isScrolled: false },
              ).size,
        );
      };

      return [...root.querySelectorAll<HTMLElement>(selector)]
        .filter(
          (target) =>
            !target.closest('[inert]') &&
            target.checkVisibility({ visibilityProperty: true }) &&
            target.offsetWidth > 1,
        )
        .map((target) => ({
          name: target.getAttribute('aria-label') ?? (target.textContent.trim() || target.id),
          sizes: measureReach(target),
        }))
        .filter(({ sizes }) => sizes.some((size) => size < minimum))
        .map(({ name, sizes }) => `${name} ${sizes.map((size) => size.toFixed(1)).join('x')}`);
    },
    { selector: TAP_TARGET_SELECTOR, minimum: MIN_TAP_TARGET_PX - TAP_TARGET_TOLERANCE_PX },
  );

export const readSmallFields = (container: Locator): Promise<string[]> =>
  container.evaluate(
    (root, { selector, minimum }) =>
      [...root.querySelectorAll(selector)]
        .map((field) => ({
          name: field.getAttribute('aria-label') ?? field.id,
          size: Number.parseFloat(getComputedStyle(field).fontSize),
        }))
        .filter(({ size }) => size < minimum)
        .map(({ name, size }) => `${name} ${size}px`),
    { selector: TEXT_FIELD_SELECTOR, minimum: MIN_TOUCH_FONT_SIZE_PX },
  );

export const isHintPainted = async (field: Locator): Promise<boolean> => {
  const shown = await field.screenshot();
  const hidden = await field.screenshot({ style: HIDDEN_HINT_STYLE });

  return !shown.equals(hidden);
};

export const readPoint = async (target: Locator, share: IScreenPoint = { x: 0.5, y: 0.5 }): Promise<IScreenPoint> => {
  const box = await target.boundingBox();

  if (!box) throw new Error('The target is not laid out');

  return { x: box.x + box.width * share.x, y: box.y + box.height * share.y };
};

export const countRows = (elements: Locator): Promise<number> =>
  elements.evaluateAll((all) => new Set(all.map((element) => Math.round(element.getBoundingClientRect().top))).size);

export const isCovering = async (covers: Locator, target: Locator): Promise<boolean> => {
  const [boxes, targetBox] = await Promise.all([
    covers.evaluateAll((elements) => elements.map((element) => element.getBoundingClientRect().toJSON())),
    target.boundingBox(),
  ]);

  if (boxes.length === 0 || !targetBox) throw new Error('The elements to compare are not laid out');

  return boxes.some(
    ({ left, top, right, bottom }) =>
      left < targetBox.x + targetBox.width &&
      right > targetBox.x &&
      top < targetBox.y + targetBox.height &&
      bottom > targetBox.y,
  );
};

export const measureGap = async (first: Locator, second: Locator): Promise<number> => {
  const [from, to] = await Promise.all([first.boundingBox(), second.boundingBox()]);

  if (!from || !to) throw new Error('The elements to compare are not laid out');

  return Math.hypot(
    Math.max(0, from.x - to.x - to.width, to.x - from.x - from.width),
    Math.max(0, from.y - to.y - to.height, to.y - from.y - from.height),
  );
};

export const countNodesUnderTourCard = (page: Page): Promise<number> =>
  page.evaluate(
    ({ cardSelector, nodeSelector }) => {
      const card = document.querySelector(cardSelector)?.getBoundingClientRect();
      if (!card) return 0;

      return [...document.querySelectorAll(nodeSelector)]
        .map((node) => node.getBoundingClientRect())
        .filter(
          (node) =>
            node.left < card.right && node.right > card.left && node.top < card.bottom && node.bottom > card.top,
        ).length;
    },
    { cardSelector: TOUR_CARD_SELECTOR, nodeSelector: NODE_SELECTOR },
  );

export const measureCanvasWidth = (page: Page): Promise<number> => getPane(page).evaluate((pane) => pane.clientWidth);

export const measureOffsetFromCanvasCenter = async (page: Page, target: Locator): Promise<IScreenPoint> => {
  const [pane, box] = await Promise.all([getPane(page).boundingBox(), target.boundingBox()]);

  if (!pane || !box) throw new Error('The canvas or its node is not laid out');

  return {
    x: box.x + box.width / 2 - (pane.x + pane.width / 2),
    y: box.y + box.height / 2 - (pane.y + pane.height / 2),
  };
};

export const measureDistance = (from: IScreenPoint, to: IScreenPoint): number =>
  Math.hypot(to.x - from.x, to.y - from.y);

export const readCanvasZoom = (page: Page): Promise<number> =>
  page.locator(VIEWPORT_SELECTOR).evaluate((viewport) => new DOMMatrixReadOnly(getComputedStyle(viewport).transform).a);

export const countCoveredPoints = (overlay: Locator): Promise<number> =>
  overlay.evaluate((element, inset) => {
    const box = element.getBoundingClientRect();
    const columns = [box.left + inset, box.left + box.width / 2, box.right - inset];
    const rows = [box.top + inset, box.top + box.height / 2, box.bottom - inset];

    return columns
      .flatMap((x) => rows.map((y) => document.elementFromPoint(x, y)))
      .filter((hit) => !hit || !element.contains(hit)).length;
  }, OVERLAY_PROBE_INSET_PX);
