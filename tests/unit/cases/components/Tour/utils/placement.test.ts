import { describe, expect, test } from 'vitest';

import {
  BROWSER_VIEWPORT,
  CARD_SIZE,
  COMPACT_STEP_CARD_SIZE,
  LANDSCAPE_COMMENTS_RECT,
  LANDSCAPE_PHONE_SCREEN,
  LANDSCAPE_STEP_CARD_SIZE,
  LEFT_OF_MIDDLE_ANCHOR_RECT,
  LOW_ANCHOR_RECT,
  NARROW_STEP_CARD_SIZE,
  NOTCHED_AREA,
  PHONE_LOW_ANCHOR_RECT,
  PHONE_SCREEN,
  PHONE_STEP_CARD_SIZE,
  PHONE_TOP_ANCHOR_RECT,
  PLACEMENT_ANCHOR_RECT,
  RIGHT_OF_MIDDLE_ANCHOR_RECT,
  ZOOMED_LAPTOP_VIEWPORT,
} from '@mocks/geometry';
import { placeCard, placeCardInArea, readCardSide } from '@/components/Tour/utils';

describe('placeCard', () => {
  describe('GIVEN an anchor with room on every side', () => {
    describe('WHEN the card is placed', () => {
      test('THEN it sits beside the anchor on the requested side', () => {
        expect(placeCard(PLACEMENT_ANCHOR_RECT, 'right', CARD_SIZE, BROWSER_VIEWPORT)).toEqual({ left: 838, top: 340 });
        expect(placeCard(PLACEMENT_ANCHOR_RECT, 'left', CARD_SIZE, BROWSER_VIEWPORT)).toEqual({ left: 382, top: 340 });
        expect(placeCard(PLACEMENT_ANCHOR_RECT, 'top', CARD_SIZE, BROWSER_VIEWPORT)).toEqual({ left: 610, top: 222 });
        expect(placeCard(PLACEMENT_ANCHOR_RECT, 'bottom', CARD_SIZE, BROWSER_VIEWPORT)).toEqual({
          left: 610,
          top: 458,
        });
      });
    });
  });

  describe('GIVEN a step that explains instead of pointing', () => {
    describe('WHEN the card is placed in the center', () => {
      test('THEN it sits in the middle of the viewport, anchor or not', () => {
        expect(placeCard(null, 'center', CARD_SIZE, BROWSER_VIEWPORT)).toEqual({ left: 570, top: 370 });
        expect(placeCard(PLACEMENT_ANCHOR_RECT, 'center', CARD_SIZE, BROWSER_VIEWPORT)).toEqual({
          left: 570,
          top: 370,
        });
      });
    });
  });

  describe('GIVEN a step that docks its card in the corner', () => {
    describe('WHEN the card is placed', () => {
      test('THEN it sits in the bottom-left corner of the viewport, anchor or not', () => {
        expect(placeCard(null, 'corner', CARD_SIZE, BROWSER_VIEWPORT)).toEqual({ left: 12, top: 728 });
        expect(placeCard(PLACEMENT_ANCHOR_RECT, 'corner', CARD_SIZE, BROWSER_VIEWPORT)).toEqual({
          left: 12,
          top: 728,
        });
      });
    });
  });

  describe('GIVEN an anchor pinned to the right edge', () => {
    describe('WHEN the card is asked for the right side', () => {
      test('THEN it flips to the left', () => {
        const edge = { top: 400, left: 1380, width: 44, height: 44 };

        expect(placeCard(edge, 'right', CARD_SIZE, BROWSER_VIEWPORT)).toEqual({ left: 1062, top: 342 });
      });
    });
  });

  describe('GIVEN a tall card beside a short anchor near the top edge', () => {
    describe('WHEN the card is placed', () => {
      test('THEN it stays beside the anchor and only slides down into view', () => {
        const switcher = { top: 65, left: 10, width: 260, height: 50 };

        expect(placeCard(switcher, 'right', { width: 420, height: 200 }, BROWSER_VIEWPORT)).toEqual({
          left: 288,
          top: 12,
        });
      });
    });
  });

  describe('GIVEN an anchor that fills the viewport', () => {
    describe('WHEN the card is placed', () => {
      test('THEN it falls back to the bottom of the screen', () => {
        const wide = { top: 0, left: 0, width: 1440, height: 900 };

        expect(placeCard(wide, 'right', CARD_SIZE, BROWSER_VIEWPORT)).toEqual({ left: 570, top: 686 });
      });
    });
  });

  describe('GIVEN a window too small for the card beside an anchor right of the middle', () => {
    describe('WHEN the card is placed', () => {
      test('THEN it moves to the bottom left corner so the anchor stays visible', () => {
        expect(placeCard(RIGHT_OF_MIDDLE_ANCHOR_RECT, 'right', NARROW_STEP_CARD_SIZE, ZOOMED_LAPTOP_VIEWPORT)).toEqual({
          left: 12,
          top: 46,
        });
      });
    });
  });

  describe('GIVEN a window too small for the card beside an anchor left of the middle', () => {
    describe('WHEN the card is placed', () => {
      test('THEN it moves to the bottom right corner so the anchor stays visible', () => {
        expect(placeCard(LEFT_OF_MIDDLE_ANCHOR_RECT, 'right', NARROW_STEP_CARD_SIZE, ZOOMED_LAPTOP_VIEWPORT)).toEqual({
          left: 331,
          top: 46,
        });
      });
    });
  });

  describe('GIVEN a window too small for the card beside an anchor low in the window', () => {
    describe('WHEN the card is placed', () => {
      test('THEN it moves to the top corner where it covers none of the anchor', () => {
        expect(placeCard(LOW_ANCHOR_RECT, 'right', COMPACT_STEP_CARD_SIZE, ZOOMED_LAPTOP_VIEWPORT)).toEqual({
          left: 12,
          top: 12,
        });
      });
    });
  });

  describe('GIVEN no anchor yet', () => {
    describe('WHEN the card is placed', () => {
      test('THEN it uses the same unanchored spot', () => {
        expect(placeCard(null, 'right', CARD_SIZE, BROWSER_VIEWPORT)).toEqual({ left: 570, top: 686 });
      });
    });
  });

  describe('GIVEN a card that has not been measured', () => {
    describe('WHEN the card is placed', () => {
      test('THEN it waits in the unanchored spot instead of jumping', () => {
        expect(placeCard(PLACEMENT_ANCHOR_RECT, 'right', { width: 0, height: 0 }, BROWSER_VIEWPORT)).toEqual({
          left: 720,
          top: 846,
        });
      });
    });
  });

  describe('GIVEN a card almost as wide as the screen that keeps to a corner', () => {
    describe('WHEN the card is placed', () => {
      test('THEN it goes to the top, away from the tools at the bottom', () => {
        expect(placeCard(null, 'corner', PHONE_STEP_CARD_SIZE, PHONE_SCREEN)).toEqual({ left: 12, top: 12 });
      });
    });
  });

  describe('GIVEN a card much narrower than the screen that keeps to a corner', () => {
    describe('WHEN the card is placed', () => {
      test('THEN it goes to the bottom left', () => {
        expect(placeCard(null, 'corner', CARD_SIZE, BROWSER_VIEWPORT)).toEqual({ left: 12, top: 728 });
      });
    });
  });

  describe('GIVEN a card docked on an upright phone', () => {
    describe('WHEN nothing outside the canvas has to stay visible', () => {
      test('THEN it goes to the top, away from the tools at the bottom', () => {
        expect(placeCard(null, 'dock', PHONE_STEP_CARD_SIZE, PHONE_SCREEN)).toEqual({ left: 12, top: 12 });
      });
    });

    describe('WHEN the anchor is at the bottom', () => {
      test('THEN it stays at the top', () => {
        expect(placeCard(PHONE_LOW_ANCHOR_RECT, 'dock', PHONE_STEP_CARD_SIZE, PHONE_SCREEN)).toEqual({
          left: 12,
          top: 12,
        });
      });
    });

    describe('WHEN the anchor is at the top', () => {
      test('THEN it moves to the bottom', () => {
        expect(placeCard(PHONE_TOP_ANCHOR_RECT, 'dock', PHONE_STEP_CARD_SIZE, PHONE_SCREEN)).toEqual({
          left: 12,
          top: 428,
        });
      });
    });
  });

  describe('GIVEN a card docked on a phone held sideways', () => {
    describe('WHEN nothing outside the canvas has to stay visible', () => {
      test('THEN it goes to the bottom left', () => {
        expect(placeCard(null, 'dock', LANDSCAPE_STEP_CARD_SIZE, LANDSCAPE_PHONE_SCREEN)).toEqual({
          left: 12,
          top: 153,
        });
      });
    });

    describe('WHEN the comments fill the bottom', () => {
      test('THEN it moves to the corner that covers the least of them', () => {
        expect(placeCard(LANDSCAPE_COMMENTS_RECT, 'dock', LANDSCAPE_STEP_CARD_SIZE, LANDSCAPE_PHONE_SCREEN)).toEqual({
          left: 432,
          top: 12,
        });
      });
    });
  });
});

describe('readCardSide', () => {
  describe('GIVEN a usable area that starts below a notch', () => {
    describe('WHEN the card sits in either half of it', () => {
      test('THEN the half is named after the middle of the card', () => {
        expect(readCardSide(20, CARD_SIZE, NOTCHED_AREA)).toBe('top');
        expect(readCardSide(600, CARD_SIZE, NOTCHED_AREA)).toBe('bottom');
      });
    });
  });
});

describe('placeCardInArea', () => {
  describe('GIVEN a screen whose usable area starts away from its edges', () => {
    describe('WHEN a card is placed beside an anchor', () => {
      test('THEN it sits beside the anchor in screen coordinates', () => {
        expect(placeCardInArea(PLACEMENT_ANCHOR_RECT, 'right', CARD_SIZE, NOTCHED_AREA)).toEqual({
          left: 838,
          top: 340,
        });
      });
    });

    describe('WHEN a card is placed in the corner', () => {
      test('THEN the corner belongs to the usable area', () => {
        expect(placeCardInArea(null, 'corner', CARD_SIZE, NOTCHED_AREA)).toEqual({ left: 52, top: 648 });
      });
    });
  });
});
