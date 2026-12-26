import { act, fireEvent, render, screen, within, type RenderResult } from '@testing-library/react';
import { NextIntlClientProvider } from 'next-intl';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { IWorkspaceItem } from '@interfaces';
import { COMPACT_SCREEN_QUERY, TOUCH_LAYOUT_QUERY } from '@constants';
import {
  createThread,
  getCurrentUserId,
  getFolders,
  getMyInvitations,
  getMyWorkspacePermissions,
  getMyWorkspaces,
  getOnboarding,
  getPreferences,
  getThreads,
  getUser,
  getWorkspace,
  getWorkspaceMembers,
  getWorkspaceRoles,
  leaveWorkspace,
} from '@api/client';
import { stubAnimationFrame, stubMediaQueries, stubResizeObserver } from '@mocks/browser';
import { canvasNode } from '@mocks/canvas';
import { TRANSLATIONS } from '@mocks/i18n';
import { routeParams, router } from '@mocks/navigation';
import { EDIT_ACCESS, FULL_ACCESS, MEMBER_ROLE, OWNER_ROLE, workspaceMember } from '@mocks/roles';
import { threadInput, workspaceItem } from '@mocks/sidebar';
import { primeSupabase } from '@mocks/supabase';
import { USER_WITH_METADATA_RESPONSE } from '@mocks/userApi';
import WorkspaceLayout from '@/app/platform/layout';
import { useOnboardingStore } from '@/lib/onboarding';
import { useCanvasStore, usePermissionsStore } from '@/lib/stores';

vi.mock('next/navigation', () => import('@mocks/navigation'));
vi.mock('@api/client', async () => ({
  ...(await import('@mocks/authApi')),
  ...(await import('@mocks/canvasApi')),
  ...(await import('@mocks/onboardingApi')),
  ...(await import('@mocks/userApi')),
  ...(await import('@mocks/workspaceApi')),
}));
vi.mock('@/i18n', () => import('@mocks/i18n'));
vi.mock('@/lib/events', () => import('@mocks/events'));
vi.mock('@/lib/supabase', () => import('@mocks/supabase'));

const layoutElement = (
  <NextIntlClientProvider locale="en" timeZone="UTC">
    <WorkspaceLayout>
      <p>Thread canvas</p>
    </WorkspaceLayout>
  </NextIntlClientProvider>
);

const menuButton = () => screen.getByRole('button', { name: TRANSLATIONS.platform.sidebar.openMenu });

const sidebar = () => screen.getByRole('complementary', { name: TRANSLATIONS.platform.sidebar.treeAriaLabel });

const toolbar = () => screen.getByRole('complementary', { name: TRANSLATIONS.platform.canvas.tools.ariaLabel });

const renameField = () => screen.queryByRole('textbox', { name: TRANSLATIONS.platform.sidebar.rename });

let view: RenderResult;

beforeEach(() => {
  stubAnimationFrame();
  stubResizeObserver();
  primeSupabase([]);
  vi.mocked(getUser).mockResolvedValue(USER_WITH_METADATA_RESPONSE);
  vi.mocked(getPreferences).mockResolvedValue(null);
  vi.mocked(getCurrentUserId).mockReturnValue(Promise.withResolvers<string>().promise);
  vi.mocked(getOnboarding).mockReturnValue(Promise.withResolvers<never>().promise);
  vi.mocked(getMyWorkspacePermissions).mockResolvedValue(FULL_ACCESS);
  vi.mocked(getMyInvitations).mockResolvedValue([]);
  vi.mocked(getMyWorkspaces).mockResolvedValue([workspaceItem('ws-1')]);
  vi.mocked(getFolders).mockResolvedValue([]);
  vi.mocked(getThreads).mockResolvedValue([]);
  vi.mocked(getWorkspace).mockResolvedValue({
    id: 'ws-1',
    name: 'Workspace ws-1',
    ownerId: 'user-1',
    createdAt: '2026-03-15T12:00:00Z',
  });
  vi.mocked(getWorkspaceRoles).mockResolvedValue([OWNER_ROLE]);
  vi.mocked(getWorkspaceMembers).mockResolvedValue([
    workspaceMember('user-1', 'role-owner', { roleKey: 'owner', isOwner: true }),
  ]);
});

afterEach(() => {
  delete routeParams.workspaceId;
  delete routeParams.threadId;
  usePermissionsStore.getState().clearAccess();
  useCanvasStore.getState().clearCanvas();
  useOnboardingStore.getState().forget();
  vi.unstubAllGlobals();
});

describe('WorkspaceLayout', () => {
  describe('GIVEN a member whose only workspace holds no thread yet', () => {
    beforeEach(async () => {
      await act(async () => {
        view = render(layoutElement);
      });
    });

    describe('WHEN it renders', () => {
      test('THEN the page and the empty canvas show under the workspace name', () => {
        expect(screen.getByText('Thread canvas')).toBeInTheDocument();
        expect(screen.getByText(TRANSLATIONS.platform.onboarding.emptyPlatformTitle)).toBeInTheDocument();
        expect(screen.getByRole('main')).toHaveTextContent('Workspace ws-1');
      });

      test('THEN the document is marked as having the toolbar', () => {
        expect(document.documentElement).toHaveAttribute('data-has-toolbar');
      });
    });

    describe('WHEN the layout unmounts', () => {
      beforeEach(() => {
        view.unmount();
      });

      test('THEN the toolbar mark is removed again', () => {
        expect(document.documentElement).not.toHaveAttribute('data-has-toolbar');
      });
    });

    describe('WHEN the settings are opened from the user menu', () => {
      beforeEach(async () => {
        fireEvent.click(screen.getByText(TRANSLATIONS.common.userAvatar));
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.settings.title }));
        });
      });

      test('THEN the settings dialog opens on the profile', () => {
        expect(
          screen.getByRole('dialog', { name: TRANSLATIONS.platform.settings.sections.profile }),
        ).toBeInTheDocument();
      });
    });

    describe('WHEN the opened settings are closed', () => {
      beforeEach(async () => {
        fireEvent.click(screen.getByText(TRANSLATIONS.common.userAvatar));
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.settings.title }));
        });
        fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.settings.close }));
      });

      test('THEN the settings dialog goes away', () => {
        expect(
          screen.queryByRole('dialog', { name: TRANSLATIONS.platform.settings.sections.profile }),
        ).not.toBeInTheDocument();
      });
    });

    describe('WHEN the settings of the workspace are opened from the switcher', () => {
      beforeEach(async () => {
        fireEvent.click(screen.getByRole('button', { expanded: false, name: /Workspace ws-1/ }));
        await act(async () => {
          fireEvent.click(screen.getByTitle(TRANSLATIONS.platform.sidebar.workspaceSettings));
        });
      });

      test('THEN the workspace settings open for that workspace', () => {
        expect(
          within(
            screen.getByRole('dialog', { name: TRANSLATIONS.platform.workspaceSettings.sections.general }),
          ).getByRole('textbox', { name: TRANSLATIONS.platform.workspaceSettings.general.nameLabel }),
        ).toHaveValue('Workspace ws-1');
      });
    });

    describe('WHEN the opened workspace settings are closed', () => {
      beforeEach(async () => {
        fireEvent.click(screen.getByRole('button', { expanded: false, name: /Workspace ws-1/ }));
        await act(async () => {
          fireEvent.click(screen.getByTitle(TRANSLATIONS.platform.sidebar.workspaceSettings));
        });
        fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.workspaceSettings.close }));
      });

      test('THEN the workspace settings go away', () => {
        expect(
          screen.queryByRole('dialog', { name: TRANSLATIONS.platform.workspaceSettings.sections.general }),
        ).not.toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a member whose only workspace is shared with them and whose settings are open', () => {
    beforeEach(async () => {
      vi.mocked(getMyWorkspaces).mockResolvedValue([workspaceItem('ws-1', false)]);
      vi.mocked(getMyWorkspacePermissions).mockResolvedValue(EDIT_ACCESS);
      vi.mocked(getWorkspaceRoles).mockResolvedValue([OWNER_ROLE, MEMBER_ROLE]);
      vi.mocked(getWorkspaceMembers).mockResolvedValue([
        workspaceMember('user-2', 'role-owner', { roleKey: 'owner', isOwner: true }),
        workspaceMember('user-1', 'role-member', { roleKey: 'member' }),
      ]);
      await act(async () => {
        render(layoutElement);
      });
      fireEvent.click(screen.getByRole('button', { expanded: false, name: /Workspace ws-1/ }));
      await act(async () => {
        fireEvent.click(screen.getByTitle(TRANSLATIONS.platform.sidebar.workspaceSettings));
      });
    });

    describe('WHEN they leave the workspace', () => {
      beforeEach(async () => {
        await act(async () => {
          fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.workspaceSettings.general.leave }));
        });
      });

      test('THEN the settings close and the platform offers to create a workspace', () => {
        expect(leaveWorkspace).toHaveBeenCalledExactlyOnceWith('ws-1');
        expect(
          screen.queryByRole('dialog', { name: TRANSLATIONS.platform.workspaceSettings.sections.general }),
        ).not.toBeInTheDocument();
        expect(
          within(screen.getByRole('main')).getByText(TRANSLATIONS.platform.onboarding.emptyWorkspaceTitle),
        ).toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a workspace list that is still loading', () => {
    beforeEach(async () => {
      vi.mocked(getMyWorkspaces).mockReturnValue(Promise.withResolvers<IWorkspaceItem[]>().promise);
      await act(async () => {
        render(layoutElement);
      });
    });

    describe('WHEN it renders', () => {
      test('THEN the page waits under the canvas skeleton instead of the empty canvas', () => {
        expect(screen.getByText('Thread canvas').parentElement!.querySelector('.skeleton')).toBeInTheDocument();
        expect(screen.queryByText(TRANSLATIONS.platform.onboarding.emptyPlatformTitle)).not.toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a route on an open thread', () => {
    beforeEach(async () => {
      Object.assign(routeParams, { workspaceId: 'ws-1', threadId: 't1' });
      vi.mocked(getThreads).mockResolvedValue([threadInput('t1', 0)]);
      await act(async () => {
        render(layoutElement);
      });
    });

    describe('WHEN it renders', () => {
      test('THEN the sheet names the thread and neither the empty canvas nor the skeleton covers the page', () => {
        expect(within(screen.getByRole('main')).getByText('Thread t1')).toBeInTheDocument();
        expect(screen.queryByText(TRANSLATIONS.platform.onboarding.emptyPlatformTitle)).not.toBeInTheDocument();
        expect(screen.getByText('Thread canvas').parentElement!.querySelector('.skeleton')).not.toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a resolved thread on a touch screen', () => {
    const resolvedMark = () =>
      within(screen.getByRole('main')).queryByText(TRANSLATIONS.platform.canvas.resolution.resolved);

    const loadResolvedCanvas = (threadId: string) =>
      act(() =>
        useCanvasStore
          .getState()
          .loadCanvas(threadId, { nodes: [canvasNode('n1', { isAnswer: true })], edges: [], authors: {} }),
      );

    beforeEach(async () => {
      stubMediaQueries().change(TOUCH_LAYOUT_QUERY, true);
      Object.assign(routeParams, { workspaceId: 'ws-1', threadId: 't1' });
      vi.mocked(getThreads).mockResolvedValue([threadInput('t1', 0)]);
      await act(async () => {
        render(layoutElement);
      });
    });

    describe('WHEN its canvas is loaded', () => {
      beforeEach(() => {
        loadResolvedCanvas('t1');
      });

      test('THEN the header says that it is resolved', () => {
        expect(resolvedMark()).toBeInTheDocument();
      });
    });

    describe('WHEN the store still holds the canvas of another thread', () => {
      beforeEach(() => {
        loadResolvedCanvas('t2');
      });

      test('THEN the header says nothing yet', () => {
        expect(resolvedMark()).not.toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a compact screen with an open thread and another one beside it', () => {
    beforeEach(async () => {
      stubMediaQueries().change(COMPACT_SCREEN_QUERY, true);
      Object.assign(routeParams, { workspaceId: 'ws-1', threadId: 't1' });
      vi.mocked(getThreads).mockResolvedValue([threadInput('t1', 0), threadInput('t2', 1)]);
      await act(async () => {
        render(layoutElement);
      });
    });

    describe('WHEN it renders', () => {
      test('THEN the sidebar waits behind the menu button', () => {
        expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
        expect(menuButton()).toHaveAttribute('aria-controls', sidebar().id);
      });

      test('THEN the sheet and the toolbar can be used', () => {
        expect(screen.getByRole('main')).not.toHaveAttribute('inert');
        expect(toolbar().closest('[inert]')).not.toBeInTheDocument();
      });
    });

    describe('WHEN the menu button is pressed', () => {
      beforeEach(() => {
        fireEvent.click(menuButton());
      });

      test('THEN the sidebar opens with the focus in it', () => {
        expect(menuButton()).toHaveAttribute('aria-expanded', 'true');
        expect(sidebar()).toHaveFocus();
      });

      test('THEN the sheet and the toolbar behind it are out of reach', () => {
        expect(screen.getByRole('main')).toHaveAttribute('inert');
        expect(toolbar().closest('[inert]')).toBeInTheDocument();
        expect(sidebar().closest('[inert]')).not.toBeInTheDocument();
      });
    });

    describe('WHEN Escape is pressed in the open sidebar', () => {
      beforeEach(() => {
        fireEvent.click(menuButton());
        fireEvent.keyDown(sidebar(), { key: 'Escape' });
      });

      test('THEN it closes and the focus returns to the menu button', () => {
        expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
        expect(menuButton()).toHaveFocus();
      });
    });

    describe('WHEN another thread is chosen in the open sidebar', () => {
      beforeEach(() => {
        fireEvent.click(menuButton());
        fireEvent.click(within(sidebar()).getByText('Thread t2'));
      });

      test('THEN that thread opens and the sidebar closes', () => {
        expect(router.push).toHaveBeenCalledExactlyOnceWith('/platform/ws-1/t2');
        expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
      });
    });
  });

  describe('GIVEN a compact screen where a thread was created from the empty canvas', () => {
    let media: ReturnType<typeof stubMediaQueries>;

    beforeEach(async () => {
      media = stubMediaQueries();
      media.change(COMPACT_SCREEN_QUERY, true);
      vi.mocked(createThread).mockResolvedValue(threadInput('t9', 0));
      await act(async () => {
        render(layoutElement);
      });
      await act(async () => {
        fireEvent.click(
          within(screen.getByRole('main')).getByRole('button', { name: TRANSLATIONS.platform.sidebar.newThread }),
        );
      });
    });

    describe('WHEN the sidebar is still hidden', () => {
      test('THEN no rename field opens out of sight', () => {
        expect(renameField()).not.toBeInTheDocument();
      });
    });

    describe('WHEN the screen grows', () => {
      beforeEach(() => {
        act(() => media.change(COMPACT_SCREEN_QUERY, false));
      });

      test('THEN no stale rename field opens in the sidebar', () => {
        expect(screen.queryByRole('button', { name: TRANSLATIONS.platform.sidebar.openMenu })).not.toBeInTheDocument();
        expect(renameField()).not.toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a compact screen where a thread created in the open sidebar waits for its name', () => {
    beforeEach(async () => {
      stubMediaQueries().change(COMPACT_SCREEN_QUERY, true);
      vi.mocked(createThread).mockResolvedValue(threadInput('t9', 0));
      router.push.mockImplementationOnce(() => Object.assign(routeParams, { workspaceId: 'ws-1', threadId: 't9' }));
      await act(async () => {
        render(layoutElement);
      });
      fireEvent.click(menuButton());
      await act(async () => {
        fireEvent.click(within(sidebar()).getAllByTitle(TRANSLATIONS.platform.sidebar.newThread)[0]!);
      });
    });

    describe('WHEN the name is confirmed with Enter', () => {
      beforeEach(async () => {
        await act(async () => {
          fireEvent.keyDown(renameField()!, { key: 'Enter' });
        });
      });

      test('THEN the sidebar closes on the new thread', () => {
        expect(renameField()).not.toBeInTheDocument();
        expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
      });
    });

    describe('WHEN the naming is cancelled with Escape', () => {
      beforeEach(async () => {
        await act(async () => {
          fireEvent.keyDown(renameField()!, { key: 'Escape' });
        });
      });

      test('THEN the sidebar stays open', () => {
        expect(renameField()).not.toBeInTheDocument();
        expect(menuButton()).toHaveAttribute('aria-expanded', 'true');
      });
    });

    describe('WHEN the name field merely loses the focus', () => {
      beforeEach(async () => {
        await act(async () => {
          fireEvent.blur(renameField()!);
        });
      });

      test('THEN the sidebar stays open', () => {
        expect(renameField()).not.toBeInTheDocument();
        expect(menuButton()).toHaveAttribute('aria-expanded', 'true');
      });
    });
  });
});
