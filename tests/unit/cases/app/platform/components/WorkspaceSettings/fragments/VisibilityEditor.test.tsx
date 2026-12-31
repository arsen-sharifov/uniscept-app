import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { TNavItem, TVisibilitySubject } from '@interfaces';

import { setElementLayout } from '@mocks/browser';
import { translate, TRANSLATIONS } from '@mocks/i18n';
import { MEMBER_ROLE } from '@mocks/roles';
import { BRANCHING_TREE } from '@mocks/sidebar';
import { SMART_TOOLTIP_DELAY_MS } from '@mocks/tooltip';
import { MEMBER_ROLE_VISIBILITY, PERSON_FOLLOWING_ROLE } from '@mocks/visibility';
import { VisibilityEditor } from '@/app/platform/components/WorkspaceSettings/fragments';

vi.mock('@/i18n', () => import('@mocks/i18n'));

const onSave = vi.fn();
const onClose = vi.fn();

const renderEditor = (subject: TVisibilitySubject, items: TNavItem[] = BRANCHING_TREE) =>
  render(
    <VisibilityEditor
      subject={subject}
      items={items}
      initialVisibility={MEMBER_ROLE_VISIBILITY}
      onSave={onSave}
      onClose={onClose}
    />,
  );

const itemOption = (name: string) => screen.getByRole('button', { name: new RegExp(`^${name}`) });

const hiddenItem = (name: string) =>
  screen.getByRole('button', {
    name: new RegExp(`^${name}.*${TRANSLATIONS.platform.workspaceSettings.visibility.hidden}$`),
  });

const visibleItem = (name: string) =>
  screen.getByRole('button', {
    name: new RegExp(`^${name}.*${TRANSLATIONS.platform.workspaceSettings.visibility.visible}$`),
  });

const hiddenList = () =>
  screen.getByRole('group', { name: TRANSLATIONS.platform.workspaceSettings.visibility.exceptList });

const modeOption = (label: string) => screen.getByRole('radio', { name: new RegExp(`^${label}`) });

const title = () => screen.getByRole('heading', { name: TRANSLATIONS.platform.workspaceSettings.roleNames.member });

const titleText = () => within(title()).getByText(TRANSLATIONS.platform.workspaceSettings.roleNames.member);

const saveButton = () => screen.getByRole('button', { name: TRANSLATIONS.platform.workspaceSettings.visibility.save });

afterEach(() => {
  vi.useRealTimers();
});

describe('VisibilityEditor', () => {
  describe('GIVEN a role that sees everything except the inner folder', () => {
    beforeEach(() => {
      renderEditor({ type: 'role', role: MEMBER_ROLE });
    });

    describe('WHEN the editor opens', () => {
      test('THEN the role is named and gets the focus', () => {
        expect(
          screen.getByRole('group', { name: TRANSLATIONS.platform.workspaceSettings.roleNames.member }),
        ).toContainElement(title());
        expect(title()).toHaveFocus();
        expect(screen.getByText(TRANSLATIONS.platform.workspaceSettings.visibility.roleCaption)).toBeInTheDocument();
      });

      test('THEN the folder is chosen and covers its content', () => {
        expect(modeOption(TRANSLATIONS.platform.workspaceSettings.visibility.except)).toBeChecked();
        expect(hiddenItem('Folder f2')).toHaveAttribute('aria-disabled', 'false');
        expect(hiddenItem('Thread t1')).toHaveAttribute('aria-disabled', 'true');
        expect(visibleItem('Thread t2')).toHaveAttribute('aria-disabled', 'false');
      });

      test('THEN the eye is open next to what is visible and crossed out next to what is hidden', () => {
        expect(visibleItem('Thread t2').querySelector('.lucide-eye')).toBeInTheDocument();
        expect(hiddenItem('Folder f2').querySelector('.lucide-eye-off')).toBeInTheDocument();
        expect(hiddenItem('Thread t1').querySelector('.lucide-eye-off')).toBeInTheDocument();
      });

      test('THEN the list is named and an item inside a folder is described by it', () => {
        expect(hiddenList()).toContainElement(itemOption('Folder f1'));
        expect(itemOption('Thread t1')).toHaveAccessibleDescription('Folder f2');
        expect(itemOption('Folder f1')).not.toHaveAccessibleDescription();
      });
    });

    describe('WHEN the pointer rests on a name that does not fit', () => {
      beforeEach(() => {
        vi.useFakeTimers();
        setElementLayout(screen.getByText('Thread t2').parentElement!, { scrollWidth: 160, clientWidth: 100 });
        fireEvent.mouseEnter(screen.getByText('Thread t2'));
        act(() => vi.advanceTimersByTime(SMART_TOOLTIP_DELAY_MS));
      });

      test('THEN the whole name shows', () => {
        expect(screen.getByRole('tooltip')).toHaveTextContent('Thread t2');
      });
    });

    describe('WHEN the pointer rests on a title that does not fit', () => {
      beforeEach(() => {
        vi.useFakeTimers();
        setElementLayout(titleText(), { scrollWidth: 160, clientWidth: 100 });
        fireEvent.mouseEnter(titleText());
        act(() => vi.advanceTimersByTime(SMART_TOOLTIP_DELAY_MS));
      });

      test('THEN the whole title shows', () => {
        expect(screen.getByRole('tooltip')).toHaveTextContent(TRANSLATIONS.platform.workspaceSettings.roleNames.member);
      });
    });

    describe('WHEN a thread covered by the folder is clicked and the form is saved', () => {
      beforeEach(async () => {
        onSave.mockResolvedValue(true);
        fireEvent.click(itemOption('Thread t1'));
        await act(async () => {
          fireEvent.click(saveButton());
        });
      });

      test('THEN the thread stays covered and is not chosen on its own', () => {
        expect(hiddenItem('Thread t1')).toBeInTheDocument();
        expect(onSave).toHaveBeenCalledExactlyOnceWith({ mode: 'except', itemIds: ['f2'] });
      });
    });

    describe('WHEN the outer folder is hidden too and the change is saved', () => {
      beforeEach(async () => {
        onSave.mockResolvedValue(true);
        fireEvent.click(itemOption('Folder f1'));
        await act(async () => {
          fireEvent.click(saveButton());
        });
      });

      test('THEN the outer folder replaces the inner one and the editor closes', () => {
        expect(onSave).toHaveBeenCalledExactlyOnceWith({ mode: 'except', itemIds: ['f1'] });
        expect(onClose).toHaveBeenCalledOnce();
      });
    });

    describe('WHEN only one thread from the inner folder is chosen instead', () => {
      beforeEach(async () => {
        onSave.mockResolvedValue(true);
        fireEvent.click(modeOption(TRANSLATIONS.platform.workspaceSettings.visibility.only));
        fireEvent.click(itemOption('Thread t1'));
        await act(async () => {
          fireEvent.click(saveButton());
        });
      });

      test('THEN only that thread is saved as visible', () => {
        expect(onSave).toHaveBeenCalledExactlyOnceWith({ mode: 'only', itemIds: ['t1'] });
        expect(visibleItem('Thread t1')).toBeInTheDocument();
        expect(hiddenItem('Folder f2')).toBeInTheDocument();
      });

      test('THEN the note explains where the thread appears', () => {
        expect(screen.getByText(TRANSLATIONS.platform.workspaceSettings.visibility.detachedNote)).toBeInTheDocument();
      });
    });

    describe('WHEN the other choice is looked at and the first one is picked again', () => {
      beforeEach(() => {
        fireEvent.click(modeOption(TRANSLATIONS.platform.workspaceSettings.visibility.only));
        fireEvent.click(modeOption(TRANSLATIONS.platform.workspaceSettings.visibility.except));
      });

      test('THEN what was chosen is still there', () => {
        expect(hiddenItem('Folder f2')).toBeInTheDocument();
        expect(visibleItem('Folder f1')).toBeInTheDocument();
        expect(
          screen.queryByText(TRANSLATIONS.platform.workspaceSettings.visibility.detachedNote),
        ).not.toBeInTheDocument();
      });
    });

    describe('WHEN the change is still being saved', () => {
      beforeEach(() => {
        onSave.mockReturnValue(new Promise(() => {}));
        act(() => saveButton().focus());
        fireEvent.click(saveButton());
      });

      test('THEN nothing can be changed or closed until it lands', () => {
        expect(itemOption('Thread t3')).toBeDisabled();
        expect(
          screen.getByRole('button', { name: TRANSLATIONS.platform.workspaceSettings.visibility.cancel }),
        ).toBeDisabled();
        expect(
          screen.getByRole('button', { name: TRANSLATIONS.platform.workspaceSettings.visibility.saving }),
        ).toBeDisabled();
      });

      test('THEN the focus waits on the title', () => {
        expect(title()).toHaveFocus();
      });
    });

    describe('WHEN the save fails', () => {
      beforeEach(async () => {
        const saving = Promise.withResolvers<boolean>();
        onSave.mockReturnValue(saving.promise);
        act(() => saveButton().focus());
        fireEvent.click(saveButton());
        await act(async () => {
          saving.resolve(false);
        });
      });

      test('THEN the editor stays open and the button is ready for another try', () => {
        expect(onClose).not.toHaveBeenCalled();
        expect(saveButton()).toBeEnabled();
        expect(saveButton()).toHaveFocus();
      });
    });

    describe('WHEN the edit is cancelled', () => {
      beforeEach(() => {
        fireEvent.click(itemOption('Thread t3'));
        fireEvent.click(
          screen.getByRole('button', { name: TRANSLATIONS.platform.workspaceSettings.visibility.cancel }),
        );
      });

      test('THEN nothing is saved', () => {
        expect(onClose).toHaveBeenCalledOnce();
        expect(onSave).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN a person in a workspace without threads and folders', () => {
    beforeEach(() => {
      renderEditor({ type: 'member', member: PERSON_FOLLOWING_ROLE }, []);
    });

    describe('WHEN the editor opens', () => {
      test('THEN it names the role it replaces and has nothing to choose', () => {
        expect(screen.getByRole('heading', { name: 'User member' })).toBeInTheDocument();
        expect(
          screen.getByText(
            translate('platform.workspaceSettings.visibility.personCaption', {
              role: TRANSLATIONS.platform.workspaceSettings.roleNames.member,
            }),
          ),
        ).toBeInTheDocument();
        expect(screen.getByText(TRANSLATIONS.platform.workspaceSettings.visibility.noItems)).toBeInTheDocument();
        expect(within(hiddenList()).queryByRole('button')).not.toBeInTheDocument();
      });
    });
  });
});
