import { fireEvent, renderHook } from '@testing-library/react';
import { ReactFlowProvider, useStoreApi } from '@xyflow/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { PEN_POINTER, TOUCH_POINTER, listenOnPage } from '@mocks/browser';
import { THREAD_ID, canvasNode, referenceNode, selected } from '@mocks/canvas';
import { COMMENT_ACCESS, EDIT_ACCESS, READONLY_ACCESS } from '@mocks/roles';
import { LONG_PRESS_MS, TOUCH_MOVE_TOLERANCE_PX } from '@/components/Canvas/consts';
import { useLongPressMenu } from '@/components/Canvas/hooks';
import { useCanvasStore, usePermissionsStore } from '@/lib/stores';

const onMenu = vi.fn((event: Event) => event.preventDefault());
const onClick = vi.fn();
const onMove = vi.fn();
const onDrag = vi.fn();

let surface: HTMLElement;
let flow: HTMLElement;
let node: HTMLElement;
let reference: HTMLElement;
let editor: HTMLElement;
let field: HTMLElement;
let hook: ReturnType<typeof mountHook>;

const mountHook = () =>
  renderHook(
    () => {
      useLongPressMenu({ current: surface });

      return useStoreApi();
    },
    { wrapper: ReactFlowProvider },
  );

const flowNodeAt = (id: string) => {
  const element = document.createElement('div');
  element.className = 'react-flow__node';
  element.dataset.id = id;

  return element;
};

const readSelectedIds = () =>
  useCanvasStore
    .getState()
    .nodes.filter((candidate) => candidate.selected)
    .map(({ id }) => id);

const hold = (target: Element, pointer = TOUCH_POINTER) => {
  fireEvent.pointerDown(target, pointer);
  vi.advanceTimersByTime(LONG_PRESS_MS);
};

beforeEach(() => {
  vi.useFakeTimers();
  usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
  useCanvasStore
    .getState()
    .loadCanvas(THREAD_ID, { nodes: [canvasNode('n1'), selected(referenceNode('r1'))], edges: [], authors: {} });
  surface = document.createElement('div');
  flow = document.createElement('div');
  flow.className = 'react-flow';
  node = flowNodeAt('n1');
  reference = flowNodeAt('r1');
  editor = document.createElement('div');
  editor.setAttribute('contenteditable', 'true');
  field = document.createElement('input');
  flow.append(node, reference, editor, field);
  surface.append(flow);
  document.body.append(surface);
  listenOnPage({ contextmenu: onMenu, click: onClick, touchmove: onMove });
  hook = mountHook();
});

afterEach(() => {
  document.body.replaceChildren();
  useCanvasStore.getState().clearCanvas();
  usePermissionsStore.getState().clearAccess();
  vi.useRealTimers();
});

describe('useLongPressMenu', () => {
  describe('GIVEN a node that can be dragged', () => {
    beforeEach(() => {
      node.classList.add('draggable');
    });

    describe('WHEN a second finger joins the drag', () => {
      beforeEach(() => {
        fireEvent.touchMove(node, { touches: [{ identifier: 1 }, { identifier: 2 }] });
      });

      test('THEN the drag does not see the move, so it can end cleanly', () => {
        expect(onMove).not.toHaveBeenCalled();
      });
    });

    describe('WHEN one finger drags it', () => {
      beforeEach(() => {
        fireEvent.touchMove(node, { touches: [{ identifier: 1 }] });
      });

      test('THEN the drag goes on', () => {
        expect(onMove).toHaveBeenCalledOnce();
      });
    });
  });

  describe('GIVEN a finger resting on a node', () => {
    describe('WHEN it stays for the whole delay', () => {
      beforeEach(() => {
        field.focus();
        hold(node);
      });

      test('THEN the node is the only selected one', () => {
        expect(readSelectedIds()).toEqual(['n1']);
      });

      test('THEN the menu is requested once at the finger and the open field is left', () => {
        expect(onMenu).toHaveBeenCalledOnce();
        expect(onMenu.mock.calls[0]?.[0]).toMatchObject({ target: node, clientX: 100, clientY: 80 });
        expect(field).not.toHaveFocus();
      });
    });

    describe('WHEN it lifts before the delay', () => {
      beforeEach(() => {
        fireEvent.pointerDown(node, TOUCH_POINTER);
        fireEvent.pointerUp(node, TOUCH_POINTER);
        vi.advanceTimersByTime(LONG_PRESS_MS);
      });

      test('THEN no menu is requested', () => {
        expect(onMenu).not.toHaveBeenCalled();
      });
    });

    describe('WHEN it trembles within the tolerance', () => {
      beforeEach(() => {
        fireEvent.pointerDown(node, TOUCH_POINTER);
        fireEvent.pointerMove(node, { ...TOUCH_POINTER, clientX: 100 + TOUCH_MOVE_TOLERANCE_PX });
        vi.advanceTimersByTime(LONG_PRESS_MS);
      });

      test('THEN the menu is still requested', () => {
        expect(onMenu).toHaveBeenCalledOnce();
      });
    });

    describe('WHEN it moves past the tolerance', () => {
      beforeEach(() => {
        fireEvent.pointerDown(node, TOUCH_POINTER);
        fireEvent.pointerMove(node, { ...TOUCH_POINTER, clientX: 101 + TOUCH_MOVE_TOLERANCE_PX });
        vi.advanceTimersByTime(LONG_PRESS_MS);
      });

      test('THEN no menu is requested', () => {
        expect(onMenu).not.toHaveBeenCalled();
      });
    });

    describe('WHEN a second finger joins it', () => {
      beforeEach(() => {
        fireEvent.pointerDown(node, TOUCH_POINTER);
        fireEvent.pointerDown(node, { ...TOUCH_POINTER, pointerId: 2, isPrimary: false });
        vi.advanceTimersByTime(LONG_PRESS_MS);
      });

      test('THEN no menu is requested', () => {
        expect(onMenu).not.toHaveBeenCalled();
      });
    });

    describe('WHEN the browser asks for the menu by itself', () => {
      beforeEach(() => {
        fireEvent.pointerDown(node, TOUCH_POINTER);
        fireEvent.contextMenu(node);
        vi.advanceTimersByTime(LONG_PRESS_MS);
      });

      test('THEN it is requested once', () => {
        expect(onMenu).toHaveBeenCalledOnce();
      });
    });

    describe('WHEN the browser asks for the menu after it is already open', () => {
      let isNativeMenuAllowed: boolean;

      beforeEach(() => {
        hold(node);
        isNativeMenuAllowed = fireEvent.contextMenu(node);
      });

      test('THEN it is not opened twice', () => {
        expect(onMenu).toHaveBeenCalledOnce();
        expect(isNativeMenuAllowed).toBe(false);
      });
    });
  });

  describe('GIVEN a menu opened by a finger that is still down', () => {
    beforeEach(() => {
      hold(node);
    });

    describe('WHEN the finger slides', () => {
      beforeEach(() => {
        fireEvent.touchMove(node);
      });

      test('THEN the canvas does not move under the menu', () => {
        expect(onMove).not.toHaveBeenCalled();
      });
    });

    describe('WHEN the finger lifts', () => {
      let isTapAllowed: boolean;

      beforeEach(() => {
        isTapAllowed = fireEvent.touchEnd(node);
        fireEvent.click(node, { detail: 1 });
      });

      test('THEN the release clicks nothing', () => {
        expect(isTapAllowed).toBe(false);
        expect(onClick).not.toHaveBeenCalled();
      });
    });

    describe('WHEN the finger lifts and taps again', () => {
      beforeEach(() => {
        fireEvent.touchEnd(node);
        fireEvent.pointerDown(node, TOUCH_POINTER);
        fireEvent.pointerUp(node, TOUCH_POINTER);
        fireEvent.click(node, { detail: 1 });
      });

      test('THEN the new tap works', () => {
        expect(onClick).toHaveBeenCalledOnce();
      });
    });
  });

  describe('GIVEN a viewer', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', READONLY_ACCESS);
    });

    describe('WHEN a finger rests on a node and then slides', () => {
      beforeEach(() => {
        hold(node);
        fireEvent.touchMove(node);
      });

      test('THEN no menu is requested and the canvas still moves', () => {
        expect(onMenu).not.toHaveBeenCalled();
        expect(onMove).toHaveBeenCalledOnce();
      });
    });

    describe('WHEN the browser asks for the menu by itself and the finger then slides', () => {
      beforeEach(() => {
        fireEvent.pointerDown(node, TOUCH_POINTER);
        fireEvent.contextMenu(node);
        fireEvent.touchMove(node);
      });

      test('THEN the canvas still moves', () => {
        expect(onMove).toHaveBeenCalledOnce();
      });
    });

    describe('WHEN a finger rests on a reference', () => {
      beforeEach(() => {
        hold(reference);
      });

      test('THEN its menu is requested', () => {
        expect(onMenu).toHaveBeenCalledOnce();
      });
    });
  });

  describe('GIVEN a commenter', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', COMMENT_ACCESS);
    });

    describe('WHEN a finger rests on the empty canvas and then slides', () => {
      beforeEach(() => {
        hold(flow);
        fireEvent.touchMove(flow);
      });

      test('THEN no menu is requested and the canvas still moves', () => {
        expect(onMenu).not.toHaveBeenCalled();
        expect(onMove).toHaveBeenCalledOnce();
      });
    });

    describe('WHEN a finger rests on a node', () => {
      beforeEach(() => {
        hold(node);
      });

      test('THEN its menu is requested', () => {
        expect(onMenu).toHaveBeenCalledOnce();
      });
    });
  });

  describe('GIVEN a pen that began a selection on the empty canvas', () => {
    beforeEach(() => {
      hook.result.current.setState({
        userSelectionActive: true,
        userSelectionRect: { x: 100, y: 80, startX: 100, startY: 80, width: 0, height: 0 },
      });
    });

    describe('WHEN it rests for the whole delay', () => {
      beforeEach(() => {
        hold(flow, PEN_POINTER);
      });

      test('THEN the menu is requested and the selection is dropped', () => {
        expect(onMenu).toHaveBeenCalledOnce();
        expect(hook.result.current.getState()).toMatchObject({ userSelectionActive: false, userSelectionRect: null });
      });
    });
  });

  describe('GIVEN a menu opened by a pen that is still down', () => {
    beforeEach(() => {
      window.addEventListener('mousemove', onDrag, true);
      hold(node, PEN_POINTER);
    });

    afterEach(() => {
      window.removeEventListener('mousemove', onDrag, true);
    });

    describe('WHEN the pen slides', () => {
      beforeEach(() => {
        fireEvent.mouseMove(node, { buttons: 1 });
      });

      test('THEN nothing is dragged under the menu', () => {
        expect(onDrag).not.toHaveBeenCalled();
      });
    });

    describe('WHEN the pen lifts and hovers', () => {
      beforeEach(() => {
        fireEvent.mouseMove(node, { buttons: 0 });
      });

      test('THEN the move passes through', () => {
        expect(onDrag).toHaveBeenCalledOnce();
      });
    });
  });

  describe('GIVEN a finger resting in an open text editor', () => {
    describe('WHEN it stays for the whole delay and the browser selects a word', () => {
      let isSelectionAllowed: boolean;

      beforeEach(() => {
        hold(editor);
        isSelectionAllowed = fireEvent.contextMenu(editor);
      });

      test('THEN the canvas menu stays closed and the selection stays native', () => {
        expect(onMenu).not.toHaveBeenCalled();
        expect(isSelectionAllowed).toBe(true);
      });
    });
  });

  describe('GIVEN a mouse', () => {
    beforeEach(() => {
      fireEvent.pointerDown(node, { ...TOUCH_POINTER, pointerType: 'mouse' });
      vi.advanceTimersByTime(LONG_PRESS_MS);
    });

    describe('WHEN its button is held', () => {
      test('THEN no menu is requested', () => {
        expect(onMenu).not.toHaveBeenCalled();
      });
    });

    describe('WHEN it right-clicks', () => {
      beforeEach(() => {
        fireEvent.contextMenu(node);
      });

      test('THEN the request passes through', () => {
        expect(onMenu).toHaveBeenCalledOnce();
      });
    });
  });

  describe('GIVEN a canvas that went away during a press', () => {
    beforeEach(() => {
      fireEvent.pointerDown(node, TOUCH_POINTER);
      hook.unmount();
    });

    describe('WHEN the delay ends', () => {
      beforeEach(() => {
        vi.advanceTimersByTime(LONG_PRESS_MS);
      });

      test('THEN no menu is requested', () => {
        expect(onMenu).not.toHaveBeenCalled();
      });
    });
  });
});
