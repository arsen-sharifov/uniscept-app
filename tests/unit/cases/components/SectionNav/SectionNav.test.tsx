import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { REDUCED_MOTION_QUERY } from '@constants';
import { stubMediaQueries, stubScrollIntoView } from '@mocks/browser';
import { SECTION_NAV_GROUPS } from '@mocks/sectionNav';
import { SectionNav } from '@/components/SectionNav';

const onSectionChange = vi.fn();

const section = (name: string) => screen.getByRole('button', { name });

let scrollIntoView: ReturnType<typeof stubScrollIntoView>;
let media: ReturnType<typeof stubMediaQueries>;
let rerender: ReturnType<typeof render>['rerender'];

const navOn = (activeSection: 'profile' | 'alerts' | 'look') => (
  <SectionNav
    tour="settingsNav"
    groups={SECTION_NAV_GROUPS}
    activeSection={activeSection}
    onSectionChange={onSectionChange}
  />
);

beforeEach(() => {
  scrollIntoView = stubScrollIntoView();
  media = stubMediaQueries();
});

describe('SectionNav', () => {
  describe('GIVEN grouped sections with the first one open', () => {
    beforeEach(() => {
      ({ rerender } = render(navOn('profile')));
    });

    describe('WHEN it renders', () => {
      test('THEN every section is offered under the name of its group', () => {
        expect(screen.getAllByRole('button').map((element) => element.textContent)).toEqual([
          'Profile',
          'Alerts',
          'Look',
        ]);
        expect(screen.getByText('Account')).toBeInTheDocument();
        expect(screen.getByText('Preferences')).toBeInTheDocument();
      });

      test('THEN only the open section is the current page', () => {
        expect(section('Profile')).toHaveAttribute('aria-current', 'page');
        expect(section('Alerts')).not.toHaveAttribute('aria-current');
      });

      test('THEN the tour finds the navigation and its sections', () => {
        expect(section('Profile')).toHaveAttribute('data-tour', 'settingsProfileNav');
        expect(section('Profile').closest('[data-tour="settingsNav"]')).toBeInTheDocument();
      });
    });

    describe('WHEN another section is pressed', () => {
      beforeEach(() => {
        fireEvent.click(section('Look'));
      });

      test('THEN it is reported', () => {
        expect(onSectionChange).toHaveBeenCalledExactlyOnceWith('look');
      });
    });

    describe('WHEN another section opens', () => {
      beforeEach(() => {
        scrollIntoView.mockClear();
        rerender(navOn('look'));
      });

      test('THEN the row slides until the section is in its middle', () => {
        expect(scrollIntoView.mock.contexts).toEqual([section('Look')]);
        expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({
          behavior: 'smooth',
          block: 'nearest',
          inline: 'center',
        });
      });
    });

    describe('WHEN another section opens for a person who asked for less motion', () => {
      beforeEach(() => {
        media.change(REDUCED_MOTION_QUERY, true);
        scrollIntoView.mockClear();
        rerender(navOn('look'));
      });

      test('THEN the row jumps there', () => {
        expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ behavior: 'instant' }));
      });
    });
  });
});
