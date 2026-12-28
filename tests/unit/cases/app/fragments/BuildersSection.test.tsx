import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import {
  setElementLayout,
  stubAnimationFrame,
  stubFontsReady,
  stubIntersectionObserver,
  stubProperty,
  stubResizeObserver,
} from '@mocks/browser';
import { BUILDER_CARD_STEP_PX, BUILDER_CARD_TITLES, BUILDER_ROW_START_PX } from '@mocks/landing';
import { BuildersSection } from '@/app/fragments/BuildersSection';

vi.mock('@/i18n', () => import('@mocks/i18n'));

const scrollTo = vi.fn();

const tab = (index: number) => screen.getByRole('button', { name: BUILDER_CARD_TITLES[index] });

const row = () => tab(0).parentElement?.nextElementSibling as HTMLElement;

let fonts: ReturnType<typeof stubFontsReady>;
let visibility: ReturnType<typeof stubIntersectionObserver>;

beforeEach(() => {
  stubAnimationFrame();
  stubResizeObserver();
  stubProperty(Element.prototype, 'scrollTo', scrollTo);
  fonts = stubFontsReady();
  visibility = stubIntersectionObserver();
  render(<BuildersSection />);
  [...row().children].forEach((card, index) =>
    setElementLayout(card as HTMLElement, { offsetLeft: BUILDER_ROW_START_PX + index * BUILDER_CARD_STEP_PX }),
  );
});

afterEach(() => {
  fonts.restore();
  vi.unstubAllGlobals();
});

describe('BuildersSection', () => {
  describe('GIVEN a row of cards with a tab for each', () => {
    describe('WHEN it renders', () => {
      test('THEN the first tab is current', () => {
        expect(BUILDER_CARD_TITLES.map((_, index) => tab(index).getAttribute('aria-pressed'))).toEqual([
          'true',
          'false',
          'false',
        ]);
      });
    });

    describe('WHEN another card is swiped into view', () => {
      beforeEach(() => {
        act(() => visibility.intersect(row().children[1]));
      });

      test('THEN its tab becomes current', () => {
        expect(BUILDER_CARD_TITLES.map((_, index) => tab(index).getAttribute('aria-pressed'))).toEqual([
          'false',
          'true',
          'false',
        ]);
      });
    });

    describe('WHEN a tab is pressed', () => {
      beforeEach(() => {
        fireEvent.click(tab(2));
      });

      test('THEN the row scrolls to its card', () => {
        expect(scrollTo).toHaveBeenCalledExactlyOnceWith({ left: BUILDER_CARD_STEP_PX * 2 });
        expect(scrollTo.mock.contexts[0]).toBe(row());
      });
    });
  });
});
