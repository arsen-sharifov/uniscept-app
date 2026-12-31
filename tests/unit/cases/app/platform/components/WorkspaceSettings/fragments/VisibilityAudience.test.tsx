import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { setElementLayout } from '@mocks/browser';
import { translate, TRANSLATIONS } from '@mocks/i18n';
import { BRANCHING_TREE } from '@mocks/sidebar';
import { SMART_TOOLTIP_DELAY_MS } from '@mocks/tooltip';
import { AUDIENCE_BY_ITEM } from '@mocks/visibility';
import { VisibilityAudience } from '@/app/platform/components/WorkspaceSettings/fragments';

vi.mock('@/i18n', () => import('@mocks/i18n'));

const itemButton = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}`) });

afterEach(() => {
  vi.useRealTimers();
});

describe('VisibilityAudience', () => {
  describe('GIVEN a workspace where some people see less', () => {
    beforeEach(() => {
      render(<VisibilityAudience items={BRANCHING_TREE} audienceByItem={AUDIENCE_BY_ITEM} memberCount={4} />);
    });

    describe('WHEN the list renders', () => {
      test('THEN each item shows how many people see it', () => {
        expect(itemButton('Folder f2')).toHaveTextContent(
          translate('platform.workspaceSettings.visibility.audienceCount', { count: 2, total: 4 }),
        );
        expect(itemButton('Thread t3')).toHaveTextContent(
          TRANSLATIONS.platform.workspaceSettings.visibility.audienceEveryone,
        );
        expect(itemButton('Folder f2')).toHaveAttribute('aria-expanded', 'false');
      });

      test('THEN an item inside a folder is described by it', () => {
        expect(itemButton('Folder f2')).toHaveAccessibleDescription('Folder f1');
      });
    });

    describe('WHEN an item opens', () => {
      beforeEach(() => {
        fireEvent.click(itemButton('Folder f2'));
      });

      test('THEN only the people who see it are listed', () => {
        expect(itemButton('Folder f2')).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getAllByText(/^User /).map((name) => name.textContent)).toEqual(['User owner', 'User viewer']);
      });
    });

    describe('WHEN the pointer rests on a name that does not fit', () => {
      beforeEach(() => {
        vi.useFakeTimers();
        setElementLayout(screen.getByText('Folder f2').parentElement!, { scrollWidth: 160, clientWidth: 100 });
        fireEvent.mouseEnter(screen.getByText('Folder f2'));
        act(() => vi.advanceTimersByTime(SMART_TOOLTIP_DELAY_MS));
      });

      test('THEN the whole name shows', () => {
        expect(screen.getByRole('tooltip')).toHaveTextContent('Folder f2');
      });
    });
  });

  describe('GIVEN a workspace without threads and folders', () => {
    beforeEach(() => {
      render(<VisibilityAudience items={[]} audienceByItem={new Map()} memberCount={4} />);
    });

    describe('WHEN the list renders', () => {
      test('THEN it says there is nothing to check', () => {
        expect(screen.getByText(TRANSLATIONS.platform.workspaceSettings.visibility.noItems)).toBeInTheDocument();
        expect(screen.queryByRole('list')).not.toBeInTheDocument();
      });
    });
  });
});
