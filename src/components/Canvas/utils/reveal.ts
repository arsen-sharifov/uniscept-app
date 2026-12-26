'use client';

import type { Viewport, XYPosition } from '@xyflow/react';

import type { IRect, IRevealedViewport, ISize } from '@interfaces';
import { EDITOR_CONTROLS_SELECTOR, FLOW_NODE_SELECTOR, TOUR_CARD_SELECTOR } from '@constants';
import { clampToArea, cutFromArea, isTypingTarget, overlaps, readUsableArea, readVisibleViewport } from '@/lib/utils';

import {
  BAR_STRIP_SELECTOR,
  COMMENTS_SHEET_SELECTOR,
  FLOW_VIEWPORT_SELECTOR,
  NODE_CARD_SELECTOR,
  NODE_READING_ZOOM,
  NODE_REVEAL_MARGIN_PX,
} from '../consts';

const rectFrom = (left: number, top: number, right: number, bottom: number): IRect => ({
  x: left,
  y: top,
  width: right - left,
  height: bottom - top,
});

const intersect = (first: IRect, second: IRect): IRect =>
  rectFrom(
    Math.max(first.x, second.x),
    Math.max(first.y, second.y),
    Math.min(first.x + first.width, second.x + second.width),
    Math.min(first.y + first.height, second.y + second.height),
  );

const unite = (first: IRect, second: IRect): IRect =>
  rectFrom(
    Math.min(first.x, second.x),
    Math.min(first.y, second.y),
    Math.max(first.x + first.width, second.x + second.width),
    Math.max(first.y + first.height, second.y + second.height),
  );

const readRect = (target: Element | Range): IRect => {
  const { left, top, width, height } = target.getBoundingClientRect();

  return { x: left, y: top, width, height };
};

const readControlsRect = (field: Element): IRect | null => {
  const controls = field.closest(NODE_CARD_SELECTOR)?.querySelector(EDITOR_CONTROLS_SELECTOR);
  const rect = controls ? readRect(controls) : null;

  return rect && rect.height > 0 ? rect : null;
};

const uniteWithControls = (rect: IRect, field: Element): IRect => {
  const controlsRect = readControlsRect(field);

  return controlsRect ? unite(rect, controlsRect) : rect;
};

const readCaretRect = (field: Element): IRect => {
  const selection = document.getSelection();
  if (!selection?.focusNode || !field.contains(selection.focusNode)) return readRect(field);

  const range = document.createRange();
  range.setStart(selection.focusNode, selection.focusOffset);
  const caret = readRect(range);
  if (caret.height > 0) return caret;

  return readRect(range.startContainer instanceof Element ? range.startContainer : field);
};

const isFitting = (rect: IRect, room: ISize): boolean => rect.width <= room.width && rect.height <= room.height;

const readTargetRect = (field: Element, room: ISize): IRect => {
  const node = uniteWithControls(readRect(findNodeCard(field)), field);
  if (isFitting(node, room)) return node;

  const caret = readCaretRect(field);
  const caretWithControls = uniteWithControls(caret, field);

  return isFitting(caretWithControls, room) ? caretWithControls : caret;
};

const readAreaAround = (surface: Element, obstacles: readonly string[]): IRect =>
  obstacles
    .flatMap((selector) => document.querySelector(selector) ?? [])
    .reduce((area, obstacle) => cutFromArea(area, readRect(obstacle)), intersect(readUsableArea(), readRect(surface)));

const readRevealArea = (surface: Element): IRect =>
  readAreaAround(surface, [TOUR_CARD_SELECTOR, COMMENTS_SHEET_SELECTOR, BAR_STRIP_SELECTOR]);

export const findNodeElement = (surface: Element, nodeId: string): Element | null =>
  surface.querySelector(`${FLOW_NODE_SELECTOR}[data-id="${CSS.escape(nodeId)}"]`);

export const isCoveredBy = (target: Element, cover: Element): boolean => overlaps(readRect(target), readRect(cover));

export const findRevealTarget = (surface: Element, commentedNodeId: string | null): Element | null => {
  const focused = document.activeElement;
  const isCanvasField =
    isTypingTarget(focused) && surface.contains(focused) && focused.closest(FLOW_VIEWPORT_SELECTOR) !== null;

  if (isCanvasField) return readVisibleViewport().isKeyboardOpen || readControlsRect(focused) ? focused : null;
  if (!commentedNodeId || !document.querySelector(COMMENTS_SHEET_SELECTOR)) return null;

  return findNodeElement(surface, commentedNodeId);
};

export const findNodeCard = (target: Element): Element => target.closest(NODE_CARD_SELECTOR) ?? target;

export const enlargeToRead = (card: Element, surface: Element, { x, y, zoom }: Viewport): Viewport => {
  const area = readRevealArea(surface);
  const frame = readRect(surface);
  const shown = readRect(card);
  const room = area.width - NODE_REVEAL_MARGIN_PX * 2;
  const nextZoom = Math.min(NODE_READING_ZOOM, (room * zoom) / shown.width);
  const ratio = nextZoom / zoom;

  return {
    x: area.x + area.width / 2 - frame.x - (shown.x + shown.width / 2 - frame.x - x) * ratio,
    y: area.y + area.height / 2 - frame.y - (shown.y + shown.height / 2 - frame.y - y) * ratio,
    zoom: nextZoom,
  };
};

export const readRevealShift = (field: Element, surface: Element): XYPosition => {
  const area = readRevealArea(surface);
  const room = {
    width: area.width - NODE_REVEAL_MARGIN_PX * 2,
    height: area.height - NODE_REVEAL_MARGIN_PX * 2,
  };
  const target = readTargetRect(field, room);
  const position = clampToArea(target, target, area, NODE_REVEAL_MARGIN_PX);

  return { x: Math.round(position.x - target.x), y: Math.round(position.y - target.y) };
};

export const returnWithCard = ({ origin, applied, card }: IRevealedViewport, surface: Element): Viewport => {
  if (!card.isConnected) return origin;

  const area = readAreaAround(surface, [BAR_STRIP_SELECTOR]);
  const frame = readRect(surface);
  const shown = readRect(card);
  const ratio = origin.zoom / applied.zoom;
  const returned = {
    x: frame.x + (shown.x - frame.x - applied.x) * ratio + origin.x,
    y: frame.y + (shown.y - frame.y - applied.y) * ratio + origin.y,
    width: shown.width * ratio,
    height: shown.height * ratio,
  };
  if (!isFitting(returned, area)) return origin;

  const edge = clampToArea(returned, returned, area, 0);
  if (edge.x === returned.x && edge.y === returned.y) return origin;

  const position = clampToArea(returned, returned, area, NODE_REVEAL_MARGIN_PX);

  return { ...origin, x: origin.x + position.x - returned.x, y: origin.y + position.y - returned.y };
};

export const isSameViewport = (first: Viewport, second: Viewport): boolean =>
  Math.abs(first.x - second.x) < 1 && Math.abs(first.y - second.y) < 1 && first.zoom === second.zoom;
