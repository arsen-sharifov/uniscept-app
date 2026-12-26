import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { NARROW_SCREEN_QUERY } from '@constants';
import { elementAt, stubAnimationFrame, stubMediaQueries, stubResizeObserver } from '@mocks/browser';
import { PHONE_HELP_RECT, PHONE_HINT_SIZE, PHONE_SCREEN } from '@mocks/geometry';
import { TRANSLATIONS } from '@mocks/i18n';
import { TourHint } from '@/components/Tour';
import { useOnboardingStore } from '@/lib/onboarding';

vi.mock('@/i18n', () => import('@mocks/i18n'));

let observer: ReturnType<typeof stubResizeObserver>;

beforeEach(() => {
  observer = stubResizeObserver();
});

afterEach(() => {
  useOnboardingStore.getState().forget();
  vi.unstubAllGlobals();
});

describe('TourHint', () => {
  describe('GIVEN the first run was just finished', () => {
    beforeEach(() => {
      useOnboardingStore.setState({ hint: 'afterTour' });
    });

    describe('WHEN the pointer shows', () => {
      beforeEach(() => {
        render(<TourHint hint="afterTour" />);
      });

      test('THEN it invites the user to keep learning from the help menu', () => {
        expect(screen.getByText(TRANSLATIONS.platform.onboarding.continueHint.afterTour.title)).toBeInTheDocument();
        expect(screen.getByText(TRANSLATIONS.platform.onboarding.continueHint.afterTour.body)).toBeInTheDocument();
      });
    });

    describe('WHEN the guides are opened from it', () => {
      beforeEach(() => {
        render(<TourHint hint="afterTour" />);
        fireEvent.click(screen.getByText(TRANSLATIONS.platform.onboarding.continueHint.open));
      });

      test('THEN the picker opens and the pointer goes away', () => {
        expect(useOnboardingStore.getState()).toMatchObject({ pickerOpen: true, hint: null });
      });
    });
  });

  describe('GIVEN the tour was declined', () => {
    beforeEach(() => {
      useOnboardingStore.setState({ hint: 'afterDecline' });
    });

    describe('WHEN the pointer shows', () => {
      beforeEach(() => {
        render(<TourHint hint="afterDecline" />);
      });

      test('THEN it says where the tour waits', () => {
        expect(screen.getByText(TRANSLATIONS.platform.onboarding.continueHint.afterDecline.title)).toBeInTheDocument();
        expect(screen.getByText(TRANSLATIONS.platform.onboarding.continueHint.afterDecline.body)).toBeInTheDocument();
      });
    });

    describe('WHEN it is dismissed', () => {
      beforeEach(() => {
        render(<TourHint hint="afterDecline" />);
        fireEvent.click(screen.getByText(TRANSLATIONS.platform.onboarding.continueHint.dismiss));
      });

      test('THEN the pointer goes away without opening anything', () => {
        expect(useOnboardingStore.getState()).toMatchObject({ pickerOpen: false, hint: null });
      });
    });
  });

  describe('GIVEN a phone with the help button in the bottom toolbar', () => {
    let help: HTMLElement;

    beforeEach(() => {
      vi.stubGlobal('innerWidth', PHONE_SCREEN.width);
      vi.stubGlobal('innerHeight', PHONE_SCREEN.height);
      vi.spyOn(HTMLDialogElement.prototype, 'offsetWidth', 'get').mockReturnValue(PHONE_HINT_SIZE.width);
      vi.spyOn(HTMLDialogElement.prototype, 'offsetHeight', 'get').mockReturnValue(PHONE_HINT_SIZE.height);
      stubMediaQueries().change(NARROW_SCREEN_QUERY, true);
      help = elementAt({ 'data-tour': 'toolbarHelp' }, PHONE_HELP_RECT);
      document.body.append(help);
    });

    afterEach(() => {
      help.remove();
    });

    describe('WHEN the pointer shows', () => {
      beforeEach(() => {
        const frames = stubAnimationFrame();
        render(<TourHint hint="afterTour" />);
        act(() => {
          observer.resize();
          frames.flush();
        });
      });

      test('THEN it stands right above the help button instead of over the menu button', () => {
        expect(document.querySelector('[data-tour-hint]')).toHaveStyle({ top: '369px', left: '28px' });
      });
    });
  });
});
