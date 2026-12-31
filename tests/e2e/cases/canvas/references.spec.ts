import { COPY, LONG_FINDINGS } from '../../consts';
import { expect, test } from '../../fixtures';
import {
  expectSaved,
  getNode,
  getReferenceNode,
  openNodeMenu,
  openReferenceSearch,
  seedNodes,
  seedReferenceNode,
  seedThread,
  waitForCanvas,
} from '../../utils';

test.describe('cross-canvas references', () => {
  test.describe('GIVEN another thread in the workspace holding the source node', () => {
    test.beforeEach(async ({ page, workspace, account }) => {
      const source = await seedThread(workspace.id, 'Source thread', account.id, { question: 'Where is the proof?' });
      await seedNodes(source.id, account.id, [{ label: 'Key insight', x: 460, y: 440 }]);
      const target = await seedThread(workspace.id, 'Target thread', account.id, {
        question: 'What backs this up?',
        position: 1,
      });
      await page.goto(`/platform/${workspace.id}/${target.id}`);
      await waitForCanvas(page);
    });

    test.describe('WHEN the cross-reference tool links that node through the search panel and the page is reloaded', () => {
      test.beforeEach(async ({ page }) => {
        const panel = await openReferenceSearch(page, { x: 480, y: 600 });
        await panel.getByRole('combobox').fill('Key insight');
        await panel.getByRole('option', { name: 'Key insight' }).click();
        await expect(getReferenceNode(page)).toBeVisible();
        await expectSaved(page);
        await page.reload();
        await waitForCanvas(page);
      });

      test('THEN the reference card names its source node and thread', async ({ page }) => {
        await expect(getReferenceNode(page)).toContainText('Key insight');
        await expect(getReferenceNode(page)).toContainText('Source thread');
      });
    });
  });

  test.describe('GIVEN a canvas holding a reference to another thread', () => {
    let sourceThreadId: string;

    test.beforeEach(async ({ page, workspace, account }) => {
      const source = await seedThread(workspace.id, 'Source thread', account.id, { question: 'Where is the proof?' });
      const [insightId] = await seedNodes(source.id, account.id, [{ label: 'Key insight', x: 460, y: 440 }]);
      sourceThreadId = source.id;
      const target = await seedThread(workspace.id, 'Target thread', account.id, {
        question: 'What backs this up?',
        position: 1,
      });
      await seedReferenceNode(target.id, account.id, insightId ?? '', { label: 'Key insight', x: 700, y: 440 });
      await page.goto(`/platform/${workspace.id}/${target.id}`);
      await waitForCanvas(page);
      await expect(getReferenceNode(page)).toBeVisible();
    });

    test.describe('WHEN the referenced canvas is opened from the reference context menu', () => {
      test.beforeEach(async ({ page }) => {
        const menu = await openNodeMenu(page, getReferenceNode(page));
        await menu.getByRole('menuitem', { name: COPY.platform.canvas.context.openReferenced }).click();
      });

      test('THEN the source canvas takes over with the source node in view', async ({ page, workspace }) => {
        await expect(page).toHaveURL(new RegExp(`/platform/${workspace.id}/${sourceThreadId}\\?focus=ref&node=`));

        await waitForCanvas(page);

        await expect(getNode(page, 'Key insight')).toBeVisible();
      });
    });

    test.describe('WHEN the reference is deleted from its context menu and the page is reloaded', () => {
      test.beforeEach(async ({ page }) => {
        const menu = await openNodeMenu(page, getReferenceNode(page));
        await menu.getByRole('menuitem', { name: COPY.platform.canvas.context.deleteReference }).click();
        await expect(getReferenceNode(page)).toHaveCount(0);
        await expectSaved(page);
        await page.reload();
        await waitForCanvas(page);
      });

      test('THEN it stays gone', async ({ page }) => {
        await expect(getReferenceNode(page)).toHaveCount(0);
      });
    });
  });

  test.describe('GIVEN a canvas holding a reference to a node with a long formatted text', () => {
    test.beforeEach(async ({ page, workspace, account }) => {
      const source = await seedThread(workspace.id, 'Source thread', account.id, { question: 'Where is the proof?' });
      const [findingsId] = await seedNodes(source.id, account.id, [LONG_FINDINGS]);
      const target = await seedThread(workspace.id, 'Target thread', account.id, {
        question: 'What backs this up?',
        position: 1,
      });
      await seedReferenceNode(target.id, account.id, findingsId ?? '', { label: '', x: 460, y: 260 });
      await page.goto(`/platform/${workspace.id}/${target.id}`);
      await waitForCanvas(page);
    });

    test.describe('WHEN the canvas opens', () => {
      test('THEN the card reads like the node it points at, with the end folded away', async ({ page }) => {
        const findings = getReferenceNode(page).getByRole('listitem');

        await expect(getReferenceNode(page).locator('strong')).toHaveText('What the interviews say');
        await expect(findings.first()).toBeInViewport();
        await expect(findings.last()).not.toBeInViewport();
      });
    });

    test.describe('WHEN the rest of the text is asked for', () => {
      test.beforeEach(async ({ page }) => {
        await getReferenceNode(page).getByRole('button', { name: COPY.platform.canvas.node.showMore }).click();
      });

      test('THEN the whole text can be read on the same canvas', async ({ page }) => {
        await expect(getReferenceNode(page).getByRole('listitem').last()).toBeInViewport();
        await expect(getReferenceNode(page)).toContainText('Source thread');
      });
    });
  });
});
