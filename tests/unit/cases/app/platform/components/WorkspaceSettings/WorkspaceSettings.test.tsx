import { act, fireEvent, render, screen } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import type { IWorkspace, TWorkspaceSettingsSection } from '@interfaces';
import {
  getFolders,
  getThreads,
  getUser,
  getVisibilityRules,
  getWorkspace,
  getWorkspaceInvitations,
  getWorkspaceMembers,
  getWorkspaceRoles,
  setRoleVisibility,
} from '@api/client';
import { translate, TRANSLATIONS } from '@mocks/i18n';
import { MEMBER_ROLE, OWNER_ROLE, workspaceMember } from '@mocks/roles';
import { threadInput } from '@mocks/sidebar';
import { roleVisibility } from '@mocks/visibility';
import { RESTRICTED_WORKSPACE, WORKSPACE } from '@mocks/workspace';
import { WorkspaceSettings } from '@/app/platform/components/WorkspaceSettings';

vi.mock('@api/client', async () => ({
  ...(await import('@mocks/userApi')),
  ...(await import('@mocks/workspaceApi')),
}));
vi.mock('@/i18n', () => import('@mocks/i18n'));
vi.mock('@/lib/events', () => import('@mocks/events'));

const onRename = vi.fn();
const onLeave = vi.fn();
const onClose = vi.fn();

const primeSettings = (userId: string, workspace: IWorkspace = WORKSPACE) => {
  vi.mocked(getUser).mockResolvedValue({ data: { user: { id: userId } }, error: null } as never);
  vi.mocked(getWorkspace).mockResolvedValue(workspace);
  vi.mocked(getWorkspaceRoles).mockResolvedValue([OWNER_ROLE, MEMBER_ROLE]);
  vi.mocked(getWorkspaceMembers).mockResolvedValue([
    workspaceMember('user-1', 'role-owner', { roleKey: 'owner', isOwner: true }),
    workspaceMember('user-2', 'role-member', { roleKey: 'member' }),
  ]);
  vi.mocked(getWorkspaceInvitations).mockResolvedValue([]);
};

const renderSettings = () =>
  act(async () => {
    render(
      <NextIntlClientProvider locale="en" timeZone="UTC">
        <WorkspaceSettings
          workspaceId="ws-1"
          workspaceName="Product Lab"
          onRename={onRename}
          onLeave={onLeave}
          onClose={onClose}
        />
      </NextIntlClientProvider>,
    );
  });

const openSection = (section: TWorkspaceSettingsSection) =>
  act(async () => {
    fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.workspaceSettings.sections[section] }));
  });

const openMemberVisibility = () =>
  fireEvent.click(
    screen.getByRole('button', {
      name: `${TRANSLATIONS.platform.workspaceSettings.visibility.change}: ${TRANSLATIONS.platform.workspaceSettings.roleNames.member}`,
    }),
  );

const closeButton = () => screen.getByRole('button', { name: TRANSLATIONS.platform.workspaceSettings.close });

const leaveButton = () => screen.getByRole('button', { name: TRANSLATIONS.platform.workspaceSettings.general.leave });

describe('WorkspaceSettings', () => {
  describe('GIVEN workspace settings that are still loading', () => {
    beforeEach(() => {
      vi.mocked(getWorkspace).mockReturnValue(Promise.withResolvers<IWorkspace>().promise);
      render(
        <WorkspaceSettings
          workspaceId="ws-1"
          workspaceName="Product Lab"
          onRename={onRename}
          onLeave={onLeave}
          onClose={onClose}
        />,
      );
    });

    describe('WHEN the modal opens', () => {
      test('THEN the dialog is named by the heading of the active section', () => {
        expect(
          screen.getByRole('dialog', { name: TRANSLATIONS.platform.workspaceSettings.sections.general }),
        ).toBeInTheDocument();
      });
    });

    describe('WHEN another section is picked', () => {
      beforeEach(() => {
        fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.workspaceSettings.sections.members }));
      });

      test('THEN the dialog name follows the heading', () => {
        expect(
          screen.getByRole('dialog', { name: TRANSLATIONS.platform.workspaceSettings.sections.members }),
        ).toBeInTheDocument();
      });
    });
  });

  describe('GIVEN loaded settings of a workspace the owner opened', () => {
    beforeEach(async () => {
      primeSettings('user-1');
      await renderSettings();
    });

    describe('WHEN the modal opens', () => {
      test('THEN the general section offers the rename with the workspace details', () => {
        expect(
          screen.getByRole('textbox', { name: TRANSLATIONS.platform.workspaceSettings.general.nameLabel }),
        ).toHaveValue('Product Lab');
        expect(screen.getByText(TRANSLATIONS.platform.workspaceSettings.roleNames.owner)).toBeInTheDocument();
        expect(screen.getByText('Mar 15, 2026')).toBeInTheDocument();
      });

      test('THEN leaving waits for the ownership transfer', () => {
        expect(leaveButton()).toHaveAttribute('aria-disabled', 'true');
      });
    });

    describe('WHEN the members section is picked', () => {
      beforeEach(() => {
        fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.workspaceSettings.sections.members }));
      });

      test('THEN the roster and the invite form show', () => {
        expect(screen.getByText('user-2@uniscept.dev')).toBeInTheDocument();
        expect(
          screen.getByPlaceholderText(TRANSLATIONS.platform.workspaceSettings.members.emailPlaceholder),
        ).toBeInTheDocument();
      });
    });

    describe('WHEN the roles section is picked', () => {
      beforeEach(() => {
        fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.workspaceSettings.sections.roles }));
      });

      test('THEN the role list offers a new role', () => {
        expect(
          screen.getByRole('button', { name: TRANSLATIONS.platform.workspaceSettings.roles.newRole }),
        ).toBeInTheDocument();
      });
    });

    describe('WHEN the visibility section is picked', () => {
      beforeEach(() => {
        fireEvent.click(
          screen.getByRole('button', { name: TRANSLATIONS.platform.workspaceSettings.sections.visibility }),
        );
      });

      test('THEN the workspace shows as open', () => {
        expect(
          screen.getByRole('radio', {
            name: new RegExp(TRANSLATIONS.platform.workspaceSettings.visibility.openDescription),
          }),
        ).toHaveAttribute('aria-checked', 'true');
      });
    });

    describe('WHEN the close button is clicked', () => {
      beforeEach(() => {
        fireEvent.click(closeButton());
      });

      test('THEN the modal asks to close', () => {
        expect(onClose).toHaveBeenCalledOnce();
      });
    });
  });

  describe('GIVEN loaded settings of a restricted workspace the owner opened', () => {
    beforeEach(async () => {
      primeSettings('user-1', RESTRICTED_WORKSPACE);
      vi.mocked(getVisibilityRules).mockResolvedValue([]);
      vi.mocked(getFolders).mockResolvedValue([]);
      vi.mocked(getThreads).mockResolvedValue([threadInput('t1', 0)]);
      await renderSettings();
    });

    describe('WHEN the modal opens', () => {
      test('THEN the restrictions are not loaded yet', () => {
        expect(getVisibilityRules).not.toHaveBeenCalled();
      });
    });

    describe('WHEN the visibility section is picked', () => {
      beforeEach(async () => {
        await openSection('visibility');
      });

      test('THEN the restrictions load and show', () => {
        expect(getVisibilityRules).toHaveBeenCalledExactlyOnceWith('ws-1');
        expect(screen.getByText(TRANSLATIONS.platform.workspaceSettings.visibility.seesAll)).toBeInTheDocument();
      });
    });

    describe('WHEN Tab is pressed on the close button while a new choice is still being saved', () => {
      beforeEach(async () => {
        vi.mocked(setRoleVisibility).mockReturnValue(Promise.withResolvers<string[]>().promise);
        await openSection('visibility');
        openMemberVisibility();
        fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.workspaceSettings.visibility.save }));
        closeButton().focus();
        fireEvent.keyDown(closeButton(), { key: 'Tab' });
      });

      test('THEN the focus goes back to the start of the window instead of leaving it', () => {
        expect(
          screen.getByRole('button', { name: TRANSLATIONS.platform.workspaceSettings.sections.general }),
        ).toHaveFocus();
      });
    });

    describe('WHEN another section is visited while a new choice is still being saved', () => {
      beforeEach(async () => {
        const saving = Promise.withResolvers<string[]>();
        vi.mocked(setRoleVisibility).mockReturnValue(saving.promise);
        await openSection('visibility');
        openMemberVisibility();
        fireEvent.click(screen.getByRole('button', { name: /^Thread t1/ }));
        fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.workspaceSettings.visibility.save }));
        await openSection('members');
        await openSection('visibility');
        vi.mocked(getVisibilityRules).mockResolvedValue([
          roleVisibility('role-member', { mode: 'except', itemIds: ['t1'] }),
        ]);
        await act(async () => {
          saving.resolve(['t1']);
        });
      });

      test('THEN the list shows the new choice as soon as it lands', () => {
        expect(
          screen.getByText(translate('platform.workspaceSettings.visibility.seesExcept', { count: 1 })),
        ).toBeInTheDocument();
      });
    });
  });

  describe('GIVEN loaded settings of a workspace a member opened', () => {
    beforeEach(async () => {
      primeSettings('user-2');
      await renderSettings();
    });

    describe('WHEN the modal opens', () => {
      test('THEN the visibility section is not offered to them', () => {
        expect(
          screen.queryByRole('button', { name: TRANSLATIONS.platform.workspaceSettings.sections.visibility }),
        ).not.toBeInTheDocument();
      });
    });

    describe('WHEN they leave and the leave goes through', () => {
      beforeEach(async () => {
        onLeave.mockResolvedValue(true);
        await act(async () => {
          fireEvent.click(leaveButton());
        });
      });

      test('THEN that workspace is left and the settings close', () => {
        expect(onLeave).toHaveBeenCalledExactlyOnceWith('ws-1');
        expect(onClose).toHaveBeenCalledOnce();
      });
    });

    describe('WHEN they leave and the leave fails', () => {
      beforeEach(async () => {
        onLeave.mockResolvedValue(false);
        await act(async () => {
          fireEvent.click(leaveButton());
        });
      });

      test('THEN the settings stay open with leaving ready again', () => {
        expect(onClose).not.toHaveBeenCalled();
        expect(leaveButton()).toHaveAttribute('aria-disabled', 'false');
      });
    });
  });
});
