import { type Download, expect, type Locator, type Page } from '@playwright/test';

import type { IScreenPoint, TTranslations } from '@interfaces';

import {
  CANVAS_NODE_TYPE,
  CONTEXT_MENU_ATTEMPTS,
  CONTEXT_MENU_TIMEOUT_MS,
  COMMENTS_PANEL_SELECTOR,
  COPY,
  EDGE_SELECTOR,
  EXPORT_TIMEOUT_MS,
  LABEL_EDITOR_ATTEMPTS,
  LABEL_EDITOR_TIMEOUT_MS,
  NODE_SELECTOR,
  PANE_SELECTOR,
  QUESTION_NODE_TYPE,
  REFERENCE_NODE_TYPE,
  SAVE_STATE_ATTRIBUTE,
  SAVE_STATE_SAVED,
  SAVE_STATE_SELECTOR,
  SELECTED_NODE_SELECTOR,
} from '../consts';

export const getPane = (page: Page): Locator => page.locator(PANE_SELECTOR);

export const getNodes = (page: Page): Locator => page.locator(`${NODE_SELECTOR}-${CANVAS_NODE_TYPE}`);

export const getNode = (page: Page, label: string): Locator => getNodes(page).filter({ hasText: label });

export const getQuestionNode = (page: Page): Locator => page.locator(`${NODE_SELECTOR}-${QUESTION_NODE_TYPE}`);

export const getReferenceNode = (page: Page): Locator => page.locator(`${NODE_SELECTOR}-${REFERENCE_NODE_TYPE}`);

export const getSelectedNodes = (page: Page): Locator => page.locator(SELECTED_NODE_SELECTOR);

export const getCommentsSheet = (page: Page): Locator => page.locator(COMMENTS_PANEL_SELECTOR);

export const getEdges = (page: Page): Locator => page.locator(EDGE_SELECTOR);

export const waitForCanvas = async (page: Page): Promise<void> => {
  await expect(getQuestionNode(page)).toBeVisible({ timeout: 30_000 });
};

export const openThread = async (page: Page, workspaceId: string, threadId: string): Promise<void> => {
  await page.goto(`/platform/${workspaceId}/${threadId}`);
  await waitForCanvas(page);
};

export const expectSaved = async (page: Page): Promise<void> => {
  await expect(page.locator(SAVE_STATE_SELECTOR)).toHaveAttribute(SAVE_STATE_ATTRIBUTE, SAVE_STATE_SAVED);
};

export const getToolbar = (page: Page, copy = COPY): Locator =>
  page.getByRole('complementary', { name: copy.platform.canvas.tools.ariaLabel });

export const getToolbarButton = (page: Page, label: string, copy = COPY): Locator =>
  getToolbar(page, copy).getByRole('button', { name: label, exact: true });

export const selectTool = async (page: Page, label: string): Promise<void> => {
  await getToolbarButton(page, label).click();
};

export const openExportMenu = async (page: Page): Promise<Locator> => {
  await getToolbarButton(page, COPY.platform.canvas.export.label).click();

  const menu = page.getByRole('menu', { name: COPY.platform.canvas.export.label });
  await expect(menu).toBeVisible();

  return menu;
};

export const downloadExport = async (page: Page, format: string): Promise<Download> => {
  const menu = await openExportMenu(page);
  const [download] = await Promise.all([
    page.waitForEvent('download', { timeout: EXPORT_TIMEOUT_MS }),
    menu.getByRole('menuitem', { name: format }).click(),
  ]);

  return download;
};

export const addNodeAt = async (page: Page, x: number, y: number): Promise<void> => {
  await selectTool(page, COPY.platform.canvas.tools.items.addNode.label);
  await getPane(page).click({ position: { x, y } });
};

const commitLabel = async (node: Locator, label: string, attempt = 1): Promise<void> => {
  await node.dblclick();

  const editor = node.getByRole('textbox');
  const opened = await editor
    .waitFor({ state: 'visible', timeout: LABEL_EDITOR_TIMEOUT_MS })
    .then(() => true)
    .catch(() => false);

  if (!opened && attempt < LABEL_EDITOR_ATTEMPTS) return commitLabel(node, label, attempt + 1);

  await editor.click();
  await editor.fill(label);
  await editor.press('Enter');
  await expect(editor).toHaveCount(0);
};

export const renameNode = async (page: Page, node: Locator, label: string): Promise<void> => {
  await selectTool(page, COPY.platform.canvas.tools.items.select.label);
  await commitLabel(node, label);
};

export const editQuestion = async (page: Page, label: string): Promise<void> => {
  await selectTool(page, COPY.platform.canvas.tools.items.select.label);
  await commitLabel(getQuestionNode(page), label);
};

const openContextMenu = async (
  page: Page,
  target: Locator,
  options: { force?: boolean; position?: IScreenPoint; copy?: TTranslations } = {},
  attempt = 1,
): Promise<Locator> => {
  const { copy = COPY, ...click } = options;
  await target.click({ button: 'right', ...click });
  const menu = page.getByRole('menu', { name: copy.platform.canvas.context.ariaLabel });
  const opened = await menu
    .waitFor({ state: 'visible', timeout: CONTEXT_MENU_TIMEOUT_MS })
    .then(() => true)
    .catch(() => false);

  if (opened || attempt === CONTEXT_MENU_ATTEMPTS) {
    await expect(menu).toBeVisible();

    return menu;
  }

  await page.keyboard.press('Escape');
  await expect(menu).toBeHidden();

  return openContextMenu(page, target, options, attempt + 1);
};

export const openNodeMenu = (page: Page, node: Locator, copy = COPY): Promise<Locator> =>
  openContextMenu(page, node, { copy });

export const openEdgeMenu = (page: Page): Promise<Locator> =>
  openContextMenu(page, getEdges(page).first(), { force: true });

export const openPaneMenu = (page: Page, position: IScreenPoint): Promise<Locator> =>
  openContextMenu(page, getPane(page), { position });

export const openReferenceSearch = async (page: Page, position: IScreenPoint): Promise<Locator> => {
  await selectTool(page, COPY.platform.canvas.tools.items.crossReference.label);
  await getPane(page).click({ position });

  const panel = page.getByRole('dialog', { name: COPY.platform.canvas.referenceSearch.placeholder });
  await expect(panel).toBeVisible();

  return panel;
};

export const addNodeComment = async (node: Locator, text: string): Promise<void> => {
  await node.hover();
  await node.getByRole('button', { name: COPY.platform.canvas.node.addComment }).click();
  await node.getByRole('textbox', { name: COPY.platform.canvas.node.addCommentPlaceholder }).fill(text);
  await node.getByRole('button', { name: COPY.platform.canvas.node.sendComment }).click();
};

export const doubleClickWord = async (page: Page, container: Locator, word: string): Promise<void> => {
  const rect = await container.evaluate((element, target) => {
    const node = document.evaluate(
      `.//text()[contains(., "${target}")]`,
      element,
      null,
      XPathResult.FIRST_ORDERED_NODE_TYPE,
    ).singleNodeValue;
    if (!node?.textContent) throw new Error(`"${target}" is not in the text`);

    const range = document.createRange();
    const start = node.textContent.indexOf(target);
    range.setStart(node, start);
    range.setEnd(node, start + target.length);
    const { x, y, width, height } = range.getBoundingClientRect();

    return { x, y, width, height };
  }, word);

  await page.mouse.dblclick(rect.x + rect.width / 2, rect.y + rect.height / 2);
};
