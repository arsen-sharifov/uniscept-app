import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { stubProperty, stubScrollIntoView, stubVisualViewport } from '@mocks/browser';
import { SHIFTED_AREA } from '@mocks/geometry';
import {
  clampToArea,
  cutFromArea,
  overlaps,
  readUsableArea,
  readVisibleViewport,
  revealFocusedField,
} from '@/lib/utils';

let visualViewport: ReturnType<typeof stubVisualViewport>;

beforeEach(() => {
  stubProperty(window, 'innerWidth', 400);
  stubProperty(window, 'innerHeight', 800);
});

afterEach(() => {
  document.documentElement.removeAttribute('style');
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

describe('readVisibleViewport', () => {
  describe('GIVEN a browser without a visual viewport', () => {
    describe('WHEN it is read', () => {
      test('THEN the whole window is visible', () => {
        expect(readVisibleViewport()).toEqual({
          x: 0,
          y: 0,
          width: 400,
          height: 800,
          keyboardInset: 0,
          isKeyboardOpen: false,
        });
      });
    });
  });

  describe('GIVEN a browser with a visual viewport', () => {
    beforeEach(() => {
      visualViewport = stubVisualViewport();
    });

    describe('WHEN a scrollbar takes a little of the height', () => {
      beforeEach(() => {
        visualViewport.resize({ height: 783 });
      });

      test('THEN it is not taken for a keyboard', () => {
        expect(readVisibleViewport()).toMatchObject({ height: 800, keyboardInset: 0, isKeyboardOpen: false });
      });
    });

    describe('WHEN the keyboard covers the bottom', () => {
      beforeEach(() => {
        visualViewport.resize({ height: 500 });
      });

      test('THEN the visible part ends at the keyboard', () => {
        expect(readVisibleViewport()).toMatchObject({ y: 0, height: 500, keyboardInset: 300, isKeyboardOpen: true });
      });
    });

    describe('WHEN the browser moves the page up by the whole keyboard', () => {
      beforeEach(() => {
        visualViewport.resize({ height: 500, offsetTop: 300 });
      });

      test('THEN the keyboard is still open but covers nothing of the page', () => {
        expect(readVisibleViewport()).toMatchObject({ y: 300, height: 500, keyboardInset: 0, isKeyboardOpen: true });
      });
    });

    describe('WHEN the page is pinched to twice its size', () => {
      beforeEach(() => {
        visualViewport.resize({ width: 200, height: 400, scale: 2, offsetTop: 150 });
      });

      test('THEN the zoom is ignored', () => {
        expect(readVisibleViewport()).toMatchObject({
          y: 0,
          width: 400,
          height: 800,
          keyboardInset: 0,
          isKeyboardOpen: false,
        });
      });
    });

    describe('WHEN the page is pinched while the keyboard is open', () => {
      beforeEach(() => {
        visualViewport.resize({ width: 200, height: 250, scale: 2, offsetTop: 150 });
      });

      test('THEN only the keyboard counts', () => {
        expect(readVisibleViewport()).toMatchObject({ y: 0, height: 500, keyboardInset: 300, isKeyboardOpen: true });
      });
    });

    describe('WHEN the browser shrinks the window size together with the pinch', () => {
      beforeEach(() => {
        stubProperty(window, 'innerWidth', 200);
        stubProperty(window, 'innerHeight', 400);
        visualViewport.resize({ width: 200, height: 400, scale: 2 });
      });

      test('THEN the unzoomed size is reported', () => {
        expect(readVisibleViewport()).toMatchObject({ width: 400, height: 800, isKeyboardOpen: false });
      });
    });
  });
});

describe('readUsableArea', () => {
  describe('GIVEN a screen with safe areas on every side', () => {
    beforeEach(() => {
      visualViewport = stubVisualViewport();
      document.documentElement.setAttribute(
        'style',
        '--safe-top: 40px; --safe-right: 10px; --safe-bottom: 30px; --safe-left: 20px',
      );
    });

    describe('WHEN it is read', () => {
      test('THEN the safe areas are left out', () => {
        expect(readUsableArea()).toEqual({ x: 20, y: 40, width: 370, height: 730 });
      });
    });

    describe('WHEN the keyboard is open', () => {
      beforeEach(() => {
        visualViewport.resize({ height: 500 });
      });

      test('THEN the area ends at the keyboard without the bottom safe area', () => {
        expect(readUsableArea()).toEqual({ x: 20, y: 40, width: 370, height: 460 });
      });
    });
  });
});

describe('clampToArea', () => {
  describe('GIVEN an area that starts away from the corner', () => {
    describe('WHEN a box already fits', () => {
      test('THEN it keeps its place', () => {
        expect(clampToArea({ x: 60, y: 70 }, { width: 50, height: 50 }, SHIFTED_AREA, 8)).toEqual({ x: 60, y: 70 });
      });
    });

    describe('WHEN a box sticks out past the end', () => {
      test('THEN it moves back inside the margin', () => {
        expect(clampToArea({ x: 310, y: 430 }, { width: 50, height: 50 }, SHIFTED_AREA, 8)).toEqual({ x: 262, y: 382 });
      });
    });

    describe('WHEN a box sticks out before the start', () => {
      test('THEN it moves back inside the margin', () => {
        expect(clampToArea({ x: -20, y: 2 }, { width: 50, height: 50 }, SHIFTED_AREA, 8)).toEqual({ x: 28, y: 48 });
      });
    });

    describe('WHEN a box is larger than the area', () => {
      test('THEN it starts at the margin', () => {
        expect(clampToArea({ x: 100, y: 100 }, { width: 900, height: 900 }, SHIFTED_AREA, 8)).toEqual({ x: 28, y: 48 });
      });
    });
  });
});

describe('overlaps', () => {
  describe('GIVEN an area on the screen', () => {
    describe('WHEN a box reaches into it from any side', () => {
      test('THEN they overlap', () => {
        expect(overlaps(SHIFTED_AREA, { x: 0, y: 0, width: 21, height: 41 })).toBe(true);
        expect(overlaps(SHIFTED_AREA, { x: 319, y: 439, width: 50, height: 50 })).toBe(true);
      });
    });

    describe('WHEN a box only touches its edge', () => {
      test('THEN they stay apart', () => {
        expect(overlaps(SHIFTED_AREA, { x: 0, y: 40, width: 20, height: 400 })).toBe(false);
        expect(overlaps(SHIFTED_AREA, { x: 320, y: 40, width: 20, height: 400 })).toBe(false);
        expect(overlaps(SHIFTED_AREA, { x: 20, y: 0, width: 300, height: 40 })).toBe(false);
        expect(overlaps(SHIFTED_AREA, { x: 20, y: 440, width: 300, height: 40 })).toBe(false);
      });
    });
  });
});

describe('cutFromArea', () => {
  describe('GIVEN an area with something in its way', () => {
    describe('WHEN the obstacle lies across the top', () => {
      test('THEN the area below it is left', () => {
        expect(cutFromArea({ x: 0, y: 0, width: 400, height: 800 }, { x: 12, y: 12, width: 376, height: 200 })).toEqual(
          { x: 0, y: 212, width: 400, height: 588 },
        );
      });
    });

    describe('WHEN the obstacle fills a corner', () => {
      test('THEN the roomiest side is left', () => {
        expect(cutFromArea({ x: 0, y: 0, width: 800, height: 400 }, { x: 0, y: 150, width: 300, height: 250 })).toEqual(
          { x: 300, y: 0, width: 500, height: 400 },
        );
      });
    });

    describe('WHEN the obstacle is somewhere else', () => {
      test('THEN the area stays whole', () => {
        expect(cutFromArea({ x: 0, y: 0, width: 400, height: 400 }, { x: 0, y: 400, width: 400, height: 100 })).toEqual(
          { x: 0, y: 0, width: 400, height: 400 },
        );
      });
    });
  });
});

describe('revealFocusedField', () => {
  let scrollIntoView: ReturnType<typeof stubScrollIntoView>;

  describe('GIVEN an open keyboard and a focused field', () => {
    beforeEach(() => {
      stubVisualViewport().resize({ height: 500 });
      scrollIntoView = stubScrollIntoView();
      document.body.innerHTML = '<form><input /></form><aside></aside>';
      document.querySelector('input')?.focus();
    });

    describe('WHEN its container is revealed', () => {
      beforeEach(() => {
        revealFocusedField(document.querySelector('form'));
      });

      test('THEN the field scrolls to the nearest edge at once', () => {
        expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: 'nearest', behavior: 'instant' });
      });
    });

    describe('WHEN another container is revealed', () => {
      beforeEach(() => {
        revealFocusedField(document.querySelector('aside'));
      });

      test('THEN nothing scrolls', () => {
        expect(scrollIntoView).not.toHaveBeenCalled();
      });
    });
  });
});
