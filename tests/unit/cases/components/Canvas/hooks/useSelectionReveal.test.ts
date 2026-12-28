import { act, renderHook } from '@testing-library/react';
import { ReactFlowProvider, type Viewport, useStoreApi } from '@xyflow/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { REDUCED_MOTION_QUERY } from '@constants';
import { elementAt, stubMediaQueries, stubProperty } from '@mocks/browser';
import { THREAD_ID, canvasNode, selected } from '@mocks/canvas';
import {
  COMMENTS_SHEET_RECT,
  COVERED_NODE_RECT,
  NODE_UNDER_SHEET_SHIFT,
  PHONE_CANVAS_RECT,
  PHONE_VIEW,
  VISIBLE_NODE_RECT,
} from '@mocks/geometry';
import { SELECTION_REVEAL_DELAY_MS, SELECTION_REVEAL_DURATION_MS } from '@/components/Canvas/consts';
import { useSelectionReveal } from '@/components/Canvas/hooks';
import { useCanvasStore } from '@/lib/stores';

const setViewport = vi.fn((_viewport: Viewport, _options?: { duration?: number }) => Promise.resolve(true));

let surface: HTMLElement;
let strip: HTMLElement;
let media: ReturnType<typeof stubMediaQueries>;
let flow: { current: ReturnType<typeof useStoreApi> };

const selectNode = (id: string, dragging = false) =>
  act(() =>
    useCanvasStore.setState(({ nodes }) => ({
      nodes: nodes.map((node) => (node.id === id ? { ...selected(node), dragging } : { ...node, selected: false })),
    })),
  );

const wait = (durationMs: number) => act(() => vi.advanceTimersByTime(durationMs));

beforeEach(() => {
  vi.useFakeTimers();
  stubProperty(window, 'innerWidth', PHONE_VIEW.width);
  stubProperty(window, 'innerHeight', PHONE_VIEW.height);
  media = stubMediaQueries();
  useCanvasStore.setState({ threadId: THREAD_ID, hydrated: true, nodes: [canvasNode('low'), canvasNode('high')] });

  surface = elementAt({}, PHONE_CANVAS_RECT);
  surface.append(
    elementAt({ class: 'react-flow__node', 'data-id': 'low' }, COVERED_NODE_RECT),
    elementAt({ class: 'react-flow__node', 'data-id': 'high' }, VISIBLE_NODE_RECT),
  );
  strip = elementAt({ 'data-bar-strip': '' }, COMMENTS_SHEET_RECT);
  document.body.append(surface, strip);

  ({ result: flow } = renderHook(
    () => {
      useSelectionReveal({ current: surface });

      return useStoreApi();
    },
    { wrapper: ReactFlowProvider },
  ));
  flow.current.setState({ transform: [0, 0, 1], panZoom: { setViewport } as never });
});

afterEach(() => {
  vi.useRealTimers();
  document.body.replaceChildren();
  useCanvasStore.getState().clearCanvas();
});

describe('useSelectionReveal', () => {
  describe('GIVEN a node that lies where its actions appear', () => {
    describe('WHEN it is selected', () => {
      beforeEach(() => {
        selectNode('low');
        wait(SELECTION_REVEAL_DELAY_MS);
      });

      test('THEN the canvas glides up until the node is clear of them', () => {
        expect(setViewport).toHaveBeenCalledExactlyOnceWith(
          { x: 0, y: NODE_UNDER_SHEET_SHIFT, zoom: 1 },
          expect.objectContaining({ duration: SELECTION_REVEAL_DURATION_MS }),
        );
      });
    });

    describe('WHEN it is selected by a person who asked for less motion', () => {
      beforeEach(() => {
        media.change(REDUCED_MOTION_QUERY, true);
        selectNode('low');
        wait(SELECTION_REVEAL_DELAY_MS);
      });

      test('THEN the canvas moves at once', () => {
        expect(setViewport).toHaveBeenCalledExactlyOnceWith(
          expect.anything(),
          expect.objectContaining({ duration: 0 }),
        );
      });
    });

    describe('WHEN a second tap could still follow', () => {
      beforeEach(() => {
        selectNode('low');
        wait(SELECTION_REVEAL_DELAY_MS - 1);
      });

      test('THEN the node stays under the finger', () => {
        expect(setViewport).not.toHaveBeenCalled();
      });
    });

    describe('WHEN it is being dragged', () => {
      beforeEach(() => {
        selectNode('low', true);
        wait(SELECTION_REVEAL_DELAY_MS);
      });

      test('THEN the canvas stays still', () => {
        expect(setViewport).not.toHaveBeenCalled();
      });
    });

    describe('WHEN the canvas is being moved by then', () => {
      beforeEach(() => {
        selectNode('low');
        act(() => flow.current.setState({ paneDragging: true }));
        wait(SELECTION_REVEAL_DELAY_MS);
      });

      test('THEN the finger keeps the canvas', () => {
        expect(setViewport).not.toHaveBeenCalled();
      });
    });

    describe('WHEN its actions show elsewhere', () => {
      beforeEach(() => {
        strip.remove();
        selectNode('low');
        wait(SELECTION_REVEAL_DELAY_MS);
      });

      test('THEN the canvas stays still', () => {
        expect(setViewport).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN a node clear of its actions', () => {
    describe('WHEN it is selected', () => {
      beforeEach(() => {
        selectNode('high');
        wait(SELECTION_REVEAL_DELAY_MS);
      });

      test('THEN the canvas stays still', () => {
        expect(setViewport).not.toHaveBeenCalled();
      });
    });
  });
});
