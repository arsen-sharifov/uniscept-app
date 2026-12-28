import { describe, expect, test } from 'vitest';

import { EXAMPLE_COMMENT_RESERVE } from '@constants';
import {
  EXAMPLE_CANVAS_RECT,
  EXAMPLE_CORNER_CARD_RECT,
  EXAMPLE_FLAT_CONTENT,
  EXAMPLE_MARGINS,
  EXAMPLE_SIDEBAR_CARD_RECT,
  EXAMPLE_TALL_CONTENT,
} from '@mocks/onboarding';
import { pickTourFitPadding } from '@/lib/onboarding';

describe('pickTourFitPadding', () => {
  describe('GIVEN no tour card on screen', () => {
    describe('WHEN the padding is picked', () => {
      test('THEN the canvas keeps its usual margins', () => {
        expect(pickTourFitPadding(EXAMPLE_CANVAS_RECT, null, EXAMPLE_TALL_CONTENT)).toEqual(EXAMPLE_MARGINS);
      });
    });
  });

  describe('GIVEN a tour card that stays over the sidebar', () => {
    describe('WHEN the padding is picked', () => {
      test('THEN the canvas keeps its usual margins', () => {
        expect(pickTourFitPadding(EXAMPLE_CANVAS_RECT, EXAMPLE_SIDEBAR_CARD_RECT, EXAMPLE_TALL_CONTENT)).toEqual(
          EXAMPLE_MARGINS,
        );
      });
    });
  });

  describe('GIVEN a tour card that reaches into the bottom-left of the canvas', () => {
    describe('WHEN the padding is picked for a tall graph', () => {
      test('THEN the graph moves to the free strip beside the card', () => {
        expect(pickTourFitPadding(EXAMPLE_CANVAS_RECT, EXAMPLE_CORNER_CARD_RECT, EXAMPLE_TALL_CONTENT)).toEqual({
          ...EXAMPLE_MARGINS,
          left: 148,
        });
      });
    });

    describe('WHEN the padding is picked for a wide flat graph', () => {
      test('THEN the graph moves to the free strip above the card', () => {
        expect(pickTourFitPadding(EXAMPLE_CANVAS_RECT, EXAMPLE_CORNER_CARD_RECT, EXAMPLE_FLAT_CONTENT)).toEqual({
          ...EXAMPLE_MARGINS,
          bottom: 236,
        });
      });
    });
  });

  describe('GIVEN room kept free for an open comments panel', () => {
    describe('WHEN the padding is picked', () => {
      test('THEN the reserve is added to the margin on its side', () => {
        expect(pickTourFitPadding(EXAMPLE_CANVAS_RECT, null, EXAMPLE_TALL_CONTENT, EXAMPLE_COMMENT_RESERVE)).toEqual({
          ...EXAMPLE_MARGINS,
          right: 368,
        });
      });
    });
  });
});
