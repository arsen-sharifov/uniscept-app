import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { domRect, elementAt, scrollerAt, stubVisualViewport } from '@mocks/browser';
import {
  GEOMETRY_ANCHOR_RECT,
  PHONE_NODE_CLEAR_OF_CARD_RECT,
  PHONE_NODE_PAST_CANVAS_RECT,
  PHONE_NODE_UNDER_CARD_RECT,
  PHONE_TOP_CARD_RECT,
  PHONE_TOUR_CANVAS_RECT,
} from '@mocks/geometry';
import { CANVAS_DOM_RECT, mountTourNode, TOUR_GEOMETRY } from '@mocks/onboarding';
import {
  findNodeElements,
  isClearOfCard,
  isInside,
  isScrolledIntoView,
  readCoveredHeight,
  sameGeometry,
} from '@/components/Tour/utils';

let element: HTMLElement;

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

describe('isInside', () => {
  describe('GIVEN a box fully within the canvas', () => {
    describe('WHEN containment is checked', () => {
      test('THEN it counts as inside', () => {
        expect(isInside(domRect({ top: 100, left: 100, right: 300, bottom: 200 }), CANVAS_DOM_RECT)).toBe(true);
      });
    });
  });

  describe('GIVEN a box that crosses the right edge of the canvas', () => {
    describe('WHEN containment is checked', () => {
      test('THEN it does not count as inside', () => {
        expect(isInside(domRect({ top: 100, left: 700, right: 900, bottom: 200 }), CANVAS_DOM_RECT)).toBe(false);
      });
    });
  });
});

describe('sameGeometry', () => {
  describe('GIVEN two readings with equal rects', () => {
    describe('WHEN they are compared', () => {
      test('THEN they are the same even as separate objects', () => {
        expect(
          sameGeometry(TOUR_GEOMETRY, {
            ...TOUR_GEOMETRY,
            rect: { ...GEOMETRY_ANCHOR_RECT },
            lit: [{ ...GEOMETRY_ANCHOR_RECT }],
          }),
        ).toBe(true);
      });
    });
  });

  describe('GIVEN a reading where something now covers the target', () => {
    describe('WHEN it is compared with the previous one', () => {
      test('THEN it is a new geometry', () => {
        expect(sameGeometry(TOUR_GEOMETRY, { ...TOUR_GEOMETRY, blocked: GEOMETRY_ANCHOR_RECT })).toBe(false);
      });
    });
  });

  describe('GIVEN a reading where a more specific anchor now resolves to the same box', () => {
    describe('WHEN it is compared with the previous one', () => {
      test('THEN it is a new geometry, so the tracked anchor follows', () => {
        expect(sameGeometry(TOUR_GEOMETRY, { ...TOUR_GEOMETRY, anchor: 'canvasNodeUnmarked' })).toBe(false);
      });
    });
  });
});

describe('findNodeElements', () => {
  describe('GIVEN a question and a node on the canvas', () => {
    beforeEach(() => {
      const canvas = elementAt({ 'data-tour': 'canvas' }, PHONE_TOUR_CANVAS_RECT);
      document.body.append(canvas);
      mountTourNode(canvas, 'canvasQuestionNode', 'q', PHONE_NODE_UNDER_CARD_RECT);
      mountTourNode(canvas, 'canvasNode', 'n1', PHONE_NODE_CLEAR_OF_CARD_RECT);
    });

    describe('WHEN the nodes of a step are looked up', () => {
      test('THEN every node that is on the canvas is found', () => {
        expect(
          findNodeElements(['canvasQuestionNode', 'canvasNode', 'canvasNodeValid'], null).map(
            ({ dataset }) => dataset.id,
          ),
        ).toEqual(['q', 'n1']);
      });
    });

    describe('WHEN one of them is being edited', () => {
      test('THEN only the edited node counts', () => {
        expect(findNodeElements(['canvasQuestionNode'], 'n1').map(({ dataset }) => dataset.id)).toEqual(['n1']);
      });
    });
  });
});

describe('isClearOfCard', () => {
  describe('GIVEN a tour card along the top of a phone', () => {
    let canvas: HTMLElement;

    beforeEach(() => {
      canvas = elementAt({ 'data-tour': 'canvas' }, PHONE_TOUR_CANVAS_RECT);
      document.body.append(canvas, elementAt({ 'data-tour-card': '' }, PHONE_TOP_CARD_RECT));
    });

    describe('WHEN a node is under the card', () => {
      beforeEach(() => {
        element = mountTourNode(canvas, 'canvasNode', 'n1', PHONE_NODE_UNDER_CARD_RECT);
      });

      test('THEN it is not clear', () => {
        expect(isClearOfCard(element)).toBe(false);
      });
    });

    describe('WHEN a node is below the card', () => {
      beforeEach(() => {
        element = mountTourNode(canvas, 'canvasNode', 'n1', PHONE_NODE_CLEAR_OF_CARD_RECT);
      });

      test('THEN it is clear', () => {
        expect(isClearOfCard(element)).toBe(true);
      });
    });

    describe('WHEN a node runs past the edge of the canvas', () => {
      beforeEach(() => {
        element = mountTourNode(canvas, 'canvasNode', 'n1', PHONE_NODE_PAST_CANVAS_RECT);
      });

      test('THEN it is not clear', () => {
        expect(isClearOfCard(element)).toBe(false);
      });
    });

    describe('WHEN the keyboard covers the node', () => {
      beforeEach(() => {
        stubVisualViewport().resize({ height: 350 });
        element = mountTourNode(canvas, 'canvasNode', 'n1', PHONE_NODE_CLEAR_OF_CARD_RECT);
      });

      test('THEN it is not clear', () => {
        expect(isClearOfCard(element)).toBe(false);
      });
    });
  });
});

describe('readCoveredHeight', () => {
  describe('GIVEN a canvas on a phone', () => {
    beforeEach(() => {
      document.body.append(elementAt({ 'data-tour': 'canvas' }, PHONE_TOUR_CANVAS_RECT));
    });

    describe('WHEN the keyboard is closed', () => {
      test('THEN nothing of the canvas is covered', () => {
        expect(readCoveredHeight()).toBe(0);
      });
    });

    describe('WHEN the keyboard is open', () => {
      beforeEach(() => {
        stubVisualViewport().resize({ height: 350 });
      });

      test('THEN the part of the canvas behind it is reported', () => {
        expect(readCoveredHeight()).toBe(230);
      });
    });
  });
});

describe('isScrolledIntoView', () => {
  describe('GIVEN an element behind the on-screen keyboard', () => {
    beforeEach(() => {
      stubVisualViewport().resize({ height: 300 });
      element = elementAt({}, { top: 400, height: 40 });
    });

    describe('WHEN its place is checked', () => {
      test('THEN it counts as out of view although the window still holds it', () => {
        expect(isScrolledIntoView(element)).toBe(false);
      });
    });
  });

  describe('GIVEN an element scrolled past the right edge of a row that scrolls sideways', () => {
    beforeEach(() => {
      element = elementAt({}, { left: 500, width: 44, height: 44 });
      scrollerAt({ width: 360, height: 60 }, element).style.overflowX = 'auto';
    });

    describe('WHEN its place is checked', () => {
      test('THEN it counts as out of view', () => {
        expect(isScrolledIntoView(element)).toBe(false);
      });
    });
  });

  describe('GIVEN an element inside the visible part of that row', () => {
    beforeEach(() => {
      element = elementAt({}, { left: 100, width: 44, height: 44 });
      scrollerAt({ width: 360, height: 60 }, element).style.overflowX = 'auto';
    });

    describe('WHEN its place is checked', () => {
      test('THEN it counts as in view', () => {
        expect(isScrolledIntoView(element)).toBe(true);
      });
    });
  });
});
