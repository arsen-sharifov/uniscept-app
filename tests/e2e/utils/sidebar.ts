import { expect, type Locator, type Page } from '@playwright/test';

import { COPY, ROW_DRAG_STEPS, ROW_EDGE_PX } from '../consts';

export const getSidebar = (page: Page): Locator =>
  page.locator('aside').filter({ has: page.locator('[aria-haspopup="dialog"]') });

export const getStructureHeader = (page: Page): Locator =>
  getSidebar(page).locator('[data-sidebar-scroll] > div').first();

export const getNavRows = (page: Page): Locator => getSidebar(page).locator('[data-item-id]');

export const getNavRow = (page: Page, name: string): Locator => getNavRows(page).filter({ hasText: name });

export const getNavItem = (page: Page, name: string): Locator => getNavRow(page, name).getByRole('treeitem');

export const getEditingRow = (page: Page): Locator => getNavRows(page).filter({ has: page.locator('input') });

export const getUserMenuTrigger = (page: Page): Locator => page.locator('aside footer [aria-haspopup="dialog"]');

export const getWorkspaceTrigger = (page: Page): Locator =>
  getSidebar(page).locator('[aria-haspopup="dialog"]').first();

export const getWorkspacePanel = (page: Page): Locator =>
  page.getByRole('dialog').filter({ hasText: COPY.platform.sidebar.newWorkspace });

export const openWorkspacePanel = async (page: Page): Promise<Locator> => {
  await getWorkspaceTrigger(page).click();
  const panel = getWorkspacePanel(page);
  await expect(panel).toBeVisible();

  return panel;
};

export const getWorkspaceRows = (panel: Locator): Locator => panel.locator('[data-workspace-id]');

export const getWorkspaceRow = (panel: Locator, name: string): Locator =>
  getWorkspaceRows(panel).filter({ hasText: name });

export const createThread = async (page: Page): Promise<void> => {
  await getStructureHeader(page).getByTitle(COPY.platform.sidebar.newThread).click();
};

export const createFolder = async (page: Page): Promise<void> => {
  await getStructureHeader(page).getByTitle(COPY.platform.sidebar.newFolder).click();
};

export const runRowAction = async (row: Locator, action: string): Promise<void> => {
  await row.hover();
  await row.getByTitle(action).click();
};

export const dragRowBefore = async (page: Page, name: string, targetName: string): Promise<void> => {
  const row = getNavRow(page, name);
  await row.hover();
  await row.getByRole('button', { name: COPY.platform.sidebar.dragToReorder, exact: true }).hover();
  await page.mouse.down();
  const target = (await getNavItem(page, targetName).boundingBox())!;
  await page.mouse.move(target.x + target.width / 2, target.y + ROW_EDGE_PX, { steps: ROW_DRAG_STEPS });
  await page.mouse.up();
};

export const getMenuButton = (page: Page): Locator =>
  page.getByRole('button', { name: COPY.platform.sidebar.openMenu, exact: true });

export const openDrawer = async (page: Page): Promise<Locator> => {
  await getMenuButton(page).tap();

  const sidebar = getSidebar(page);
  await expect(sidebar).toBeInViewport({ ratio: 1 });

  return sidebar;
};

export const openRowMenu = async (page: Page, row: Locator, name: string): Promise<Locator> => {
  await row.getByRole('button', { name: COPY.platform.sidebar.rowActions.replace('{name}', name), exact: true }).tap();

  const menu = page.getByRole('dialog').last();
  await expect(menu).toBeVisible();

  return menu;
};

export const runRowMenuAction = async (page: Page, row: Locator, name: string, action: string): Promise<void> => {
  const menu = await openRowMenu(page, row, name);
  await menu.getByRole('button', { name: action, exact: true }).tap();
};

export const moveToFolder = async (page: Page, folder: string): Promise<void> => {
  const dialog = page
    .getByRole('dialog')
    .filter({ has: page.getByRole('heading', { name: COPY.platform.sidebar.moveToFolder }) });
  await dialog.getByRole('button', { name: folder, exact: true }).tap();
  await dialog.getByRole('button', { name: COPY.platform.sidebar.move, exact: true }).tap();
  await expect(dialog).toBeHidden();
};

export const commitRename = async (row: Locator, name: string): Promise<void> => {
  const input = row.locator('input');
  await expect(input).toBeFocused();
  await input.fill(name);
  await input.press('Enter');
};

export const confirmDelete = async (page: Page): Promise<void> => {
  const dialog = page.getByRole('alertdialog');
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: COPY.platform.sidebar.delete, exact: true }).click();
  await expect(dialog).toBeHidden();
};
