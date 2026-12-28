import { act, renderHook } from '@testing-library/react';
import { ReactFlowProvider, type Transform, type Viewport, useStoreApi } from '@xyflow/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { REDUCED_MOTION_QUERY } from '@constants';
import {
  elementAt,
  rectAt,
  stubAnimationFrame,
  stubMediaQueries,
  stubProperty,
  stubVisualViewport,
} from '@mocks/browser';
import { THREAD_ID } from '@mocks/canvas';
import {
  COMMENTS_SHEET_RECT,
  COVERED_CONTROLS_RECT,
  COVERED_NODE_RECT,
  COVERED_NODE_SHIFT,
  HIDDEN_NODE_PART_PX,
  KEYBOARD_VIEW,
  LAST_FRAME_SHARE,
  NODE_UNDER_SHEET_SHIFT,
  PHONE_CANVAS_RECT,
  PHONE_VIEW,
  READING_VIEWPORT,
  RESIZED_VIEW,
  SMALL_NODE_RECT,
  VIEW,
  ZOOMED_OUT_VIEWPORT,
} from '@mocks/geometry';
import { NODE_ENLARGE_BELOW_ZOOM, NODE_ENLARGE_DURATION_MS, NODE_REVEAL_MARGIN_PX } from '@/components/Canvas/consts';
import { useNodeReveal } from '@/components/Canvas/hooks';
import { keepViewportCenter } from '@/components/Canvas/utils';
import { recallViewport, rememberViewport } from '@/lib/canvas';
import { useCanvasStore } from '@/lib/stores';

let surface: HTMLElement;
let field: HTMLElement;
let outsideField: HTMLElement;
let visualViewport: ReturnType<typeof stubVisualViewport>;
let frames: ReturnType<typeof stubAnimationFrame>;
let flow: { current: ReturnType<typeof useStoreApi> };
let rerender: (props: { threadId: string; shouldEnlarge?: boolean }) => void;
let unmount: () => void;

const moveTo = (transform: Transform) => act(() => flow.current.setState({ transform }));

const openKeyboard = () => act(() => visualViewport.resize(KEYBOARD_VIEW));

const closeKeyboard = () => act(() => visualViewport.resize(PHONE_VIEW));

beforeEach(() => {
  stubProperty(window, 'innerWidth', PHONE_VIEW.width);
  stubProperty(window, 'innerHeight', PHONE_VIEW.height);
  visualViewport = stubVisualViewport();
  frames = stubAnimationFrame();

  surface = elementAt({}, PHONE_CANVAS_RECT);
  const flowViewport = elementAt({ class: 'react-flow__viewport' }, PHONE_CANVAS_RECT);
  const node = elementAt({ class: 'react-flow__node', 'data-id': 'n1' }, COVERED_NODE_RECT);
  field = elementAt({}, COVERED_NODE_RECT, 'textarea');
  outsideField = elementAt({}, COVERED_NODE_RECT, 'input');
  node.append(field);
  flowViewport.append(node);
  surface.append(flowViewport);
  document.body.append(surface, outsideField);

  ({
    result: flow,
    rerender,
    unmount,
  } = renderHook(
    ({ threadId, shouldEnlarge = false }: { threadId: string; shouldEnlarge?: boolean }) => {
      useNodeReveal({ current: surface }, { threadId, shouldEnlarge });

      return useStoreApi();
    },
    { wrapper: ReactFlowProvider, initialProps: { threadId: THREAD_ID } },
  ));
  flow.current.setState({
    ...VIEW,
    transform: [40, 30, 1],
    panZoom: {
      setViewport: ({ x, y, zoom }: Viewport) => flow.current.setState({ transform: [x, y, zoom] }),
    } as never,
  });
});

afterEach(() => {
  document.body.replaceChildren();
  useCanvasStore.getState().clearCanvas();
  vi.unstubAllGlobals();
});

describe('useNodeReveal', () => {
  describe('GIVEN a node being edited where the keyboard will be', () => {
    beforeEach(() => {
      field.focus();
    });

    describe('WHEN the keyboard opens', () => {
      beforeEach(() => {
        openKeyboard();
      });

      test('THEN the canvas pans until the node shows', () => {
        expect(flow.current.getState().transform).toEqual([40, 30 + COVERED_NODE_SHIFT, 1]);
      });
    });

    describe('WHEN the keyboard opens and closes', () => {
      beforeEach(() => {
        openKeyboard();
        closeKeyboard();
      });

      test('THEN the canvas goes back to where it was', () => {
        expect(flow.current.getState().transform).toEqual([40, 30, 1]);
      });
    });

    describe('WHEN the user pans the canvas before the keyboard closes', () => {
      beforeEach(() => {
        openKeyboard();
        moveTo([300, 200, 1]);
        closeKeyboard();
      });

      test('THEN their place is kept', () => {
        expect(flow.current.getState().transform).toEqual([300, 200, 1]);
      });
    });

    describe('WHEN the screen turns before the keyboard closes', () => {
      beforeEach(() => {
        const applied = { x: 40, y: 30 + COVERED_NODE_SHIFT, zoom: 1 };
        const { x, y, zoom } = keepViewportCenter(applied, VIEW, RESIZED_VIEW);
        openKeyboard();
        act(() => flow.current.setState({ ...RESIZED_VIEW, transform: [x, y, zoom] }));
        closeKeyboard();
      });

      test('THEN the canvas goes back to where it was, centered on the new screen', () => {
        const { x, y, zoom } = keepViewportCenter({ x: 40, y: 30, zoom: 1 }, VIEW, RESIZED_VIEW);

        expect(flow.current.getState().transform).toEqual([x, y, zoom]);
      });
    });

    describe('WHEN the canvas goes away with the keyboard open', () => {
      beforeEach(() => {
        openKeyboard();
        rememberViewport(THREAD_ID, { x: 40, y: 30 + COVERED_NODE_SHIFT, zoom: 1 });
        unmount();
      });

      test('THEN the thread remembers the place from before the keyboard', () => {
        expect(recallViewport(THREAD_ID)).toEqual({ x: 40, y: 30, zoom: 1 });
      });
    });

    describe('WHEN another thread opens with the keyboard open', () => {
      beforeEach(() => {
        openKeyboard();
        rememberViewport(THREAD_ID, { x: 40, y: 30 + COVERED_NODE_SHIFT, zoom: 1 });
        rerender({ threadId: 'thread-2' });
      });

      test('THEN only the left thread remembers the place from before the keyboard', () => {
        expect(recallViewport(THREAD_ID)).toEqual({ x: 40, y: 30, zoom: 1 });
        expect(recallViewport('thread-2')).toBeUndefined();
      });
    });

    describe('WHEN the canvas goes away after the user panned it', () => {
      beforeEach(() => {
        openKeyboard();
        rememberViewport(THREAD_ID, { x: 300, y: 200, zoom: 1 });
        unmount();
      });

      test('THEN the thread remembers their place', () => {
        expect(recallViewport(THREAD_ID)).toEqual({ x: 300, y: 200, zoom: 1 });
      });
    });
  });

  describe('GIVEN a node with save and cancel buttons under the edge of the canvas and no keyboard', () => {
    beforeEach(() => {
      const controlsBottom = COVERED_CONTROLS_RECT.top + COVERED_CONTROLS_RECT.height;
      vi.spyOn(surface, 'getBoundingClientRect').mockReturnValue(
        rectAt({ ...PHONE_CANVAS_RECT, height: controlsBottom - PHONE_CANVAS_RECT.top }),
      );
      field.parentElement?.append(elementAt({ 'data-editor-controls': '' }, COVERED_CONTROLS_RECT));
      field.focus();
      act(() => frames.flush());
    });

    describe('WHEN the editing starts', () => {
      test('THEN the canvas pans until the buttons show', () => {
        expect(flow.current.getState().transform).toEqual([40, 30 - NODE_REVEAL_MARGIN_PX, 1]);
      });
    });

    describe('WHEN the editing ends', () => {
      beforeEach(() => {
        field.blur();
        act(() => frames.flush());
      });

      test('THEN the canvas goes back to where it was', () => {
        expect(flow.current.getState().transform).toEqual([40, 30, 1]);
      });
    });
  });

  describe('GIVEN a node that was added past the edge of the canvas', () => {
    beforeEach(() => {
      const nodeBottom = COVERED_NODE_RECT.top + COVERED_NODE_RECT.height;
      const node = field.parentElement!;
      vi.spyOn(surface, 'getBoundingClientRect').mockReturnValue(
        rectAt({ ...PHONE_CANVAS_RECT, height: nodeBottom - HIDDEN_NODE_PART_PX }),
      );
      vi.spyOn(node, 'getBoundingClientRect').mockImplementation(() =>
        rectAt({ ...COVERED_NODE_RECT, top: COVERED_NODE_RECT.top + flow.current.getState().transform[1] - 30 }),
      );
      node.append(elementAt({ 'data-editor-controls': '' }, COVERED_CONTROLS_RECT));
      field.focus();
      act(() => frames.flush());
    });

    describe('WHEN the editing ends', () => {
      beforeEach(() => {
        field.blur();
        act(() => frames.flush());
      });

      test('THEN the canvas goes back only as far as the node stays in sight', () => {
        expect(flow.current.getState().transform).toEqual([40, 30 - HIDDEN_NODE_PART_PX - NODE_REVEAL_MARGIN_PX, 1]);
      });
    });
  });

  describe('GIVEN a node under the sheet with its comments', () => {
    beforeEach(() => {
      document.body.append(elementAt({ 'data-comments-sheet': '' }, COMMENTS_SHEET_RECT));
      act(() => useCanvasStore.setState({ openCommentsNodeId: 'n1' }));
      act(() => frames.flush());
    });

    describe('WHEN the comments open', () => {
      test('THEN the canvas pans until the node shows above the sheet', () => {
        expect(flow.current.getState().transform).toEqual([40, 30 + NODE_UNDER_SHEET_SHIFT, 1]);
      });
    });

    describe('WHEN the comments close', () => {
      beforeEach(() => {
        act(() => useCanvasStore.setState({ openCommentsNodeId: null }));
        act(() => frames.flush());
      });

      test('THEN the canvas goes back to where it was', () => {
        expect(flow.current.getState().transform).toEqual([40, 30, 1]);
      });
    });
  });

  describe('GIVEN a zoomed-out canvas on a touch screen', () => {
    const { x, y, zoom } = ZOOMED_OUT_VIEWPORT;
    const reading = [READING_VIEWPORT.x, READING_VIEWPORT.y, READING_VIEWPORT.zoom];

    const settle = () =>
      act(() => {
        vi.advanceTimersByTime(NODE_ENLARGE_DURATION_MS);
        frames.flush();
      });

    const startEditing = () => {
      field.focus();
      act(() => frames.flush());
      settle();
    };

    const endEditing = () => {
      field.blur();
      act(() => frames.flush());
      settle();
    };

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      const node = field.parentElement!;
      vi.spyOn(node, 'getBoundingClientRect').mockReturnValue(rectAt(SMALL_NODE_RECT));
      node.append(elementAt({ 'data-editor-controls': '' }, SMALL_NODE_RECT));
      rerender({ threadId: THREAD_ID, shouldEnlarge: true });
      moveTo([x, y, zoom]);
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    describe('WHEN the editing of a small node starts', () => {
      beforeEach(() => {
        startEditing();
      });

      test('THEN the canvas enlarges the node to be read', () => {
        expect(flow.current.getState().transform).toEqual(reading);
      });
    });

    describe('WHEN the editing ends', () => {
      beforeEach(() => {
        startEditing();
        endEditing();
      });

      test('THEN the canvas goes back to its earlier size and place', () => {
        expect(flow.current.getState().transform).toEqual([x, y, zoom]);
      });
    });

    describe('WHEN the enlarged node has to move from under the keyboard and its editing ends', () => {
      const show = (viewport: Viewport) =>
        flow.current.setState({ transform: [viewport.x, viewport.y, viewport.zoom] });

      const readNodeRect = () =>
        rectAt(flow.current.getState().transform[2] > NODE_ENLARGE_BELOW_ZOOM ? COVERED_NODE_RECT : SMALL_NODE_RECT);

      const setViewport = (viewport: Viewport, { duration }: { duration: number }) => {
        if (duration === 0) {
          show(viewport);

          return;
        }

        show({ ...viewport, zoom: viewport.zoom * LAST_FRAME_SHARE });
        window.setTimeout(() => requestAnimationFrame(() => show(viewport)), duration);
      };

      beforeEach(() => {
        flow.current.setState({ panZoom: { setViewport } as never });
        [field.parentElement!, field.nextElementSibling!].forEach((element) =>
          vi.spyOn(element, 'getBoundingClientRect').mockImplementation(readNodeRect),
        );
        openKeyboard();
        startEditing();
        field.blur();
        closeKeyboard();
        settle();
      });

      test('THEN the canvas goes back to its earlier size and place', () => {
        expect(flow.current.getState().transform).toEqual([x, y, zoom]);
      });
    });

    describe('WHEN the user moves the canvas before the editing ends', () => {
      beforeEach(() => {
        startEditing();
        moveTo([10, 20, 0.9]);
        endEditing();
      });

      test('THEN their view is kept', () => {
        expect(flow.current.getState().transform).toEqual([10, 20, 0.9]);
      });
    });

    describe('WHEN the user asked for less motion', () => {
      beforeEach(() => {
        stubMediaQueries().change(REDUCED_MOTION_QUERY, true);
        field.focus();
        act(() => frames.flush());
        act(() => vi.advanceTimersByTime(0));
      });

      test('THEN the node is enlarged as well', () => {
        expect(flow.current.getState().transform).toEqual(reading);
      });
    });
  });

  describe('GIVEN the keyboard open for a field outside the canvas', () => {
    beforeEach(() => {
      outsideField.focus();
      openKeyboard();
    });

    describe('WHEN the page settles', () => {
      beforeEach(() => {
        act(() => frames.flush());
      });

      test('THEN the canvas does not move', () => {
        expect(flow.current.getState().transform).toEqual([40, 30, 1]);
      });
    });

    describe('WHEN the focus moves to a node under the keyboard', () => {
      beforeEach(() => {
        field.focus();
        act(() => frames.flush());
      });

      test('THEN the canvas pans until the node shows', () => {
        expect(flow.current.getState().transform).toEqual([40, 30 + COVERED_NODE_SHIFT, 1]);
      });
    });
  });
});
