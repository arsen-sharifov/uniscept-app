import type { Viewport } from '@xyflow/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { elementAt, rectAt, stubProperty, stubRangeRects, stubVisualViewport } from '@mocks/browser';
import {
  COMMENTS_SHEET_RECT,
  COVERED_CARET_RECT,
  COVERED_CARET_SHIFT,
  COVERED_CONTROLS_RECT,
  COVERED_CONTROLS_SHIFT,
  COVERED_LINE_RECT,
  COVERED_LINE_SHIFT,
  COVERED_NODE_RECT,
  COVERED_NODE_SHIFT,
  ENLARGED_VIEWPORT,
  KEYBOARD_VIEW,
  LEFT_VIEWPORT,
  LOW_VIEWPORT,
  LOW_VIEWPORT_WITH_NODE,
  NODE_UNDER_CARD_SHIFT,
  NODE_UNDER_SHEET_SHIFT,
  PHONE_CANVAS_RECT,
  PHONE_VIEW,
  READING_VIEWPORT_ABOVE_KEYBOARD,
  REMEMBERED_VIEWPORT,
  SMALL_NODE_RECT,
  TALL_NODE_RECT,
  TOP_CARD_RECT,
  VISIBLE_NODE_RECT,
  WIDEST_NODE_ZOOM,
  WIDE_NODE_CARET_RECT,
  WIDE_NODE_CONTROLS_RECT,
  WIDE_NODE_CONTROLS_SHIFT,
  WIDE_NODE_RECT,
  ZOOMED_OUT_VIEWPORT,
} from '@mocks/geometry';
import {
  enlargeToRead,
  findNodeCard,
  findRevealTarget,
  isSameViewport,
  readRevealShift,
  returnWithCard,
} from '@/components/Canvas/utils';

let surface: HTMLElement;
let field: HTMLElement;
let line: HTMLElement;

const mountNode = (rect: Partial<DOMRect>, ...extra: HTMLElement[]) => {
  const node = elementAt({ class: 'react-flow__node' }, rect);
  field = elementAt({}, rect);
  line = elementAt({}, COVERED_LINE_RECT, 'p');
  line.append('Idea');
  field.append(line);
  node.append(field, ...extra);
  surface.append(node);
};

const placeCaret = (container: Node) => document.getSelection()?.collapse(container, 0);

beforeEach(() => {
  stubProperty(window, 'innerWidth', PHONE_VIEW.width);
  stubProperty(window, 'innerHeight', PHONE_VIEW.height);
  stubVisualViewport().resize(KEYBOARD_VIEW);
  surface = elementAt({}, PHONE_CANVAS_RECT);
  document.body.append(surface);
});

afterEach(() => {
  document.getSelection()?.removeAllRanges();
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

describe('readRevealShift', () => {
  describe('GIVEN an edited node above the keyboard', () => {
    beforeEach(() => {
      mountNode(VISIBLE_NODE_RECT);
    });

    describe('WHEN the shift is read', () => {
      test('THEN the canvas stays where it is', () => {
        expect(readRevealShift(field, surface)).toEqual({ x: 0, y: 0 });
      });
    });
  });

  describe('GIVEN an edited node under the card of the tour', () => {
    beforeEach(() => {
      mountNode(VISIBLE_NODE_RECT);
      document.body.append(elementAt({ 'data-tour-card': '' }, TOP_CARD_RECT));
    });

    describe('WHEN the shift is read', () => {
      test('THEN the canvas moves down until the node is clear of the card', () => {
        expect(readRevealShift(field, surface)).toEqual({ x: 0, y: NODE_UNDER_CARD_SHIFT });
      });
    });
  });

  describe('GIVEN a node under the sheet with its comments', () => {
    beforeEach(() => {
      mountNode(COVERED_NODE_RECT);
      document.body.append(elementAt({ 'data-comments-sheet': '' }, COMMENTS_SHEET_RECT));
    });

    describe('WHEN the shift is read', () => {
      test('THEN the canvas moves up until the node is clear of the sheet', () => {
        expect(readRevealShift(field, surface)).toEqual({ x: 0, y: NODE_UNDER_SHEET_SHIFT });
      });
    });
  });

  describe('GIVEN a node under the strip with its actions', () => {
    beforeEach(() => {
      mountNode(COVERED_NODE_RECT);
      document.body.append(elementAt({ 'data-bar-strip': '' }, COMMENTS_SHEET_RECT));
    });

    describe('WHEN the shift is read', () => {
      test('THEN the canvas moves up until the node is clear of the strip', () => {
        expect(readRevealShift(field, surface)).toEqual({ x: 0, y: NODE_UNDER_SHEET_SHIFT });
      });
    });
  });

  describe('GIVEN an edited node wider than the screen with its buttons past the edge', () => {
    beforeEach(() => {
      mountNode(WIDE_NODE_RECT, elementAt({ 'data-editor-controls': '' }, WIDE_NODE_CONTROLS_RECT));
      stubRangeRects(() => rectAt(WIDE_NODE_CARET_RECT));
      placeCaret(line.firstChild ?? line);
    });

    describe('WHEN the shift is read', () => {
      test('THEN the caret and the buttons are brought into view together', () => {
        expect(readRevealShift(field, surface)).toEqual({ x: WIDE_NODE_CONTROLS_SHIFT, y: 0 });
      });
    });
  });

  describe('GIVEN an edited node partly under the keyboard', () => {
    beforeEach(() => {
      mountNode(COVERED_NODE_RECT);
    });

    describe('WHEN the shift is read', () => {
      test('THEN the canvas moves up until the whole node shows', () => {
        expect(readRevealShift(field, surface)).toEqual({ x: 0, y: COVERED_NODE_SHIFT });
      });
    });
  });

  describe('GIVEN an edited node with save and cancel buttons under it', () => {
    beforeEach(() => {
      mountNode(COVERED_NODE_RECT, elementAt({ 'data-editor-controls': '' }, COVERED_CONTROLS_RECT));
    });

    describe('WHEN the shift is read', () => {
      test('THEN the buttons are brought above the keyboard too', () => {
        expect(readRevealShift(field, surface)).toEqual({ x: 0, y: COVERED_CONTROLS_SHIFT });
      });
    });
  });

  describe('GIVEN an edited node taller than the room above the keyboard', () => {
    beforeEach(() => {
      mountNode(TALL_NODE_RECT);
    });

    describe('WHEN the caret is under the keyboard', () => {
      beforeEach(() => {
        stubRangeRects(() => rectAt(COVERED_CARET_RECT));
        placeCaret(line.firstChild ?? line);
      });

      test('THEN the canvas moves up to the caret', () => {
        expect(readRevealShift(field, surface)).toEqual({ x: 0, y: COVERED_CARET_SHIFT });
      });
    });

    describe('WHEN the caret stands on an empty line without a size', () => {
      beforeEach(() => {
        stubRangeRects(() => rectAt({}));
        placeCaret(line);
      });

      test('THEN the canvas moves up to that line', () => {
        expect(readRevealShift(field, surface)).toEqual({ x: 0, y: COVERED_LINE_SHIFT });
      });
    });
  });
});

describe('findNodeCard', () => {
  describe('GIVEN a field inside a node', () => {
    beforeEach(() => {
      mountNode(VISIBLE_NODE_RECT);
    });

    describe('WHEN its card is looked for', () => {
      test('THEN the node is found, and a target outside of any node stands for itself', () => {
        expect(findNodeCard(field)).toBe(field.parentElement);
        expect(findNodeCard(surface)).toBe(surface);
      });
    });
  });
});

describe('findRevealTarget', () => {
  describe('GIVEN a node whose comments are open', () => {
    beforeEach(() => {
      mountNode(VISIBLE_NODE_RECT);
      field.parentElement?.setAttribute('data-id', 'n1');
    });

    describe('WHEN the comments stay in a card next to the node', () => {
      test('THEN there is nothing to bring into view', () => {
        expect(findRevealTarget(surface, 'n1')).toBeNull();
      });
    });

    describe('WHEN the comments take a part of the screen', () => {
      beforeEach(() => {
        document.body.append(elementAt({ 'data-comments-sheet': '' }, COMMENTS_SHEET_RECT));
      });

      test('THEN the node is the one to bring into view', () => {
        expect(findRevealTarget(surface, 'n1')).toBe(field.parentElement);
        expect(findRevealTarget(surface, 'gone')).toBeNull();
        expect(findRevealTarget(surface, null)).toBeNull();
      });
    });
  });
});

describe('enlargeToRead', () => {
  describe('GIVEN a node too small to read', () => {
    beforeEach(() => {
      mountNode(SMALL_NODE_RECT);
    });

    describe('WHEN the canvas is enlarged for it', () => {
      test('THEN the node stands in the middle of the free space at its full size', () => {
        expect(enlargeToRead(findNodeCard(field), surface, ZOOMED_OUT_VIEWPORT)).toEqual(
          READING_VIEWPORT_ABOVE_KEYBOARD,
        );
      });
    });
  });

  describe('GIVEN a node wider than the screen at its full size', () => {
    beforeEach(() => {
      mountNode(VISIBLE_NODE_RECT);
    });

    describe('WHEN the canvas is enlarged for it', () => {
      test('THEN it grows only as far as its whole width shows', () => {
        expect(enlargeToRead(findNodeCard(field), surface, ZOOMED_OUT_VIEWPORT).zoom).toBeCloseTo(WIDEST_NODE_ZOOM);
      });
    });
  });
});

describe('returnWithCard', () => {
  const returnTo = (origin: Viewport) =>
    returnWithCard({ origin, applied: ENLARGED_VIEWPORT, card: findNodeCard(field) }, surface);

  describe('GIVEN a canvas enlarged for a node', () => {
    beforeEach(() => {
      mountNode(VISIBLE_NODE_RECT);
    });

    describe('WHEN the node shows in the view from before', () => {
      test('THEN exactly that view returns', () => {
        expect(returnTo(LEFT_VIEWPORT)).toEqual(LEFT_VIEWPORT);
      });
    });

    describe('WHEN the node would be left past the edge', () => {
      test('THEN the view from before moves just enough to keep it in sight', () => {
        expect(returnTo(LOW_VIEWPORT)).toEqual(LOW_VIEWPORT_WITH_NODE);
      });
    });

    describe('WHEN the node would be left under the strip with its actions', () => {
      beforeEach(() => {
        document.body.append(elementAt({ 'data-bar-strip': '' }, COMMENTS_SHEET_RECT));
      });

      test('THEN the view from before moves until the node is clear of it', () => {
        expect(returnTo(LOW_VIEWPORT).y).toBeLessThan(LOW_VIEWPORT_WITH_NODE.y);
        expect(returnTo(LOW_VIEWPORT)).toMatchObject({ x: LOW_VIEWPORT.x, zoom: LOW_VIEWPORT.zoom });
      });
    });

    describe('WHEN the node is gone', () => {
      beforeEach(() => {
        field.parentElement?.remove();
      });

      test('THEN the view from before returns', () => {
        expect(returnTo(LOW_VIEWPORT)).toEqual(LOW_VIEWPORT);
      });
    });
  });

  describe('GIVEN a node taller than the screen', () => {
    beforeEach(() => {
      mountNode(TALL_NODE_RECT);
    });

    describe('WHEN the canvas goes back', () => {
      test('THEN the view from before returns as it was', () => {
        expect(returnTo({ ...LOW_VIEWPORT, zoom: 1 })).toEqual({ ...LOW_VIEWPORT, zoom: 1 });
      });
    });
  });
});

describe('isSameViewport', () => {
  describe('GIVEN a remembered view', () => {
    describe('WHEN it is compared', () => {
      test('THEN rounding is forgiven while a pan or a zoom is not', () => {
        const { x, zoom } = REMEMBERED_VIEWPORT;

        expect(isSameViewport(REMEMBERED_VIEWPORT, { ...REMEMBERED_VIEWPORT, x: x + 0.4 })).toBe(true);
        expect(isSameViewport(REMEMBERED_VIEWPORT, { ...REMEMBERED_VIEWPORT, x: x + 5 })).toBe(false);
        expect(isSameViewport(REMEMBERED_VIEWPORT, { ...REMEMBERED_VIEWPORT, zoom: zoom + 0.1 })).toBe(false);
      });
    });
  });
});
