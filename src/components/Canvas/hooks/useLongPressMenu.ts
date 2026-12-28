'use client';

import { useStoreApi } from '@xyflow/react';
import { type RefObject, useEffect } from 'react';

import type { ITouchPress } from '@interfaces';
import { FLOW_NODE_SELECTOR } from '@constants';
import { selectOnlyNode } from '@/lib/canvas/actions';
import { useCanvasStore, usePermissionsStore } from '@/lib/stores';
import { leaveActiveField } from '@/lib/utils';

import {
  DRAGGABLE_NODE_SELECTOR,
  FLOW_SURFACE_SELECTOR,
  LONG_PRESS_IGNORED_SELECTOR,
  LONG_PRESS_MS,
  TOUCH_MOVE_TOLERANCE_PX,
} from '../consts';
import { canOpenMenu } from '../utils';

const readNodeId = (target: Element): string | null =>
  target.closest(FLOW_NODE_SELECTOR)?.getAttribute('data-id') ?? null;

const hasMenu = (target: Element): boolean => {
  const nodeId = readNodeId(target);
  const pressedNode = useCanvasStore.getState().nodes.find((node) => node.id === nodeId);

  return canOpenMenu(usePermissionsStore.getState(), pressedNode);
};

const isSecondFingerOnDrag = ({ touches, target }: TouchEvent): boolean =>
  touches.length > 1 && target instanceof Element && target.closest(DRAGGABLE_NODE_SELECTOR) !== null;

export const useLongPressMenu = (surfaceRef: RefObject<HTMLElement | null>): void => {
  const storeApi = useStoreApi();

  useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface) return;

    let press: ITouchPress | null = null;
    let isMouse = true;
    let isMenuRequested = false;
    let isReplaying = false;

    const isOnFlow = (target: EventTarget | null): target is Element =>
      target instanceof Element && surface.contains(target) && target.closest(FLOW_SURFACE_SELECTOR) !== null;

    const cancelPress = () => {
      if (press) window.clearTimeout(press.timer);
      press = null;
    };

    const claimPress = (target: Element) => {
      cancelPress();
      isMenuRequested = true;
      leaveActiveField();
      selectOnlyNode(readNodeId(target));
      storeApi.setState({ userSelectionActive: false, userSelectionRect: null });
    };

    const requestMenu = (target: Element, x: number, y: number) => {
      if (!hasMenu(target)) return;

      claimPress(target);

      isReplaying = true;
      target.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: x, clientY: y }));
      isReplaying = false;
    };

    const handlePointerDown = (event: PointerEvent) => {
      cancelPress();
      isMouse = event.pointerType === 'mouse';
      if (event.isPrimary) isMenuRequested = false;

      const { target, clientX: x, clientY: y, pointerId } = event;
      if (isMouse || !event.isPrimary || !isOnFlow(target) || target.closest(LONG_PRESS_IGNORED_SELECTOR)) return;

      press = { pointerId, x, y, timer: window.setTimeout(() => requestMenu(target, x, y), LONG_PRESS_MS) };
    };

    const handlePointerMove = (event: PointerEvent) => {
      if (press?.pointerId !== event.pointerId) return;
      if (Math.hypot(event.clientX - press.x, event.clientY - press.y) > TOUCH_MOVE_TOLERANCE_PX) cancelPress();
    };

    const handleContextMenu = (event: MouseEvent) => {
      if (isReplaying || isMouse || !isOnFlow(event.target)) return;

      cancelPress();
      if (isMenuRequested) {
        event.preventDefault();
        event.stopPropagation();

        return;
      }
      if (event.target.closest(LONG_PRESS_IGNORED_SELECTOR)) {
        event.stopPropagation();

        return;
      }

      if (hasMenu(event.target)) claimPress(event.target);
    };

    const handleMouseMove = (event: MouseEvent) => {
      if (isMenuRequested && event.buttons !== 0) event.stopImmediatePropagation();
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (isMenuRequested || isSecondFingerOnDrag(event)) event.stopPropagation();
    };

    const handleTouchEnd = (event: TouchEvent) => {
      if (isMenuRequested && event.cancelable) event.preventDefault();
    };

    const handleClick = (event: MouseEvent) => {
      if (isMouse || !isMenuRequested || event.detail === 0) return;

      isMenuRequested = false;
      event.preventDefault();
      event.stopPropagation();
    };

    const listeners = new AbortController();
    const capture = { capture: true, signal: listeners.signal };
    const activeCapture = { ...capture, passive: false };

    window.addEventListener('pointerdown', handlePointerDown, capture);
    window.addEventListener('pointermove', handlePointerMove, capture);
    window.addEventListener('pointerup', cancelPress, capture);
    window.addEventListener('pointercancel', cancelPress, capture);
    window.addEventListener('contextmenu', handleContextMenu, capture);
    window.addEventListener('click', handleClick, capture);
    window.addEventListener('mousemove', handleMouseMove, capture);
    surface.addEventListener('touchmove', handleTouchMove, capture);
    surface.addEventListener('touchend', handleTouchEnd, activeCapture);

    return () => {
      cancelPress();
      listeners.abort();
    };
  }, [surfaceRef, storeApi]);
};
