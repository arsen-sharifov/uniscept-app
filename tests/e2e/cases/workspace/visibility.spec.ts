import { readFile } from 'node:fs/promises';

import type { Locator, Page } from '@playwright/test';

import {
  COPY,
  LAPTOP_WINDOW,
  LONG_THREAD_LIST,
  MIN_LIST_SHARE,
  SALARY_REVIEW,
  SCROLL_TO_END_PX,
  SHORT_LAPTOP_WINDOW,
  SHORT_WINDOW,
} from '../../consts';
import { expect, test } from '../../fixtures';
import type { IE2ESeededAccount, IE2EThread, IE2EWorkspace } from '../../interfaces';
import {
  commitRename,
  confirmDelete,
  createFolder,
  createThread,
  deleteAccount,
  downloadExport,
  dragRowBefore,
  getChangeVisibilityButton,
  getEditingRow,
  getErrorToast,
  getFollowRoleButton,
  getFollowRoleConfirmation,
  getNavItem,
  getNavRow,
  getNavRows,
  getNode,
  getQuestionNode,
  getReferenceNode,
  getSaveVisibilityButton,
  getSidebar,
  getStatusToast,
  getVisibilityHeader,
  getVisibilityItem,
  getWorkspaceSettingsModal,
  liftRestriction,
  openNodeMenu,
  openReferenceSearch,
  openSection,
  openThread,
  openVisibilityBlock,
  openWorkspaceSettings,
  readScrollingShares,
  restrictRole,
  runRowAction,
  seedAccount,
  seedFolder,
  seedMember,
  seedNodes,
  seedReferenceNode,
  seedThread,
  seedWorkspace,
  uniqueLabel,
} from '../../utils';

const getOption = (container: Locator, label: string): Locator => container.getByRole('radio', { name: label });

const getBlockedArrow = (page: Page): Locator =>
  getReferenceNode(page).getByRole('button', { name: COPY.platform.canvas.reference.noAccess, exact: true });

const openRoleVisibility = async (modal: Locator): Promise<void> => {
  await getChangeVisibilityButton(modal, COPY.platform.workspaceSettings.roleNames.member).click();
};

const scrollOver = async (page: Page, target: Locator, distance: number): Promise<void> => {
  await target.hover();
  await page.mouse.wheel(0, distance);
};

const hideFolderFromMembers = async (modal: Locator, folderName: string): Promise<void> => {
  await getOption(modal, COPY.platform.workspaceSettings.visibility.restricted).click();
  await openRoleVisibility(modal);
  await getVisibilityItem(modal, folderName).click();
  await getSaveVisibilityButton(modal).click();
  await expect(getChangeVisibilityButton(modal, COPY.platform.workspaceSettings.roleNames.member)).toBeVisible();
};

const showOnly = async (modal: Locator, personName: string, itemName: string): Promise<void> => {
  await getOption(modal, COPY.platform.workspaceSettings.visibility.restricted).click();
  await openVisibilityBlock(modal, COPY.platform.workspaceSettings.sections.members);
  await getChangeVisibilityButton(modal, personName).click();
  await getOption(modal, COPY.platform.workspaceSettings.visibility.only).click();
  await getVisibilityItem(modal, itemName).click();
  await getSaveVisibilityButton(modal).click();
};

const openToEveryone = async (modal: Locator): Promise<void> => {
  await getOption(modal, COPY.platform.workspaceSettings.visibility.open).click();
  await modal
    .getByRole('button', { name: COPY.platform.workspaceSettings.visibility.reopenConfirm, exact: true })
    .click();
  await expect(getChangeVisibilityButton(modal, COPY.platform.workspaceSettings.roleNames.member)).toHaveCount(0);
};

const reopenVisibilitySettings = async (page: Page, workspaceName: string): Promise<void> => {
  const modal = getWorkspaceSettingsModal(page);
  await modal.getByRole('button', { name: COPY.platform.workspaceSettings.close }).click();
  await openWorkspaceSettings(page, workspaceName);
  await openSection(modal, COPY.platform.workspaceSettings.sections.visibility);
};

test.describe('limiting what people see', () => {
  test.describe('GIVEN the owner of a workspace with a teammate, a folder and a thread outside it', () => {
    let teammate: IE2ESeededAccount;
    let modal: Locator;

    test.beforeEach(async ({ page, account, workspace }) => {
      teammate = await seedAccount(uniqueLabel('teammate'));
      await seedMember(workspace.id, teammate.id, 'member');
      const folder = await seedFolder(workspace.id, 'Finance');
      await seedThread(workspace.id, 'Salaries', account.id, { folderId: folder.id });
      await seedThread(workspace.id, 'Roadmap', account.id, { position: 1 });
      await page.goto('/platform');
      modal = await openWorkspaceSettings(page, workspace.name);
      await openSection(modal, COPY.platform.workspaceSettings.sections.visibility);
    });

    test.afterEach(async () => {
      await deleteAccount(teammate.id);
    });

    test.describe('WHEN they restrict the workspace and hide the folder from the Member role', () => {
      test.beforeEach(async () => {
        await hideFolderFromMembers(modal, 'Finance');
        await openVisibilityBlock(modal, COPY.platform.workspaceSettings.visibility.audienceTitle);
      });

      test('THEN the thread inside the folder is left to the owner alone', async ({ page }) => {
        await expect(getStatusToast(page, COPY.platform.workspaceSettings.visibility.changed).first()).toBeVisible();
        await expect(modal.getByRole('button', { name: 'Salaries' })).toContainText(
          COPY.platform.workspaceSettings.visibility.audienceCount
            .replace('{count, number}', '1')
            .replace('{total, number}', '2'),
        );
        await expect(modal.getByRole('button', { name: 'Roadmap' })).toContainText(
          COPY.platform.workspaceSettings.visibility.audienceEveryone,
        );
      });
    });

    test.describe('WHEN they restrict the workspace and show the teammate only one thread', () => {
      test.beforeEach(async () => {
        await showOnly(modal, teammate.name, 'Roadmap');
      });

      test('THEN the teammate is marked and can be sent back to the role', async () => {
        await expect(
          modal.getByText(COPY.platform.workspaceSettings.visibility.ownBadge, { exact: true }),
        ).toBeVisible();
        await expect(getFollowRoleButton(modal, teammate.name)).toBeVisible();
      });
    });

    test.describe('WHEN they show the teammate only one thread and send them back to the role', () => {
      test.beforeEach(async () => {
        await showOnly(modal, teammate.name, 'Roadmap');
        await getFollowRoleButton(modal, teammate.name).click();
        await getFollowRoleConfirmation(modal).click();
      });

      test('THEN the teammate is not marked any more', async () => {
        await expect(getFollowRoleConfirmation(modal)).toHaveCount(0);
        await expect(modal.getByText(COPY.platform.workspaceSettings.visibility.ownBadge, { exact: true })).toHaveCount(
          0,
        );
        await expect(getChangeVisibilityButton(modal, teammate.name)).toBeVisible();
      });
    });

    test.describe('WHEN they restrict the workspace and go past a closed block with Tab', () => {
      test.beforeEach(async ({ page }) => {
        await getOption(modal, COPY.platform.workspaceSettings.visibility.restricted).click();
        await getVisibilityHeader(modal, COPY.platform.workspaceSettings.sections.members).focus();
        await page.keyboard.press('Tab');
      });

      test('THEN the focus skips the people inside it', async () => {
        await expect(getChangeVisibilityButton(modal, teammate.name)).toHaveCount(1);
        await expect(
          getVisibilityHeader(modal, COPY.platform.workspaceSettings.visibility.audienceTitle),
        ).toBeFocused();
      });
    });

    test.describe('WHEN they restrict the workspace and press Tab on the last block', () => {
      test.beforeEach(async ({ page }) => {
        await getOption(modal, COPY.platform.workspaceSettings.visibility.restricted).click();
        await getVisibilityHeader(modal, COPY.platform.workspaceSettings.visibility.audienceTitle).focus();
        await page.keyboard.press('Tab');
      });

      test('THEN the focus returns to the start of the window', async () => {
        await expect(
          modal.getByRole('button', { name: COPY.platform.workspaceSettings.sections.general, exact: true }),
        ).toBeFocused();
      });
    });

    test.describe('WHEN they hide the folder, open the workspace again and come back to the settings', () => {
      test.beforeEach(async ({ page, workspace }) => {
        await hideFolderFromMembers(modal, 'Finance');
        await openToEveryone(modal);
        await reopenVisibilitySettings(page, workspace.name);
      });

      test('THEN the workspace is open to everyone', async () => {
        await expect(getOption(modal, COPY.platform.workspaceSettings.visibility.open)).toBeChecked();
      });
    });

    test.describe('WHEN they hide the folder, open the workspace again and restrict it later', () => {
      test.beforeEach(async ({ page, workspace }) => {
        await hideFolderFromMembers(modal, 'Finance');
        await openToEveryone(modal);
        await reopenVisibilitySettings(page, workspace.name);
        await getOption(modal, COPY.platform.workspaceSettings.visibility.restricted).click();
        await openRoleVisibility(modal);
      });

      test('THEN the folder is hidden from the role again', async () => {
        await expect(
          getVisibilityItem(modal, `Finance ${COPY.platform.workspaceSettings.visibility.hidden}`),
        ).toBeVisible();
      });
    });
  });
});

test.describe('long lists in the visibility settings', () => {
  test.use({ viewport: LAPTOP_WINDOW });

  test.describe('GIVEN the owner of a restricted workspace with more threads than the window can hold', () => {
    let modal: Locator;

    test.beforeEach(async ({ page, account, workspace }) => {
      await Promise.all([
        restrictRole(workspace.id, 'member', { mode: 'except' }),
        ...['Roadmap', ...LONG_THREAD_LIST, 'Archive'].map((name, position) =>
          seedThread(workspace.id, name, account.id, { position }),
        ),
      ]);
      await page.goto('/platform');
      modal = await openWorkspaceSettings(page, workspace.name);
      await openSection(modal, COPY.platform.workspaceSettings.sections.visibility);
    });

    test.describe('WHEN they open the check of who sees what', () => {
      test.beforeEach(async () => {
        await openVisibilityBlock(modal, COPY.platform.workspaceSettings.visibility.audienceTitle);
      });

      test('THEN only its list scrolls and it takes at least 40% of the window', async () => {
        await expect.poll(() => readScrollingShares(modal)).toHaveLength(1);
        await expect
          .poll(async () => Math.max(...(await readScrollingShares(modal))))
          .toBeGreaterThanOrEqual(MIN_LIST_SHARE);
      });
    });

    test.describe('WHEN they scroll down with the pointer over the list of who sees what', () => {
      test.beforeEach(async ({ page }) => {
        await openVisibilityBlock(modal, COPY.platform.workspaceSettings.visibility.audienceTitle);
        await scrollOver(page, modal.getByRole('button', { name: 'Roadmap' }), SCROLL_TO_END_PX);
      });

      test('THEN the last thread is reached and the rest of the window stays in place', async () => {
        await expect(modal.getByRole('button', { name: 'Archive' })).toBeInViewport({ ratio: 1 });
        await expect(getOption(modal, COPY.platform.workspaceSettings.visibility.restricted)).toBeInViewport({
          ratio: 1,
        });
      });
    });

    test.describe('WHEN the window gets low while they check who sees what', () => {
      test.beforeEach(async ({ page }) => {
        await openVisibilityBlock(modal, COPY.platform.workspaceSettings.visibility.audienceTitle);
        await page.setViewportSize(SHORT_LAPTOP_WINDOW);
      });

      test('THEN still only the list scrolls', async () => {
        await expect.poll(() => readScrollingShares(modal)).toHaveLength(1);
      });
    });

    test.describe('WHEN the window has no room for a list while they check who sees what', () => {
      test.beforeEach(async ({ page }) => {
        await openVisibilityBlock(modal, COPY.platform.workspaceSettings.visibility.audienceTitle);
        await page.setViewportSize(SHORT_WINDOW);
      });

      test('THEN the whole section scrolls as one page', async () => {
        await expect.poll(() => readScrollingShares(modal)).toEqual([expect.closeTo(1, 1)]);
      });
    });

    test.describe('WHEN they open the visibility of a role', () => {
      test.beforeEach(async () => {
        await openRoleVisibility(modal);
      });

      test('THEN only the threads scroll and they take at least 40% of the window', async () => {
        await expect.poll(() => readScrollingShares(modal)).toHaveLength(1);
        await expect
          .poll(async () => Math.max(...(await readScrollingShares(modal))))
          .toBeGreaterThanOrEqual(MIN_LIST_SHARE);
      });
    });

    test.describe('WHEN the window gets low while the visibility of a role is open', () => {
      test.beforeEach(async ({ page }) => {
        await openRoleVisibility(modal);
        await page.setViewportSize(SHORT_LAPTOP_WINDOW);
      });

      test('THEN still only the threads scroll', async () => {
        await expect.poll(() => readScrollingShares(modal)).toHaveLength(1);
      });
    });

    test.describe('WHEN the window has no room for a list while the visibility of a role is open', () => {
      test.beforeEach(async ({ page }) => {
        await openRoleVisibility(modal);
        await page.setViewportSize(SHORT_WINDOW);
      });

      test('THEN the whole form scrolls as one page', async () => {
        await expect.poll(() => readScrollingShares(modal)).toEqual([expect.closeTo(1, 1)]);
      });
    });

    test.describe('WHEN they scroll down with the pointer over the threads of a role', () => {
      test.beforeEach(async ({ page }) => {
        await openRoleVisibility(modal);
        await scrollOver(page, getVisibilityItem(modal, 'Roadmap'), SCROLL_TO_END_PX);
      });

      test('THEN the last thread is reached and the rest of the window stays in place', async () => {
        await expect(getVisibilityItem(modal, 'Archive')).toBeInViewport({ ratio: 1 });
        await expect(
          modal.getByRole('heading', { name: COPY.platform.workspaceSettings.roleNames.member }),
        ).toBeInViewport({ ratio: 1 });
        await expect(getSaveVisibilityButton(modal)).toBeInViewport({ ratio: 1 });
      });
    });
  });
});

test.describe('hidden threads', () => {
  test.describe('GIVEN a member whose role does not see a folder that another canvas refers to', () => {
    let host: IE2ESeededAccount;
    let shared: IE2EWorkspace;
    let visibleThread: IE2EThread;
    let hiddenThread: IE2EThread;

    test.beforeEach(async ({ account }) => {
      host = await seedAccount(uniqueLabel('host'));
      shared = await seedWorkspace(host.id, 'Restricted lab');
      await seedMember(shared.id, account.id, 'member');
      const folder = await seedFolder(shared.id, 'Finance');
      hiddenThread = await seedThread(shared.id, 'Salaries', host.id, {
        folderId: folder.id,
        question: 'Who earns what?',
      });
      const [sourceId] = await seedNodes(hiddenThread.id, host.id, [SALARY_REVIEW]);
      visibleThread = await seedThread(shared.id, 'Roadmap', host.id, { question: 'What ships next?' });
      await seedReferenceNode(visibleThread.id, host.id, sourceId ?? '', { label: '', x: 700, y: 440 });
      const planning = await seedThread(shared.id, 'Planning', host.id, { position: 1 });
      await seedNodes(planning.id, host.id, [{ label: 'Release plan', x: 460, y: 440 }]);
      await restrictRole(shared.id, 'member', { mode: 'except', folderIds: [folder.id] });
    });

    test.afterEach(async () => {
      await deleteAccount(host.id);
    });

    test.describe('WHEN they open the canvas with the reference', () => {
      test.beforeEach(async ({ page }) => {
        await openThread(page, shared.id, visibleThread.id);
      });

      test('THEN the folder is not in the sidebar', async ({ page }) => {
        await expect(getNavItem(page, 'Roadmap')).toBeVisible();
        await expect(getNavItem(page, 'Planning')).toBeVisible();
        await expect(getNavRows(page)).toHaveCount(2);
      });

      test('THEN the reference keeps its formatted text without naming the hidden thread', async ({ page }) => {
        await expect(getReferenceNode(page).locator('strong')).toHaveText(SALARY_REVIEW.label);
        await expect(getReferenceNode(page)).not.toContainText('Salaries');
      });
    });

    test.describe('WHEN they rest the pointer on the arrow of the reference', () => {
      test.beforeEach(async ({ page }) => {
        await openThread(page, shared.id, visibleThread.id);
        await getBlockedArrow(page).hover();
      });

      test('THEN a tooltip says that there is no access', async ({ page }) => {
        await expect(page.getByRole('tooltip')).toHaveText(COPY.platform.canvas.reference.noAccess);
      });
    });

    test.describe('WHEN they press the arrow of the reference', () => {
      test.beforeEach(async ({ page }) => {
        await openThread(page, shared.id, visibleThread.id);
        await getBlockedArrow(page).hover();
        await getBlockedArrow(page).click({ force: true });
      });

      test('THEN a message says that there is no access and the same canvas stays open', async ({ page }) => {
        await expect(getStatusToast(page, COPY.platform.canvas.reference.noAccess)).toBeVisible();
        await expect(page).toHaveURL(new RegExp(`/platform/${shared.id}/${visibleThread.id}`));
        await expect(getReferenceNode(page)).toBeVisible();
      });
    });

    test.describe('WHEN they open the menu of the reference', () => {
      let menu: Locator;

      test.beforeEach(async ({ page }) => {
        await openThread(page, shared.id, visibleThread.id);
        menu = await openNodeMenu(page, getReferenceNode(page));
      });

      test('THEN opening the source is unavailable and the reason is there', async () => {
        const openItem = menu.getByRole('menuitem', { name: COPY.platform.canvas.context.openReferenced });
        await expect(openItem).toHaveAttribute('aria-disabled', 'true');
        await expect(openItem).toContainText(COPY.platform.canvas.reference.noAccess);
      });
    });

    test.describe('WHEN they export that canvas as an image', () => {
      let markup: string;

      test.beforeEach(async ({ page }) => {
        await openThread(page, shared.id, visibleThread.id);
        await expect(getReferenceNode(page)).toBeVisible();
        const download = await downloadExport(page, COPY.platform.canvas.export.formats.svg);
        markup = await readFile(await download.path(), 'utf8');
      });

      test('THEN the image keeps the text of the reference and does not name the hidden thread', () => {
        expect(markup).toContain('What ships next?');
        expect(markup).toContain('Salary review');
        expect(markup).not.toContain('Salaries');
      });
    });

    test.describe('WHEN they look for the hidden node to refer to', () => {
      let panel: Locator;

      test.beforeEach(async ({ page }) => {
        await openThread(page, shared.id, visibleThread.id);
        panel = await openReferenceSearch(page, { x: 480, y: 600 });
        await expect(panel.getByRole('option', { name: 'Release plan' })).toBeVisible();
        await panel.getByRole('combobox').fill('Salary');
      });

      test('THEN nothing is found', async () => {
        await expect(
          panel.getByText(COPY.platform.canvas.referenceSearch.noMatch.replace('{query}', 'Salary')),
        ).toBeVisible();
        await expect(panel.getByRole('option')).toHaveCount(0);
      });
    });

    test.describe('WHEN they follow a link to the hidden thread', () => {
      test.beforeEach(async ({ page }) => {
        await page.goto(`/platform/${shared.id}/${hiddenThread.id}`);
        await expect(getNavItem(page, 'Roadmap')).toBeVisible();
        await expect(page.getByText(COPY.platform.canvas.loadError.title)).toBeVisible();
      });

      test('THEN nothing of the thread is shown', async ({ page }) => {
        await expect(getNavItem(page, 'Salaries')).toHaveCount(0);
        await expect(getQuestionNode(page)).toHaveCount(0);
        await expect(getNode(page, 'Salary review')).toHaveCount(0);
      });
    });
  });

  test.describe('GIVEN a member who does not see one thread of a folder', () => {
    let host: IE2ESeededAccount;

    test.beforeEach(async ({ page, account }) => {
      host = await seedAccount(uniqueLabel('host'));
      const shared = await seedWorkspace(host.id, 'Restricted lab');
      await seedMember(shared.id, account.id, 'member');
      const folder = await seedFolder(shared.id, 'Finance');
      const hiddenThread = await seedThread(shared.id, 'Salaries', host.id, { folderId: folder.id });
      await restrictRole(shared.id, 'member', { mode: 'except', threadIds: [hiddenThread.id] });
      await page.goto('/platform');
      await expect(getNavItem(page, 'Finance')).toBeVisible();
    });

    test.afterEach(async () => {
      await deleteAccount(host.id);
    });

    test.describe('WHEN they delete the folder', () => {
      test.beforeEach(async ({ page }) => {
        await runRowAction(getNavRow(page, 'Finance'), COPY.platform.sidebar.delete);
        await confirmDelete(page);
      });

      test('THEN it stays and the message does not name the hidden thread', async ({ page }) => {
        await expect(getErrorToast(page, COPY.common.errors.holdsHiddenItems)).toBeVisible();
        await expect(getErrorToast(page, 'Salaries')).toHaveCount(0);
        await expect(getNavItem(page, 'Finance')).toBeVisible();
      });
    });
  });

  test.describe('GIVEN a member who does not see two threads in the middle of the list', () => {
    let host: IE2ESeededAccount;
    let shared: IE2EWorkspace;

    test.beforeEach(async ({ page, account }) => {
      host = await seedAccount(uniqueLabel('host'));
      shared = await seedWorkspace(host.id, 'Restricted lab');
      await seedMember(shared.id, account.id, 'member');
      const threads = await Promise.all(
        ['Roadmap', 'Salaries', 'Budget', 'Ideas'].map((name, position) =>
          seedThread(shared.id, name, host.id, { position }),
        ),
      );
      await restrictRole(shared.id, 'member', {
        mode: 'except',
        threadIds: threads.slice(1, 3).map((thread) => thread.id),
      });
      await page.goto('/platform');
      await expect(getNavRows(page)).toContainText(['Roadmap', 'Ideas']);
    });

    test.afterEach(async () => {
      await deleteAccount(host.id);
    });

    test.describe('WHEN they drag the last thread above the first one and the workspace opens to everyone', () => {
      test.beforeEach(async ({ page }) => {
        const saved = page.waitForResponse((response) => response.url().endsWith('/rpc/place_items'));
        await dragRowBefore(page, 'Ideas', 'Roadmap');
        await saved;
        await expect(getNavRows(page)).toContainText(['Ideas', 'Roadmap']);
        await liftRestriction(shared.id);
        await page.reload();
      });

      test('THEN the two have swapped places and the hidden threads stand where they stood', async ({ page }) => {
        await expect(getNavRows(page)).toHaveCount(4);
        await expect(getNavRows(page)).toContainText(['Ideas', 'Salaries', 'Budget', 'Roadmap']);
      });
    });
  });

  test.describe('GIVEN a member who sees only one chosen folder', () => {
    let host: IE2ESeededAccount;

    test.beforeEach(async ({ page, account }) => {
      host = await seedAccount(uniqueLabel('host'));
      const shared = await seedWorkspace(host.id, 'Restricted lab');
      await seedMember(shared.id, account.id, 'member');
      const folder = await seedFolder(shared.id, 'Research');
      await seedThread(shared.id, 'Salaries', host.id);
      await restrictRole(shared.id, 'member', { mode: 'only', folderIds: [folder.id] });
      await page.goto('/platform');
      await expect(getNavItem(page, 'Research')).toBeVisible();
    });

    test.afterEach(async () => {
      await deleteAccount(host.id);
    });

    test.describe('WHEN they create a thread inside the folder', () => {
      test.beforeEach(async ({ page }) => {
        await runRowAction(getNavRow(page, 'Research'), COPY.platform.sidebar.newThread);
        await commitRename(getEditingRow(page), 'Interview notes');
      });

      test('THEN it opens and stays inside the folder', async ({ page }) => {
        await expect(getQuestionNode(page)).toBeVisible();
        await expect(getNavItem(page, 'Interview notes')).toHaveAttribute('aria-level', '2');
      });
    });

    test.describe('WHEN they create a folder inside the folder', () => {
      test.beforeEach(async ({ page }) => {
        await runRowAction(getNavRow(page, 'Research'), COPY.platform.sidebar.newFolder);
        await commitRename(getEditingRow(page), 'Interviews');
      });

      test('THEN it is created and stays inside the folder', async ({ page }) => {
        await expect(getStatusToast(page, COPY.platform.sidebar.folderCreated)).toBeVisible();
        await expect(getNavItem(page, 'Interviews')).toHaveAttribute('aria-level', '2');
      });
    });

    test.describe('WHEN they create a folder at the root level and open the page again', () => {
      test.beforeEach(async ({ page }) => {
        await createFolder(page);
        await commitRename(getEditingRow(page), 'Interviews');
        await expect(getStatusToast(page, COPY.platform.sidebar.folderCreated)).toBeVisible();
        await page.reload();
      });

      test('THEN it stands next to the chosen folder and the rest stays hidden', async ({ page }) => {
        await expect(getNavItem(page, 'Interviews')).toHaveAttribute('aria-level', '1');
        await expect(getNavItem(page, 'Research')).toHaveAttribute('aria-level', '1');
        await expect(getNavRows(page)).toHaveCount(2);
      });
    });
  });

  test.describe('GIVEN a member who sees only chosen items with nothing chosen yet', () => {
    let host: IE2ESeededAccount;

    test.beforeEach(async ({ account }) => {
      host = await seedAccount(uniqueLabel('host'));
      const shared = await seedWorkspace(host.id, 'Restricted lab');
      await seedMember(shared.id, account.id, 'member');
      await seedThread(shared.id, 'Salaries', host.id);
      await restrictRole(shared.id, 'member', { mode: 'only' });
    });

    test.afterEach(async () => {
      await deleteAccount(host.id);
    });

    test.describe('WHEN they open the workspace', () => {
      test.beforeEach(async ({ page }) => {
        await page.goto('/platform');
      });

      test('THEN it looks like an empty workspace and nothing says that something is hidden', async ({ page }) => {
        await expect(getSidebar(page)).toContainText(COPY.platform.sidebar.emptyStructureTitle);
        await expect(getSidebar(page)).toContainText(COPY.platform.sidebar.emptyStructureHint);
        await expect(page.getByRole('main')).toContainText(COPY.platform.onboarding.emptyPlatformBody);
        await expect(getNavRows(page)).toHaveCount(0);
      });
    });

    test.describe('WHEN they create a thread and open the page again', () => {
      test.beforeEach(async ({ page }) => {
        await page.goto('/platform');
        await createThread(page);
        await commitRename(getEditingRow(page), 'Interview notes');
        await expect(getQuestionNode(page)).toBeVisible();
        await expect(getNavItem(page, 'Interview notes')).toBeVisible();
        await page.reload();
      });

      test('THEN it is the only thread they see and it still opens', async ({ page }) => {
        await expect(getNavItem(page, 'Interview notes')).toHaveAttribute('aria-level', '1');
        await expect(getNavRows(page)).toHaveCount(1);
        await expect(getQuestionNode(page)).toBeVisible();
      });
    });
  });
});
