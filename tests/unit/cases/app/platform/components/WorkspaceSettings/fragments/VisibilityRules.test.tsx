import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { setElementLayout, stubScrollIntoView } from '@mocks/browser';
import { translate, TRANSLATIONS } from '@mocks/i18n';
import { MEMBER_ROLE } from '@mocks/roles';
import { BRANCHING_TREE } from '@mocks/sidebar';
import { SMART_TOOLTIP_DELAY_MS } from '@mocks/tooltip';
import {
  ownVisibility,
  roleVisibility,
  OWNING_PERSON,
  PERSON_FOLLOWING_ROLE,
  PERSON_WITH_OWN_VISIBILITY,
  VISIBILITY_MEMBERS,
  VISIBILITY_ROLES,
  VISIBILITY_RULES,
} from '@mocks/visibility';
import { VisibilityRules } from '@/app/platform/components/WorkspaceSettings/fragments';

vi.mock('@/i18n', () => import('@mocks/i18n'));

const onEdit = vi.fn();
const onFollowRole = vi.fn();

const renderRules = (props: Partial<ComponentProps<typeof VisibilityRules>> = {}) =>
  render(
    <VisibilityRules
      roles={VISIBILITY_ROLES}
      members={VISIBILITY_MEMBERS}
      items={BRANCHING_TREE}
      rules={VISIBILITY_RULES}
      onEdit={onEdit}
      onFollowRole={onFollowRole}
      {...props}
    />,
  );

const rolesBlock = () => screen.getByRole('region', { name: TRANSLATIONS.platform.workspaceSettings.sections.roles });

const membersBlock = () =>
  screen.getByRole('region', { name: TRANSLATIONS.platform.workspaceSettings.sections.members });

const audienceBlock = () =>
  screen.getByRole('region', { name: TRANSLATIONS.platform.workspaceSettings.visibility.audienceTitle });

const header = (block: HTMLElement) => within(within(block).getByRole('heading')).getByRole('button');

const changeButton = (name: string) =>
  screen.queryByRole('button', { name: `${TRANSLATIONS.platform.workspaceSettings.visibility.change}: ${name}` });

const followRoleButton = (name: string) =>
  screen.getByRole('button', { name: `${TRANSLATIONS.platform.workspaceSettings.visibility.followRole}: ${name}` });

const confirmButton = () =>
  screen.getByRole('button', { name: TRANSLATIONS.platform.workspaceSettings.visibility.followRole });

const cancelButton = () =>
  screen.getByRole('button', { name: TRANSLATIONS.platform.workspaceSettings.visibility.cancel });

const question = () => screen.queryByRole('alert');

const row = (name: string) => screen.getByText(name).closest('[tabindex]');

afterEach(() => {
  vi.useRealTimers();
});

describe('VisibilityRules', () => {
  describe('GIVEN a limited role and a person with their own visibility', () => {
    beforeEach(() => {
      renderRules();
    });

    describe('WHEN the blocks render', () => {
      test('THEN only the roles are open', () => {
        expect(header(rolesBlock())).toHaveAttribute('aria-expanded', 'true');
        expect(header(membersBlock())).toHaveAttribute('aria-expanded', 'false');
        expect(header(audienceBlock())).toHaveAttribute('aria-expanded', 'false');
      });

      test('THEN each header sums up its block', () => {
        expect(header(rolesBlock())).toHaveTextContent(
          translate('platform.workspaceSettings.visibility.rolesSummary', { count: 1 }),
        );
        expect(header(membersBlock())).toHaveTextContent(
          translate('platform.workspaceSettings.visibility.membersSummary', { count: 1 }),
        );
        expect(header(audienceBlock())).toHaveTextContent(
          translate('platform.workspaceSettings.visibility.audienceSummary', { count: 4 }),
        );
      });

      test('THEN each role sums up what is visible', () => {
        expect(rolesBlock()).toHaveTextContent(
          translate('platform.workspaceSettings.visibility.seesExcept', { count: 1 }),
        );
        expect(rolesBlock()).toHaveTextContent(TRANSLATIONS.platform.workspaceSettings.visibility.seesAll);
      });

      test('THEN each person sums up what is visible', () => {
        expect(membersBlock()).toHaveTextContent(
          translate('platform.workspaceSettings.visibility.seesOnly', { count: 1 }),
        );
        expect(membersBlock()).toHaveTextContent(
          translate('platform.workspaceSettings.visibility.followsRole', {
            role: TRANSLATIONS.platform.workspaceSettings.roleNames.viewer,
          }),
        );
      });

      test('THEN the person with their own visibility comes first and is marked', () => {
        expect(
          within(membersBlock())
            .getAllByText(/^User /)
            .map((name) => name.textContent),
        ).toEqual(['User guest', 'User owner', 'User member', 'User viewer']);
        expect(screen.getAllByText(TRANSLATIONS.platform.workspaceSettings.visibility.ownBadge)).toHaveLength(1);
      });

      test('THEN the owner and their role always see everything and cannot be limited', () => {
        expect(rolesBlock()).toHaveTextContent(TRANSLATIONS.platform.workspaceSettings.visibility.alwaysSeesAll);
        expect(membersBlock()).toHaveTextContent(TRANSLATIONS.platform.workspaceSettings.visibility.alwaysSeesAll);
        expect(changeButton(TRANSLATIONS.platform.workspaceSettings.roleNames.owner)).not.toBeInTheDocument();
        expect(changeButton('User owner')).not.toBeInTheDocument();
      });

      test('THEN the check lists the threads and folders', () => {
        expect(within(audienceBlock()).getByRole('button', { name: /^Folder f1/ })).toBeInTheDocument();
      });
    });

    describe('WHEN another block opens', () => {
      let scrollIntoView: ReturnType<typeof stubScrollIntoView>;

      beforeEach(() => {
        scrollIntoView = stubScrollIntoView();
        fireEvent.click(header(membersBlock()));
      });

      test('THEN it takes the place of the open one', () => {
        expect(header(membersBlock())).toHaveAttribute('aria-expanded', 'true');
        expect(header(rolesBlock())).toHaveAttribute('aria-expanded', 'false');
      });

      test('THEN the blocks return to the top of the view', () => {
        expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: 'start' });
        expect(scrollIntoView.mock.contexts).toEqual([rolesBlock().parentElement]);
      });
    });

    describe('WHEN the header of the open block is clicked', () => {
      beforeEach(() => {
        fireEvent.click(header(rolesBlock()));
      });

      test('THEN all blocks are closed', () => {
        expect(screen.queryByRole('button', { expanded: true })).not.toBeInTheDocument();
      });
    });

    describe('WHEN a role is changed', () => {
      beforeEach(() => {
        fireEvent.click(changeButton(TRANSLATIONS.platform.workspaceSettings.roleNames.member)!);
      });

      test('THEN the role opens for editing', () => {
        expect(onEdit).toHaveBeenCalledExactlyOnceWith({ type: 'role', role: MEMBER_ROLE });
      });
    });

    describe('WHEN a person is changed', () => {
      beforeEach(() => {
        fireEvent.click(changeButton('User member')!);
      });

      test('THEN the person opens for editing', () => {
        expect(onEdit).toHaveBeenCalledExactlyOnceWith({ type: 'member', member: PERSON_FOLLOWING_ROLE });
      });
    });

    describe('WHEN the person with their own visibility is about to return to their role', () => {
      let scrollIntoView: ReturnType<typeof stubScrollIntoView>;

      beforeEach(() => {
        scrollIntoView = stubScrollIntoView();
        scrollIntoView.mockImplementation(() => question()?.textContent);
        fireEvent.click(followRoleButton('User guest'));
      });

      test('THEN it asks first', () => {
        expect(question()).toHaveTextContent(TRANSLATIONS.platform.workspaceSettings.visibility.followRolePrompt);
        expect(onFollowRole).not.toHaveBeenCalled();
      });

      test('THEN their row takes the focus and comes into view together with the question', () => {
        expect(row('User guest')).toHaveFocus();
        expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: 'nearest' });
        expect(scrollIntoView.mock.contexts).toEqual([row('User guest')]);
        expect(scrollIntoView).toHaveReturnedWith(TRANSLATIONS.platform.workspaceSettings.visibility.followRolePrompt);
      });
    });

    describe('WHEN the return to the role is cancelled', () => {
      beforeEach(() => {
        fireEvent.click(followRoleButton('User guest'));
        act(() => cancelButton().focus());
        fireEvent.click(cancelButton());
      });

      test('THEN the person keeps their own visibility and the focus returns to their row', () => {
        expect(question()).not.toBeInTheDocument();
        expect(onFollowRole).not.toHaveBeenCalled();
        expect(row('User guest')).toHaveFocus();
      });
    });

    describe('WHEN the return to the role is confirmed', () => {
      beforeEach(async () => {
        onFollowRole.mockResolvedValue(true);
        fireEvent.click(followRoleButton('User guest'));
        act(() => confirmButton().focus());
        await act(async () => {
          fireEvent.click(confirmButton());
        });
      });

      test('THEN only that person follows the role again and the focus returns to their row', () => {
        expect(onFollowRole).toHaveBeenCalledExactlyOnceWith(PERSON_WITH_OWN_VISIBILITY);
        expect(question()).not.toBeInTheDocument();
        expect(row('User guest')).toHaveFocus();
      });
    });

    describe('WHEN the return to the role fails', () => {
      beforeEach(async () => {
        onFollowRole.mockResolvedValue(false);
        fireEvent.click(followRoleButton('User guest'));
        act(() => confirmButton().focus());
        await act(async () => {
          fireEvent.click(confirmButton());
        });
      });

      test('THEN the question stays and its button keeps the focus for another try', () => {
        expect(question()).toBeInTheDocument();
        expect(confirmButton()).toHaveFocus();
      });
    });

    describe('WHEN the return to the role is confirmed again before it lands', () => {
      beforeEach(() => {
        onFollowRole.mockReturnValue(new Promise(() => {}));
        fireEvent.click(followRoleButton('User guest'));
        fireEvent.click(confirmButton());
        fireEvent.click(confirmButton());
      });

      test('THEN it is sent once', () => {
        expect(onFollowRole).toHaveBeenCalledOnce();
      });
    });

    describe('WHEN the return to the role is cancelled before it lands', () => {
      beforeEach(() => {
        onFollowRole.mockReturnValue(new Promise(() => {}));
        fireEvent.click(followRoleButton('User guest'));
        fireEvent.click(confirmButton());
        fireEvent.click(cancelButton());
      });

      test('THEN the question stays and is busy, because it is too late to cancel', () => {
        expect(question()).toBeInTheDocument();
        expect(question()?.closest('[aria-busy="true"]')).toBeInTheDocument();
      });
    });

    describe('WHEN the pointer rests on a name that does not fit', () => {
      beforeEach(() => {
        vi.useFakeTimers();
        setElementLayout(screen.getByText('User guest'), { scrollWidth: 160, clientWidth: 100 });
        fireEvent.mouseEnter(screen.getByText('User guest'));
        act(() => vi.advanceTimersByTime(SMART_TOOLTIP_DELAY_MS));
      });

      test('THEN the whole name shows', () => {
        expect(screen.getByRole('tooltip')).toHaveTextContent('User guest');
      });
    });
  });

  describe('GIVEN a person who manages the workspace and still has their own visibility from before', () => {
    beforeEach(() => {
      renderRules({ members: [OWNING_PERSON], rules: [ownVisibility('owner')] });
    });

    describe('WHEN the blocks render', () => {
      test('THEN it is marked and can be dropped, although the person sees everything', () => {
        expect(screen.getByText(TRANSLATIONS.platform.workspaceSettings.visibility.ownBadge)).toBeInTheDocument();
        expect(membersBlock()).toHaveTextContent(TRANSLATIONS.platform.workspaceSettings.visibility.alwaysSeesAll);
        expect(followRoleButton('User owner')).toBeInTheDocument();
        expect(changeButton('User owner')).not.toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a restricted workspace where nothing is limited yet', () => {
    beforeEach(() => {
      renderRules({ rules: [] });
    });

    describe('WHEN the blocks render', () => {
      test('THEN the headers say so', () => {
        expect(header(rolesBlock())).toHaveTextContent(
          translate('platform.workspaceSettings.visibility.rolesSummary', { count: 0 }),
        );
        expect(header(membersBlock())).toHaveTextContent(
          translate('platform.workspaceSettings.visibility.membersSummary', { count: 0 }),
        );
        expect(header(audienceBlock())).toHaveTextContent(
          translate('platform.workspaceSettings.visibility.audienceSummary', { count: 0 }),
        );
      });
    });
  });

  describe('GIVEN a workspace without threads and folders where a role shows only chosen items', () => {
    beforeEach(() => {
      renderRules({ roles: [MEMBER_ROLE], members: [], items: [], rules: [roleVisibility('role-member')] });
    });

    describe('WHEN the blocks render', () => {
      test('THEN the role sees nothing yet and there is nothing to check', () => {
        expect(rolesBlock()).toHaveTextContent(TRANSLATIONS.platform.workspaceSettings.visibility.seesNothing);
        expect(audienceBlock()).toHaveTextContent(TRANSLATIONS.platform.workspaceSettings.visibility.noItems);
      });
    });
  });
});
