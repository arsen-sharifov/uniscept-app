import { act, fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import type { IVisibilityRule, TWorkspaceVisibility } from '@interfaces';

import { TRANSLATIONS } from '@mocks/i18n';
import { MEMBER_ROLE } from '@mocks/roles';
import { BRANCHING_TREE } from '@mocks/sidebar';
import { MEMBER_ROLE_VISIBILITY, VISIBILITY_MEMBERS, VISIBILITY_ROLES, VISIBILITY_RULES } from '@mocks/visibility';
import { VisibilitySection } from '@/app/platform/components/WorkspaceSettings/fragments';

vi.mock('@/i18n', () => import('@mocks/i18n'));

const onRetry = vi.fn();
const onChangeVisibility = vi.fn();
const onSaveVisibility = vi.fn();
const onFollowRole = vi.fn();

const section = (visibility: TWorkspaceVisibility, rules: IVisibilityRule[] | null, hasFailed = false) => (
  <VisibilitySection
    visibility={visibility}
    roles={VISIBILITY_ROLES}
    members={VISIBILITY_MEMBERS}
    items={BRANCHING_TREE}
    rules={rules}
    hasFailed={hasFailed}
    onRetry={onRetry}
    onChangeVisibility={onChangeVisibility}
    onSaveVisibility={onSaveVisibility}
    onFollowRole={onFollowRole}
  />
);

const rolesHeader = () =>
  screen.queryByRole('button', { name: new RegExp(`^${TRANSLATIONS.platform.workspaceSettings.sections.roles}`) });

const membersHeader = () =>
  screen.getByRole('button', { name: new RegExp(`^${TRANSLATIONS.platform.workspaceSettings.sections.members}`) });

const retryButton = () => screen.queryByRole('button', { name: TRANSLATIONS.common.errorPages.retry });

const option = (label: string) => screen.getByRole('radio', { name: new RegExp(`^${label}`) });

const changeMemberButton = () =>
  screen.getByRole('button', {
    name: `${TRANSLATIONS.platform.workspaceSettings.visibility.change}: ${TRANSLATIONS.platform.workspaceSettings.roleNames.member}`,
  });

const openMemberRole = () => {
  act(() => changeMemberButton().focus());
  fireEvent.click(changeMemberButton());
};

describe('VisibilitySection', () => {
  describe('GIVEN an open workspace', () => {
    beforeEach(() => {
      render(section('open', null));
    });

    describe('WHEN the section renders', () => {
      test('THEN no restrictions are shown', () => {
        expect(option(TRANSLATIONS.platform.workspaceSettings.visibility.open)).toBeChecked();
        expect(option(TRANSLATIONS.platform.workspaceSettings.visibility.restricted)).not.toBeChecked();
        expect(rolesHeader()).not.toBeInTheDocument();
      });
    });

    describe('WHEN the workspace is restricted', () => {
      beforeEach(async () => {
        await act(async () => {
          fireEvent.click(option(TRANSLATIONS.platform.workspaceSettings.visibility.restricted));
        });
      });

      test('THEN it applies at once', () => {
        expect(onChangeVisibility).toHaveBeenCalledExactlyOnceWith('restricted');
        expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-busy', 'false');
      });
    });

    describe('WHEN the restricted option is clicked again before the change lands', () => {
      beforeEach(() => {
        onChangeVisibility.mockReturnValue(new Promise(() => {}));
        fireEvent.click(option(TRANSLATIONS.platform.workspaceSettings.visibility.restricted));
        fireEvent.click(option(TRANSLATIONS.platform.workspaceSettings.visibility.restricted));
      });

      test('THEN the change is sent once and the options wait for it', () => {
        expect(onChangeVisibility).toHaveBeenCalledExactlyOnceWith('restricted');
        expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-busy', 'true');
      });
    });

    describe('WHEN the current option is picked again', () => {
      beforeEach(() => {
        fireEvent.click(option(TRANSLATIONS.platform.workspaceSettings.visibility.open));
      });

      test('THEN nothing is asked or changed', () => {
        expect(
          screen.queryByText(TRANSLATIONS.platform.workspaceSettings.visibility.reopenPrompt),
        ).not.toBeInTheDocument();
        expect(onChangeVisibility).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN a restricted workspace', () => {
    let rerender: ReturnType<typeof render>['rerender'];

    beforeEach(() => {
      ({ rerender } = render(section('restricted', VISIBILITY_RULES)));
    });

    describe('WHEN the open option is picked', () => {
      beforeEach(() => {
        fireEvent.click(option(TRANSLATIONS.platform.workspaceSettings.visibility.open));
      });

      test('THEN it asks first', () => {
        expect(screen.getByRole('alert')).toHaveTextContent(
          TRANSLATIONS.platform.workspaceSettings.visibility.reopenPrompt,
        );
        expect(onChangeVisibility).not.toHaveBeenCalled();
      });

      test('THEN the question takes the place of the explanation below the options', () => {
        expect(
          screen.getAllByText(TRANSLATIONS.platform.workspaceSettings.visibility.restrictedDescription),
        ).toHaveLength(1);
      });
    });

    describe('WHEN the open option is picked and confirmed', () => {
      beforeEach(async () => {
        fireEvent.click(option(TRANSLATIONS.platform.workspaceSettings.visibility.open));
        await act(async () => {
          fireEvent.click(
            screen.getByRole('button', { name: TRANSLATIONS.platform.workspaceSettings.visibility.reopenConfirm }),
          );
        });
      });

      test('THEN the workspace opens and the focus stays on the option', () => {
        expect(onChangeVisibility).toHaveBeenCalledExactlyOnceWith('open');
        expect(option(TRANSLATIONS.platform.workspaceSettings.visibility.open)).toHaveFocus();
      });
    });

    describe('WHEN a role is open while the workspace opens to everyone and is restricted again', () => {
      beforeEach(() => {
        openMemberRole();
        rerender(section('open', null));
        rerender(section('restricted', VISIBILITY_RULES));
      });

      test('THEN the lists show and the editor does not come back by itself', () => {
        expect(rolesHeader()).toBeVisible();
        expect(
          screen.queryByRole('button', { name: TRANSLATIONS.platform.workspaceSettings.visibility.save }),
        ).not.toBeInTheDocument();
      });
    });

    describe('WHEN the open option is picked and cancelled', () => {
      beforeEach(() => {
        fireEvent.click(option(TRANSLATIONS.platform.workspaceSettings.visibility.open));
        fireEvent.click(
          screen.getByRole('button', { name: TRANSLATIONS.platform.workspaceSettings.visibility.cancel }),
        );
      });

      test('THEN the workspace stays restricted and the focus stays on the option', () => {
        expect(
          screen.queryByText(TRANSLATIONS.platform.workspaceSettings.visibility.reopenPrompt),
        ).not.toBeInTheDocument();
        expect(onChangeVisibility).not.toHaveBeenCalled();
        expect(option(TRANSLATIONS.platform.workspaceSettings.visibility.open)).toHaveFocus();
      });
    });

    describe('WHEN a role is changed and saved', () => {
      beforeEach(async () => {
        onSaveVisibility.mockResolvedValue(true);
        openMemberRole();
        fireEvent.click(screen.getByRole('button', { name: /^Thread t2/ }));
        await act(async () => {
          fireEvent.click(
            screen.getByRole('button', { name: TRANSLATIONS.platform.workspaceSettings.visibility.save }),
          );
        });
      });

      test('THEN the new choice of that role is sent and the list returns to the same place', () => {
        expect(onSaveVisibility).toHaveBeenCalledExactlyOnceWith(
          { type: 'role', role: MEMBER_ROLE },
          { mode: 'except', itemIds: [...MEMBER_ROLE_VISIBILITY.itemIds, 't2'] },
        );
        expect(changeMemberButton()).toHaveFocus();
      });
    });

    describe('WHEN a role is opened', () => {
      beforeEach(() => {
        openMemberRole();
      });

      test('THEN only the editor can be reached', () => {
        expect(screen.getAllByRole('radio').map((radio) => radio.textContent)).toEqual([
          expect.stringContaining(TRANSLATIONS.platform.workspaceSettings.visibility.except),
          expect.stringContaining(TRANSLATIONS.platform.workspaceSettings.visibility.only),
        ]);
      });
    });

    describe('WHEN the edit of a role is cancelled', () => {
      beforeEach(() => {
        openMemberRole();
        fireEvent.click(
          screen.getByRole('button', { name: TRANSLATIONS.platform.workspaceSettings.visibility.cancel }),
        );
      });

      test('THEN the list returns to the same place', () => {
        expect(changeMemberButton()).toHaveFocus();
      });
    });

    describe('WHEN a person is opened and the edit is cancelled', () => {
      beforeEach(() => {
        fireEvent.click(membersHeader());
        fireEvent.click(
          screen.getByRole('button', {
            name: `${TRANSLATIONS.platform.workspaceSettings.visibility.change}: User member`,
          }),
        );
        fireEvent.click(
          screen.getByRole('button', { name: TRANSLATIONS.platform.workspaceSettings.visibility.cancel }),
        );
      });

      test('THEN the members are still open', () => {
        expect(membersHeader()).toHaveAttribute('aria-expanded', 'true');
        expect(screen.getByText('User member')).toBeVisible();
      });
    });
  });

  describe('GIVEN a restricted workspace whose restrictions are still loading', () => {
    beforeEach(() => {
      render(section('restricted', null));
    });

    describe('WHEN the section renders', () => {
      test('THEN neither the lists nor a failure show', () => {
        expect(rolesHeader()).not.toBeInTheDocument();
        expect(retryButton()).not.toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a restricted workspace whose restrictions did not load', () => {
    beforeEach(() => {
      render(section('restricted', null, true));
    });

    describe('WHEN the load is tried again', () => {
      beforeEach(() => {
        fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.common.errorPages.retry }));
      });

      test('THEN the failure is named and a new load is asked for', () => {
        expect(screen.getByText(TRANSLATIONS.common.errorTitles.loadFailed)).toBeInTheDocument();
        expect(onRetry).toHaveBeenCalledOnce();
      });

      test('THEN the focus moves to an option that stays', () => {
        expect(option(TRANSLATIONS.platform.workspaceSettings.visibility.restricted)).toHaveFocus();
      });
    });
  });
});
