import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { elementAt, rectAt, stubResizeObserver } from '@mocks/browser';
import { THREAD_ID } from '@mocks/canvas';
import {
  PHONE_NODE_CLEAR_OF_CARD_RECT,
  PHONE_NODE_UNDER_CARD_RECT,
  PHONE_TOP_CARD_RECT,
  PHONE_TOUR_CANVAS_RECT,
} from '@mocks/geometry';
import { CLOSE_TOUR_NODES, mountTourNode, SPREAD_TOUR_NODES } from '@mocks/onboarding';
import { NODE_SETTLE_MS } from '@/components/Tour/consts';
import { useNodesClearOfCard } from '@/components/Tour/hooks';
import { useCanvasStore } from '@/lib/stores';

let canvas: HTMLElement;
let fitsBefore: number;
let observer: ReturnType<typeof stubResizeObserver>;

const canvasStore = () => useCanvasStore.getState();

const settle = () => act(() => vi.advanceTimersByTime(NODE_SETTLE_MS));

beforeEach(() => {
  vi.useFakeTimers();
  observer = stubResizeObserver();
  canvas = elementAt({ 'data-tour': 'canvas' }, PHONE_TOUR_CANVAS_RECT);
  document.body.append(canvas, elementAt({ 'data-tour-card': '' }, PHONE_TOP_CARD_RECT));
  fitsBefore = canvasStore().fitRequest;
});

afterEach(() => {
  document.body.replaceChildren();
  canvasStore().clearCanvas();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

describe('useNodesClearOfCard', () => {
  describe('GIVEN a node of the step under the tour card', () => {
    beforeEach(() => {
      mountTourNode(canvas, 'canvasNode', 'n1', PHONE_NODE_UNDER_CARD_RECT);
    });

    describe('WHEN the whole canvas is readable beside the card', () => {
      beforeEach(() => {
        canvasStore().loadCanvas(THREAD_ID, { nodes: CLOSE_TOUR_NODES, edges: [], authors: {} });
        renderHook(() => useNodesClearOfCard('canvasNode', 0, null));
        settle();
      });

      test('THEN all of it moves into the room left by the card', () => {
        expect(canvasStore().fitRequest).toBe(fitsBefore + 1);
        expect(canvasStore().fitOptions).toEqual({
          padding: { top: '228px', right: '14px', bottom: '35px', left: '14px' },
          nodeIds: undefined,
        });
      });
    });

    describe('WHEN the whole canvas would be too small to read', () => {
      beforeEach(() => {
        canvasStore().loadCanvas(THREAD_ID, { nodes: SPREAD_TOUR_NODES, edges: [], authors: {} });
        renderHook(() => useNodesClearOfCard('canvasNode', 0, null));
        settle();
      });

      test('THEN only the nodes of the step are shown', () => {
        expect(canvasStore().fitOptions?.nodeIds).toEqual(['n1']);
      });
    });

    describe('WHEN the step has no nodes to keep visible', () => {
      beforeEach(() => {
        renderHook(() => useNodesClearOfCard(null, 0, null));
        settle();
      });

      test('THEN the canvas keeps its view', () => {
        expect(canvasStore().fitRequest).toBe(fitsBefore);
      });
    });
  });

  describe('GIVEN a node of the step clear of the card', () => {
    beforeEach(() => {
      mountTourNode(canvas, 'canvasQuestionNode', 'q', PHONE_NODE_CLEAR_OF_CARD_RECT);
      canvasStore().loadCanvas(THREAD_ID, { nodes: CLOSE_TOUR_NODES, edges: [], authors: {} });
      renderHook(() => useNodesClearOfCard('canvasQuestionNode', 0, null));
      settle();
    });

    describe('WHEN nothing is edited', () => {
      test('THEN the canvas keeps its view', () => {
        expect(canvasStore().fitRequest).toBe(fitsBefore);
      });
    });

    describe('WHEN its text grows under the card', () => {
      beforeEach(() => {
        act(() => canvasStore().setEditingNodeId('q'));
        settle();
        vi.spyOn(document.querySelector('[data-id="q"]')!, 'getBoundingClientRect').mockReturnValue(
          rectAt(PHONE_NODE_UNDER_CARD_RECT),
        );
        act(() => observer.resize());
        settle();
      });

      test('THEN the edited node is brought out from under it', () => {
        expect(canvasStore().fitRequest).toBe(fitsBefore + 1);
        expect(canvasStore().fitOptions?.nodeIds).toEqual(['q']);
      });
    });

    describe('WHEN another node under the card opens for editing', () => {
      beforeEach(() => {
        mountTourNode(canvas, 'canvasNode', 'n1', PHONE_NODE_UNDER_CARD_RECT);
        act(() => canvasStore().setEditingNodeId('n1'));
        settle();
      });

      test('THEN the edited node is brought out from under it', () => {
        expect(canvasStore().fitRequest).toBe(fitsBefore + 1);
        expect(canvasStore().fitOptions?.nodeIds).toEqual(['n1']);
      });
    });
  });
});
