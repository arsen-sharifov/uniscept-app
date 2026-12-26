import { describe, expect, test } from 'vitest';

import { bareNode, measuredNode } from '@mocks/canvas';
import { RECENTERED_VIEWPORT, REMEMBERED_VIEWPORT, RESIZED_VIEW, VIEW } from '@mocks/geometry';
import { TOUCH_SCALE_MAX, TOUCH_SCALE_MIN } from '@/components/Canvas/consts';
import {
  hasNodeOutsideView,
  isCanvasResized,
  keepViewportCenter,
  shiftViewport,
  toTouchScale,
} from '@/components/Canvas/utils';

describe('hasNodeOutsideView', () => {
  describe('GIVEN nodes inside the visible area at the default viewport', () => {
    describe('WHEN the view is checked', () => {
      test('THEN no node counts as outside', () => {
        const nodes = [measuredNode('a', 100, 100, 200, 80), measuredNode('b', 500, 400, 200, 80)];

        expect(hasNodeOutsideView(nodes, { x: 0, y: 0, zoom: 1 }, VIEW)).toBe(false);
      });
    });
  });

  describe('GIVEN a node that only overlaps the edge of the visible area', () => {
    describe('WHEN the view is checked', () => {
      test('THEN the partly visible node does not count as outside', () => {
        expect(hasNodeOutsideView([measuredNode('a', -150, 100, 200, 80)], { x: 0, y: 0, zoom: 1 }, VIEW)).toBe(false);
        expect(hasNodeOutsideView([measuredNode('a', 700, 550, 200, 80)], { x: 0, y: 0, zoom: 1 }, VIEW)).toBe(false);
      });
    });
  });

  describe('GIVEN a node fully past each side of the visible area', () => {
    describe('WHEN the view is checked', () => {
      test('THEN it counts as outside', () => {
        expect(hasNodeOutsideView([measuredNode('a', -300, 100, 200, 80)], { x: 0, y: 0, zoom: 1 }, VIEW)).toBe(true);
        expect(hasNodeOutsideView([measuredNode('a', 100, -200, 200, 80)], { x: 0, y: 0, zoom: 1 }, VIEW)).toBe(true);
        expect(hasNodeOutsideView([measuredNode('a', 900, 100, 200, 80)], { x: 0, y: 0, zoom: 1 }, VIEW)).toBe(true);
        expect(hasNodeOutsideView([measuredNode('a', 100, 700, 200, 80)], { x: 0, y: 0, zoom: 1 }, VIEW)).toBe(true);
      });
    });
  });

  describe('GIVEN a far node brought into view by the pan and zoom', () => {
    describe('WHEN the view is checked', () => {
      test('THEN the transformed position is used', () => {
        expect(hasNodeOutsideView([measuredNode('a', 1200, 100, 200, 80)], { x: -500, y: 0, zoom: 0.5 }, VIEW)).toBe(
          false,
        );
      });
    });
  });

  describe('GIVEN a node that has not been measured yet', () => {
    describe('WHEN the view is checked', () => {
      test('THEN its position alone decides', () => {
        expect(hasNodeOutsideView([bareNode('a', 400, 300)], { x: 0, y: 0, zoom: 1 }, VIEW)).toBe(false);
        expect(hasNodeOutsideView([bareNode('a', -1, 300)], { x: 0, y: 0, zoom: 1 }, VIEW)).toBe(true);
      });
    });
  });
});

describe('shiftViewport', () => {
  describe('GIVEN a panned and zoomed view', () => {
    describe('WHEN it is shifted', () => {
      test('THEN only its place changes', () => {
        expect(shiftViewport(REMEMBERED_VIEWPORT, { x: -20, y: 40 })).toEqual({
          x: REMEMBERED_VIEWPORT.x - 20,
          y: REMEMBERED_VIEWPORT.y + 40,
          zoom: REMEMBERED_VIEWPORT.zoom,
        });
      });
    });
  });
});

describe('isCanvasResized', () => {
  describe('GIVEN a measured canvas', () => {
    describe('WHEN its size is compared', () => {
      test('THEN only another measured size counts', () => {
        expect(isCanvasResized(VIEW, RESIZED_VIEW)).toBe(true);
        expect(isCanvasResized(VIEW, { ...VIEW })).toBe(false);
        expect(isCanvasResized(VIEW, { width: 0, height: 0 })).toBe(false);
      });
    });
  });
});

describe('keepViewportCenter', () => {
  describe('GIVEN a panned and zoomed view', () => {
    describe('WHEN the canvas grows wider and shorter', () => {
      test('THEN the view moves by half of each change so the centre stays in place', () => {
        expect(keepViewportCenter(REMEMBERED_VIEWPORT, VIEW, RESIZED_VIEW)).toEqual(RECENTERED_VIEWPORT);
      });
    });

    describe('WHEN the canvas goes back to its earlier size', () => {
      test('THEN the original view returns', () => {
        expect(keepViewportCenter(RECENTERED_VIEWPORT, RESIZED_VIEW, VIEW)).toEqual(REMEMBERED_VIEWPORT);
      });
    });

    describe('WHEN the canvas keeps its size', () => {
      test('THEN the view does not move', () => {
        expect(keepViewportCenter(REMEMBERED_VIEWPORT, VIEW, VIEW)).toEqual(REMEMBERED_VIEWPORT);
      });
    });
  });
});

describe('toTouchScale', () => {
  describe('GIVEN a canvas at different zoom levels', () => {
    describe('WHEN the scale for touch targets is read', () => {
      test('THEN it grows as the canvas shrinks, in steps and within its limits', () => {
        expect(toTouchScale(1)).toBe(1);
        expect(toTouchScale(0.8)).toBe(1.25);
        expect(toTouchScale(0.79)).toBe(1.25);
        expect(toTouchScale(0.1)).toBe(TOUCH_SCALE_MAX);
        expect(toTouchScale(4)).toBe(TOUCH_SCALE_MIN);
      });
    });
  });
});
