import type { Locator, Page } from '@playwright/test';

import {
  COPY,
  DENSE_SETTINGS_SECTION_KEYS,
  DENSE_WORKSPACE_SETTINGS_SECTION_KEYS,
  IPHONE_TAG,
  LANDSCAPE_PHONE_SCREEN,
  LOCALIZED_TRANSLATIONS,
  LONG_ROLE_LIST,
  LONG_THREAD_LIST,
  LONG_THREAD_NAME,
  MIN_LIST_SHARE,
  MOBILE_QUESTION,
  MOBILE_SCREENS,
  PHONE_HEADER_HEIGHT_PX,
  PHONE_SCREEN,
  PHONE_SCREENS,
  SETTINGS_SCREENS,
  SETTINGS_SECTIONS_SELECTOR,
  VISIBILITY_SECTION_SELECTOR,
} from '../../consts';
import { expect, test } from '../../fixtures';
import type { IE2ESeededAccount } from '../../interfaces';
import {
  canScrollSideways,
  commitRename,
  confirmDelete,
  countRows,
  deleteAccount,
  getChangeVisibilityButton,
  getEditingRow,
  getFollowRoleButton,
  getFollowRoleConfirmation,
  getNavItem,
  getNavRow,
  getPane,
  getSaveVisibilityButton,
  getSidebar,
  getToolbar,
  getVisibilityItem,
  getWorkspaceRow,
  getWorkspaceSettingsModal,
  moveToFolder,
  openDrawer,
  openRowMenu,
  openSection,
  openSettings,
  openThread,
  openToolSheet,
  openVisibilityBlock,
  openWorkspacePanel,
  readClippedTexts,
  readPoint,
  readScrollingShares,
  readSmallFields,
  readSmallTargets,
  restrictMember,
  restrictRole,
  runRowMenuAction,
  seedAccount,
  seedFolder,
  seedMember,
  seedRole,
  seedThread,
  tapPoint,
  uniqueLabel,
} from '../../utils';

const openWorkspaceSection = async (page: Page, workspaceName: string, name: string): Promise<Locator> => {
  const row = getWorkspaceRow(await openWorkspacePanel(page), workspaceName);
  await runRowMenuAction(page, row, workspaceName, COPY.platform.sidebar.workspaceSettings);
  const modal = getWorkspaceSettingsModal(page);
  await openSection(modal, name);

  return modal;
};

MOBILE_SCREENS.forEach(({ name, viewport }) => {
  test.describe(`a thread on ${name}`, { tag: viewport === PHONE_SCREEN ? IPHONE_TAG : [] }, () => {
    test.use({ viewport });

    test.describe('GIVEN a workspace with a thread', () => {
      test.describe('WHEN the thread opens', () => {
        test.beforeEach(async ({ page, workspace, account }) => {
          const thread = await seedThread(workspace.id, 'Churn', account.id, { question: MOBILE_QUESTION });
          await openThread(page, workspace.id, thread.id);
        });

        test('THEN it fits the screen and every tool is large enough to tap', async ({ page }) => {
          await expect.poll(() => canScrollSideways(page.locator('html'))).toBe(false);
          await expect.poll(() => readSmallTargets(getToolbar(page))).toEqual([]);
        });
      });
    });
  });
});

test.describe('the header of a thread on a phone', { tag: IPHONE_TAG }, () => {
  test.use({ viewport: PHONE_SCREEN });

  test.describe('GIVEN a thread with a long name', () => {
    test.describe('WHEN the thread opens', () => {
      test.beforeEach(async ({ page, workspace, account }) => {
        const thread = await seedThread(workspace.id, LONG_THREAD_NAME, account.id, { question: MOBILE_QUESTION });
        await openThread(page, workspace.id, thread.id);
      });

      test('THEN its name takes one line and the canvas starts right below', async ({ page }) => {
        await expect(page.getByTitle(LONG_THREAD_NAME)).toBeInViewport({ ratio: 1 });
        await expect
          .poll(async () => (await readPoint(getPane(page), { x: 0, y: 0 })).y)
          .toBeLessThanOrEqual(PHONE_HEADER_HEIGHT_PX);
      });
    });
  });
});

PHONE_SCREENS.forEach(({ name, viewport }) => {
  LOCALIZED_TRANSLATIONS.forEach(({ name: language, locale, copy }) => {
    test.describe(`a thread in ${language} on ${name}`, () => {
      test.use({ viewport, locale });

      test.describe('GIVEN a workspace with a thread', () => {
        test.describe('WHEN the thread opens', () => {
          test.beforeEach(async ({ page, workspace, account }) => {
            const thread = await seedThread(workspace.id, 'Churn', account.id, { question: MOBILE_QUESTION });
            await openThread(page, workspace.id, thread.id);
          });

          test('THEN the page does not scroll sideways and the bar shows its labels whole', async ({ page }) => {
            await expect.poll(() => canScrollSideways(page.locator('html'))).toBe(false);
            await expect.poll(() => readClippedTexts(getToolbar(page, copy))).toEqual([]);
          });
        });

        test.describe('WHEN the tools open', () => {
          let sheet: Locator;

          test.beforeEach(async ({ page, workspace, account }) => {
            const thread = await seedThread(workspace.id, 'Churn', account.id, { question: MOBILE_QUESTION });
            await openThread(page, workspace.id, thread.id);
            sheet = await openToolSheet(page, copy);
          });

          test('THEN all of them fit the screen with whole names', async () => {
            await expect(sheet).toBeInViewport({ ratio: 1 });
            await expect.poll(() => readClippedTexts(sheet)).toEqual([]);
            await expect.poll(() => readSmallTargets(sheet)).toEqual([]);
          });
        });
      });
    });
  });
});

test.describe('the navigation drawer', () => {
  test.describe('GIVEN an open thread and another one in the workspace', () => {
    test.beforeEach(async ({ page, workspace, account }) => {
      const thread = await seedThread(workspace.id, 'Churn', account.id, { question: MOBILE_QUESTION });
      await seedThread(workspace.id, 'Pricing', account.id, { position: 1, question: 'What should it cost?' });
      await openThread(page, workspace.id, thread.id);
    });

    test.describe('WHEN nothing has been tapped yet', () => {
      test('THEN the navigation stays out of the way', async ({ page }) => {
        await expect(getSidebar(page)).toBeHidden();
      });
    });

    test.describe('WHEN the drawer opens', { tag: IPHONE_TAG }, () => {
      test.beforeEach(async ({ page }) => {
        await openDrawer(page);
      });

      test('THEN it lists the threads and can be used with a finger', async ({ page }) => {
        await expect(getNavRow(page, 'Pricing')).toBeInViewport();
        await expect.poll(() => canScrollSideways(page.locator('html'))).toBe(false);
        await expect.poll(() => readSmallTargets(getSidebar(page))).toEqual([]);
        await expect.poll(() => readSmallFields(getSidebar(page))).toEqual([]);
      });
    });

    test.describe('WHEN another thread is picked in the drawer', { tag: IPHONE_TAG }, () => {
      test.beforeEach(async ({ page }) => {
        await openDrawer(page);
        await getNavItem(page, 'Pricing').tap();
      });

      test('THEN that thread opens and the drawer closes', async ({ page }) => {
        await expect(getSidebar(page)).toBeHidden();
        await expect(page.getByText('What should it cost?')).toBeVisible();
      });
    });

    test.describe('WHEN the canvas beside the open drawer is tapped', () => {
      test.beforeEach(async ({ page }) => {
        await openDrawer(page);
        await tapPoint(page, { x: PHONE_SCREEN.width - 20, y: PHONE_SCREEN.height / 2 });
      });

      test('THEN the drawer closes', async ({ page }) => {
        await expect(getSidebar(page)).toBeHidden();
      });
    });

    test.describe('WHEN Escape is pressed in the open drawer', () => {
      test.beforeEach(async ({ page }) => {
        await openDrawer(page);
        await page.keyboard.press('Escape');
      });

      test('THEN the drawer closes', async ({ page }) => {
        await expect(getSidebar(page)).toBeHidden();
      });
    });

    test.describe('WHEN a thread is renamed from its row menu', { tag: IPHONE_TAG }, () => {
      test.beforeEach(async ({ page }) => {
        await openDrawer(page);
        await runRowMenuAction(page, getNavRow(page, 'Pricing'), 'Pricing', COPY.platform.sidebar.rename);
        await commitRename(getEditingRow(page), 'Plans');
      });

      test('THEN the row carries the new name', async ({ page }) => {
        await expect(getNavRow(page, 'Plans')).toBeVisible();
        await expect(getNavRow(page, 'Pricing')).toHaveCount(0);
      });
    });

    test.describe('WHEN a thread is deleted from its row menu', () => {
      test.beforeEach(async ({ page }) => {
        await openDrawer(page);
        await runRowMenuAction(page, getNavRow(page, 'Pricing'), 'Pricing', COPY.platform.sidebar.delete);
        await confirmDelete(page);
      });

      test('THEN its row is gone and the other thread stays', async ({ page }) => {
        await expect(getNavRow(page, 'Pricing')).toHaveCount(0);
        await expect(getNavRow(page, 'Churn')).toBeVisible();
      });
    });
  });

  test.describe('GIVEN an open drawer with a folder and a thread beside it', () => {
    test.beforeEach(async ({ page, workspace, account }) => {
      await seedFolder(workspace.id, 'Research');
      const thread = await seedThread(workspace.id, 'Pricing', account.id, { position: 1, question: MOBILE_QUESTION });
      await openThread(page, workspace.id, thread.id);
      await openDrawer(page);
    });

    test.describe('WHEN the row menu of the thread opens', () => {
      let menu: Locator;

      test.beforeEach(async ({ page }) => {
        menu = await openRowMenu(page, getNavRow(page, 'Pricing'), 'Pricing');
      });

      test('THEN it fits the screen and can be used with a finger', async () => {
        await expect(menu).toBeInViewport({ ratio: 1 });
        await expect.poll(() => readClippedTexts(menu)).toEqual([]);
        await expect.poll(() => readSmallTargets(menu)).toEqual([]);
      });
    });

    test.describe('WHEN a folder is added inside the folder from its row menu', () => {
      test.beforeEach(async ({ page }) => {
        await runRowMenuAction(page, getNavRow(page, 'Research'), 'Research', COPY.platform.sidebar.newFolder);
        await commitRename(getEditingRow(page), 'Interviews');
      });

      test('THEN it sits one level under the folder', async ({ page }) => {
        await expect(getNavItem(page, 'Interviews')).toHaveAttribute('aria-level', '2');
      });
    });

    test.describe('WHEN the thread is moved into the folder from its row menu', () => {
      test.beforeEach(async ({ page }) => {
        await runRowMenuAction(page, getNavRow(page, 'Pricing'), 'Pricing', COPY.platform.sidebar.moveToFolder);
        await moveToFolder(page, 'Research');
      });

      test('THEN it sits one level under the folder', async ({ page }) => {
        await expect(getNavItem(page, 'Research')).toHaveAttribute('aria-level', '1');
        await expect(getNavItem(page, 'Pricing')).toHaveAttribute('aria-level', '2');
      });
    });
  });
});

test.describe('the navigation drawer on a phone on its side', () => {
  test.use({ viewport: LANDSCAPE_PHONE_SCREEN });

  test.describe('GIVEN an open thread and another one in the workspace', () => {
    test.beforeEach(async ({ page, workspace, account }) => {
      const thread = await seedThread(workspace.id, 'Churn', account.id, { question: MOBILE_QUESTION });
      await seedThread(workspace.id, 'Pricing', account.id, { position: 1 });
      await openThread(page, workspace.id, thread.id);
    });

    test.describe('WHEN the drawer opens', () => {
      test.beforeEach(async ({ page }) => {
        await openDrawer(page);
      });

      test('THEN it lists the threads and can be used with a finger', async ({ page }) => {
        await expect(getNavRow(page, 'Pricing')).toBeInViewport();
        await expect.poll(() => canScrollSideways(page.locator('html'))).toBe(false);
        await expect.poll(() => readSmallTargets(getSidebar(page))).toEqual([]);
        await expect.poll(() => readSmallFields(getSidebar(page))).toEqual([]);
      });
    });
  });
});

test.describe('the settings on a phone', { tag: IPHONE_TAG }, () => {
  test.use({ viewport: PHONE_SCREEN });

  test.describe('GIVEN an open drawer', () => {
    let modal: Locator;

    test.beforeEach(async ({ page, workspace, account }) => {
      const thread = await seedThread(workspace.id, 'Churn', account.id, { question: MOBILE_QUESTION });
      await openThread(page, workspace.id, thread.id);
      await openDrawer(page);
    });

    test.describe('WHEN the settings open', () => {
      test.beforeEach(async ({ page }) => {
        modal = await openSettings(page);
      });

      test('THEN they fill the screen and their sections stand in one row that scrolls', async () => {
        const sections = modal.locator(SETTINGS_SECTIONS_SELECTOR);

        await expect.poll(() => modal.boundingBox()).toEqual({ x: 0, y: 0, ...PHONE_SCREEN });
        await expect.poll(() => countRows(sections.getByRole('button'))).toBe(1);
        await expect.poll(() => canScrollSideways(sections)).toBe(true);
      });
    });
  });
});

test.describe('the visibility settings on a phone on its side', { tag: IPHONE_TAG }, () => {
  test.use({ viewport: LANDSCAPE_PHONE_SCREEN });

  test.describe('GIVEN a restricted workspace with more roles and threads than the screen can hold', () => {
    let modal: Locator;

    test.beforeEach(async ({ page, workspace, account }) => {
      const thread = await seedThread(workspace.id, 'Churn', account.id, { question: MOBILE_QUESTION });
      await Promise.all([
        restrictRole(workspace.id, 'member', { mode: 'except' }),
        ...LONG_ROLE_LIST.map((roleName) => seedRole(workspace.id, roleName, {})),
        ...LONG_THREAD_LIST.map((threadName, index) =>
          seedThread(workspace.id, threadName, account.id, { position: index + 1 }),
        ),
      ]);
      await openThread(page, workspace.id, thread.id);
      await openDrawer(page);
      modal = await openWorkspaceSection(page, workspace.name, COPY.platform.workspaceSettings.sections.visibility);
    });

    test.describe('WHEN they scroll past the roles and open the last block', () => {
      let audience: Locator;

      test.beforeEach(async () => {
        audience = await openVisibilityBlock(modal, COPY.platform.workspaceSettings.visibility.audienceTitle);
      });

      test('THEN its header and the choice between open and restricted are on the screen', async () => {
        await expect(audience.getByRole('heading')).toBeInViewport({ ratio: 0.99 });
        await expect(
          modal.getByRole('radio', { name: COPY.platform.workspaceSettings.visibility.restricted }),
        ).toBeInViewport({ ratio: 0.99 });
      });
    });

    test.describe('WHEN they go down to the last thread of that block', () => {
      let lastThread: Locator;

      test.beforeEach(async () => {
        const audience = await openVisibilityBlock(modal, COPY.platform.workspaceSettings.visibility.audienceTitle);
        lastThread = audience.getByRole('button', { name: LONG_THREAD_LIST.at(-1) });
        await lastThread.scrollIntoViewIfNeeded();
      });

      test('THEN the choice between open and restricted stays on the screen', async () => {
        await expect(lastThread).toBeInViewport({ ratio: 0.99 });
        await expect(
          modal.getByRole('radio', { name: COPY.platform.workspaceSettings.visibility.restricted }),
        ).toBeInViewport({ ratio: 0.99 });
      });
    });
  });
});

SETTINGS_SCREENS.forEach(({ name, viewport, sections, workspaceSections }) => {
  test.describe(`the settings dialogs on ${name}`, () => {
    test.use({ viewport });

    test.describe('GIVEN an open drawer', () => {
      let modal: Locator;

      test.beforeEach(async ({ page, workspace, account }) => {
        const thread = await seedThread(workspace.id, 'Churn', account.id, { question: MOBILE_QUESTION });
        await openThread(page, workspace.id, thread.id);
        await openDrawer(page);
      });

      sections.forEach((key) => {
        const isOnIphone = viewport === PHONE_SCREEN && DENSE_SETTINGS_SECTION_KEYS.includes(key);

        test.describe(`WHEN the ${key} section of the settings opens`, { tag: isOnIphone ? IPHONE_TAG : [] }, () => {
          test.beforeEach(async ({ page }) => {
            modal = await openSettings(page);
            await openSection(modal, COPY.platform.settings.sections[key]);
          });

          test('THEN it fits the screen and can be used with a finger', async ({ page, account }) => {
            await expect(modal).toBeInViewport({ ratio: 1 });
            await expect.poll(() => canScrollSideways(page.locator('html'))).toBe(false);
            await expect.poll(() => readClippedTexts(modal, [account.name, account.email])).toEqual([]);
            await expect.poll(() => readSmallTargets(modal)).toEqual([]);
            await expect.poll(() => readSmallFields(modal)).toEqual([]);
          });
        });
      });

      workspaceSections.forEach((key) => {
        const isOnIphone = viewport === PHONE_SCREEN && DENSE_WORKSPACE_SETTINGS_SECTION_KEYS.includes(key);

        test.describe(
          `WHEN the ${key} section of the workspace settings opens`,
          { tag: isOnIphone ? IPHONE_TAG : [] },
          () => {
            test.beforeEach(async ({ page, workspace }) => {
              modal = await openWorkspaceSection(page, workspace.name, COPY.platform.workspaceSettings.sections[key]);
            });

            test('THEN it fits the screen and can be used with a finger', async ({ page, account }) => {
              await expect(modal).toBeInViewport({ ratio: 1 });
              await expect.poll(() => canScrollSideways(page.locator('html'))).toBe(false);
              await expect.poll(() => readClippedTexts(modal, [account.name, account.email])).toEqual([]);
              await expect.poll(() => readSmallTargets(modal)).toEqual([]);
              await expect.poll(() => readSmallFields(modal)).toEqual([]);
            });
          },
        );
      });
    });

    test.describe(
      'GIVEN an open drawer in a restricted workspace with many threads',
      { tag: viewport === PHONE_SCREEN ? IPHONE_TAG : [] },
      () => {
        let modal: Locator;

        test.beforeEach(async ({ page, workspace, account }) => {
          const folder = await seedFolder(workspace.id, 'Research');
          const thread = await seedThread(workspace.id, 'Churn', account.id, {
            folderId: folder.id,
            question: MOBILE_QUESTION,
          });
          await Promise.all([
            restrictRole(workspace.id, 'member', { mode: 'except', folderIds: [folder.id] }),
            ...LONG_THREAD_LIST.map((name, index) =>
              seedThread(workspace.id, name, account.id, { position: index + 1 }),
            ),
          ]);
          await openThread(page, workspace.id, thread.id);
          await openDrawer(page);
          modal = await openWorkspaceSection(page, workspace.name, COPY.platform.workspaceSettings.sections.visibility);
        });

        test.describe('WHEN the roles are listed', () => {
          test('THEN they fit the screen and can be used with a finger', async ({ page }) => {
            await expect(
              getChangeVisibilityButton(modal, COPY.platform.workspaceSettings.roleNames.member),
            ).toBeVisible();
            await expect.poll(() => canScrollSideways(page.locator('html'))).toBe(false);
            await expect.poll(() => canScrollSideways(modal.locator(VISIBILITY_SECTION_SELECTOR))).toBe(false);
            await expect.poll(() => readClippedTexts(modal)).toEqual([]);
            await expect.poll(() => readSmallTargets(modal)).toEqual([]);
          });

          test('THEN a screen reader hears what the other option means too', async () => {
            await expect(
              modal.getByRole('radio', { name: COPY.platform.workspaceSettings.visibility.openDescription }),
            ).toBeVisible();
          });
        });

        test.describe('WHEN the workspace is about to open to everyone', () => {
          test.beforeEach(async () => {
            await modal.getByRole('radio', { name: COPY.platform.workspaceSettings.visibility.open }).tap();
          });

          test('THEN the question and both answers are on the screen', async () => {
            await expect(modal.getByText(COPY.platform.workspaceSettings.visibility.reopenPrompt)).toBeInViewport({
              ratio: 0.99,
            });
            await expect(
              modal.getByRole('button', { name: COPY.platform.workspaceSettings.visibility.cancel, exact: true }),
            ).toBeInViewport({ ratio: 0.99 });
            await expect(
              modal.getByRole('button', {
                name: COPY.platform.workspaceSettings.visibility.reopenConfirm,
                exact: true,
              }),
            ).toBeInViewport({ ratio: 0.99 });
          });
        });

        test.describe('WHEN the people of a thread are listed', () => {
          let audience: Locator;

          test.beforeEach(async () => {
            audience = await openVisibilityBlock(modal, COPY.platform.workspaceSettings.visibility.audienceTitle);
            await audience.getByRole('button', { name: 'Churn' }).tap();
          });

          test('THEN they fit the screen and can be used with a finger', async ({ page, account }) => {
            await expect(audience.getByText(account.name, { exact: true })).toBeVisible();
            await expect.poll(() => canScrollSideways(page.locator('html'))).toBe(false);
            await expect.poll(() => canScrollSideways(modal.locator(VISIBILITY_SECTION_SELECTOR))).toBe(false);
            await expect.poll(() => readClippedTexts(modal, [account.name, account.email])).toEqual([]);
            await expect.poll(() => readSmallTargets(modal)).toEqual([]);
          });

          test('THEN only one part scrolls and it takes at least 40% of the screen', async () => {
            await expect.poll(() => readScrollingShares(modal)).toHaveLength(1);
            await expect
              .poll(async () => Math.max(...(await readScrollingShares(modal))))
              .toBeGreaterThanOrEqual(MIN_LIST_SHARE);
          });
        });

        test.describe('WHEN the form of a role opens', () => {
          test.beforeEach(async () => {
            await getChangeVisibilityButton(modal, COPY.platform.workspaceSettings.roleNames.member).tap();
          });

          test('THEN only the threads scroll and they take at least 40% of the screen', async () => {
            await expect(getSaveVisibilityButton(modal)).toBeInViewport({ ratio: 0.99 });
            await expect.poll(() => readScrollingShares(modal)).toHaveLength(1);
            await expect
              .poll(async () => Math.max(...(await readScrollingShares(modal))))
              .toBeGreaterThanOrEqual(MIN_LIST_SHARE);
          });

          test('THEN it fits the screen and can be used with a finger', async ({ page }) => {
            await expect(
              getVisibilityItem(modal, `Research ${COPY.platform.workspaceSettings.visibility.hidden}`),
            ).toBeVisible();
            await expect.poll(() => canScrollSideways(page.locator('html'))).toBe(false);
            await expect.poll(() => canScrollSideways(modal.locator(VISIBILITY_SECTION_SELECTOR))).toBe(false);
            await expect.poll(() => readClippedTexts(modal)).toEqual([]);
            await expect.poll(() => readSmallTargets(modal)).toEqual([]);
          });
        });
      },
    );

    test.describe(
      'GIVEN the people of a workspace where one has their own visibility',
      { tag: viewport === PHONE_SCREEN ? IPHONE_TAG : [] },
      () => {
        let teammate: IE2ESeededAccount;
        let modal: Locator;

        test.beforeEach(async ({ page, workspace, account }) => {
          teammate = await seedAccount(uniqueLabel('teammate'));
          await seedMember(workspace.id, teammate.id, 'member');
          const thread = await seedThread(workspace.id, 'Churn', account.id, { question: MOBILE_QUESTION });
          await restrictMember(workspace.id, teammate.id, { mode: 'only', threadIds: [thread.id] });
          await openThread(page, workspace.id, thread.id);
          await openDrawer(page);
          modal = await openWorkspaceSection(page, workspace.name, COPY.platform.workspaceSettings.sections.visibility);
          await openVisibilityBlock(modal, COPY.platform.workspaceSettings.sections.members);
        });

        test.afterEach(async () => {
          await deleteAccount(teammate.id);
        });

        test.describe('WHEN they are listed', () => {
          test('THEN they fit the screen and can be used with a finger', async ({ page, account }) => {
            await expect(getFollowRoleButton(modal, teammate.name)).toBeVisible();
            await expect.poll(() => canScrollSideways(page.locator('html'))).toBe(false);
            await expect.poll(() => canScrollSideways(modal.locator(VISIBILITY_SECTION_SELECTOR))).toBe(false);
            await expect
              .poll(() => readClippedTexts(modal, [account.name, account.email, teammate.name, teammate.email]))
              .toEqual([]);
            await expect.poll(() => readSmallTargets(modal)).toEqual([]);
          });
        });

        test.describe('WHEN that person is about to return to their role', () => {
          test.beforeEach(async () => {
            await getFollowRoleButton(modal, teammate.name).tap();
          });

          test('THEN the question fits the screen and can be answered with a finger', async ({ account }) => {
            await expect(getFollowRoleConfirmation(modal)).toBeInViewport({ ratio: 0.99 });
            await expect(modal.getByText(COPY.platform.workspaceSettings.visibility.followRolePrompt)).toBeInViewport({
              ratio: 0.99,
            });
            await expect
              .poll(() => readClippedTexts(modal, [account.name, account.email, teammate.name, teammate.email]))
              .toEqual([]);
            await expect.poll(() => readSmallTargets(modal)).toEqual([]);
          });
        });
      },
    );
  });
});
