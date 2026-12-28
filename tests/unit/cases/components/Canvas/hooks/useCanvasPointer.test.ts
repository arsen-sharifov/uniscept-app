import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { IUseCanvasPointerResult } from '@interfaces';
import { COARSE_POINTER_QUERY } from '@constants';
import { reactPointer, stubMediaQueries } from '@mocks/browser';
import { OPEN_NODE_MENU } from '@mocks/canvas';
import { useCanvasPointer } from '@/components/Canvas/hooks';
import { useCanvasStore } from '@/lib/stores';

let pointer: { current: IUseCanvasPointerResult };

beforeEach(() => {
  pointer = renderHook(() => useCanvasPointer()).result;
});

afterEach(() => {
  useCanvasStore.getState().clearCanvas();
  vi.unstubAllGlobals();
});

describe('useCanvasPointer', () => {
  describe('GIVEN a canvas nobody has touched yet', () => {
    describe('WHEN it renders', () => {
      test('THEN it expects a mouse', () => {
        expect(pointer.current.isTouch).toBe(false);
      });
    });

    describe('WHEN a finger presses it for the first time', () => {
      beforeEach(() => {
        act(() => pointer.current.trackPress(reactPointer('touch')));
      });

      test('THEN it is known as touch before the tap ends', () => {
        expect(pointer.current.isTouch).toBe(true);
        expect(pointer.current.wasBusyOnPress()).toBe(false);
      });
    });

    describe('WHEN a mouse moves over it after a finger', () => {
      beforeEach(() => {
        act(() => pointer.current.trackPress(reactPointer('touch')));
        act(() => pointer.current.trackMove(reactPointer('mouse')));
      });

      test('THEN it is ready for the mouse before the click', () => {
        expect(pointer.current.isTouch).toBe(false);
      });
    });

    describe('WHEN a press lands while a node is being edited and the editor closes', () => {
      beforeEach(() => {
        useCanvasStore.setState({ editingNodeId: 'n1' });
        act(() => pointer.current.trackPress(reactPointer('touch')));
        useCanvasStore.setState({ editingNodeId: null });
      });

      test('THEN the press is remembered as one that left the editor', () => {
        expect(pointer.current.wasBusyOnPress()).toBe(true);
      });
    });

    describe('WHEN a press lands while the comments are open', () => {
      beforeEach(() => {
        useCanvasStore.setState({ openCommentsNodeId: 'n1' });
        act(() => pointer.current.trackPress(reactPointer('touch')));
      });

      test('THEN the press is remembered as one that closes them', () => {
        expect(pointer.current.wasBusyOnPress()).toBe(true);
      });
    });

    describe('WHEN a press lands while the reference search is open', () => {
      beforeEach(() => {
        useCanvasStore.setState({ referenceSearchPosition: { x: 0, y: 0 } });
        act(() => pointer.current.trackPress(reactPointer('touch')));
      });

      test('THEN the press is remembered as one that closes it', () => {
        expect(pointer.current.wasBusyOnPress()).toBe(true);
      });
    });

    describe('WHEN a press lands while a menu is open and the menu closes', () => {
      beforeEach(() => {
        useCanvasStore.setState({ contextMenu: OPEN_NODE_MENU });
        act(() => pointer.current.trackPress(reactPointer('touch')));
        useCanvasStore.setState({ contextMenu: null });
      });

      test('THEN the press is remembered as one that closed it', () => {
        expect(pointer.current.wasBusyOnPress()).toBe(true);
      });
    });

    describe('WHEN a pen of a computer with a mouse presses it', () => {
      beforeEach(() => {
        act(() => pointer.current.trackPress(reactPointer('pen')));
      });

      test('THEN it keeps working like a mouse', () => {
        expect(pointer.current.isTouch).toBe(false);
      });
    });
  });

  describe('GIVEN a tablet', () => {
    beforeEach(() => {
      stubMediaQueries().change(COARSE_POINTER_QUERY, true);
    });

    describe('WHEN a pen presses the canvas', () => {
      beforeEach(() => {
        act(() => pointer.current.trackPress(reactPointer('pen')));
      });

      test('THEN it works like a finger', () => {
        expect(pointer.current.isTouch).toBe(true);
      });
    });
  });
});
