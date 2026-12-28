import type { Locator } from '@playwright/test';

import {
  COPY,
  DENSE_SETTINGS_SECTION_KEYS,
  DENSE_WORKSPACE_SETTINGS_SECTION_KEYS,
  IPHONE_TAG,
  LANDSCAPE_PHONE_SCREEN,
  LOCALIZED_TRANSLATIONS,
  LONG_THREAD_NAME,
  MOBILE_QUESTION,
  MOBILE_SCREENS,
  PHONE_HEADER_HEIGHT_PX,
  PHONE_SCREEN,
  PHONE_SCREENS,
  SETTINGS_SCREENS,
  SETTINGS_SECTIONS_SELECTOR,
} from '../../consts';
import { expect, test } from '../../fixtures';
import {
  canScrollSideways,
  commitRename,
  confirmDelete,
  countRows,
  getEditingRow,
  getNavItem,
  getNavRow,
  getPane,
  getSidebar,
  getToolbar,
  getWorkspaceRow,
  getWorkspaceSettingsModal,
  moveToFolder,
  openDrawer,
  openRowMenu,
  openSection,
  openSettings,
  openThread,
  openToolSheet,
  openWorkspacePanel,
  readClippedTexts,
  readPoint,
  readSmallFields,
  readSmallTargets,
  runRowMenuAction,
  seedFolder,
  seedThread,
  tapPoint,
} from '../../utils';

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
              const row = getWorkspaceRow(await openWorkspacePanel(page), workspace.name);
              await runRowMenuAction(page, row, workspace.name, COPY.platform.sidebar.workspaceSettings);
              modal = getWorkspaceSettingsModal(page);
              await openSection(modal, COPY.platform.workspaceSettings.sections[key]);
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
  });
});
