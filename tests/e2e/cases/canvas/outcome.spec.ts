import { COPY } from '../../consts';
import { expect, test } from '../../fixtures';
import {
  expectSaved,
  getNavItem,
  getNode,
  getNodes,
  openNodeMenu,
  seedEdge,
  seedNodes,
  seedThread,
  selectTool,
  waitForCanvas,
} from '../../utils';

test.describe('discussion outcome', () => {
  test.describe('GIVEN a node hanging off the central question', () => {
    test.beforeEach(async ({ page, workspace, account }) => {
      const thread = await seedThread(workspace.id, 'Outcome', account.id, { question: 'Which option wins?' });
      const [optionId] = await seedNodes(thread.id, account.id, [{ label: 'Option A', x: 460, y: 440 }]);
      await seedEdge(thread.id, thread.questionNodeId, optionId ?? '');
      await page.goto(`/platform/${workspace.id}/${thread.id}`);
      await waitForCanvas(page);
    });

    test.describe('WHEN the node is marked as a valid step and the page is reloaded', () => {
      test.beforeEach(async ({ page }) => {
        await selectTool(page, COPY.platform.canvas.tools.items.validPath.label);
        await getNode(page, 'Option A').click();
        await expect(getNode(page, 'Option A')).toContainText(COPY.platform.canvas.node.validBadge);
        await expectSaved(page);
        await page.reload();
        await waitForCanvas(page);
      });

      test('THEN the node still carries the valid badge', async ({ page }) => {
        await expect(getNode(page, 'Option A')).toContainText(COPY.platform.canvas.node.validBadge);
      });
    });

    test.describe('WHEN the node is marked as the answer', () => {
      test.beforeEach(async ({ page }) => {
        await selectTool(page, COPY.platform.canvas.tools.items.answer.label);
        await getNode(page, 'Option A').click();
      });

      test('THEN the canvas and the sidebar both report the discussion as resolved', async ({ page }) => {
        await expect(getNode(page, 'Option A')).toContainText(COPY.platform.canvas.node.answerBadge);
        await expect(page.getByText(COPY.platform.canvas.resolution.resolved, { exact: true })).toBeVisible();
        await expect(getNavItem(page, 'Outcome').getByLabel(COPY.platform.sidebar.resolved)).toBeVisible();
      });
    });

    test.describe('WHEN the answer is unmarked from the context menu', () => {
      test.beforeEach(async ({ page }) => {
        await selectTool(page, COPY.platform.canvas.tools.items.answer.label);
        await getNode(page, 'Option A').click();
        await expect(getNode(page, 'Option A')).toContainText(COPY.platform.canvas.node.answerBadge);
        const menu = await openNodeMenu(page, getNode(page, 'Option A'));
        await menu.getByRole('menuitem', { name: COPY.platform.canvas.context.unmarkAnswer }).click();
        await page
          .getByRole('alertdialog', { name: COPY.platform.canvas.answerChange.unmarkTitle })
          .getByRole('button', { name: COPY.platform.canvas.context.unmarkAnswer })
          .click();
        await expectSaved(page);
      });

      test('THEN the discussion is open again on both surfaces', async ({ page }) => {
        await expect(getNode(page, 'Option A')).not.toContainText(COPY.platform.canvas.node.answerBadge);
        await expect(page.getByText(COPY.platform.canvas.resolution.resolved, { exact: true })).toHaveCount(0);
        await expect(getNavItem(page, 'Outcome').getByLabel(COPY.platform.sidebar.resolved)).toHaveCount(0);
      });
    });

    test.describe('WHEN the node is marked as an invalid path and the page is reloaded', () => {
      test.beforeEach(async ({ page }) => {
        await selectTool(page, COPY.platform.canvas.tools.items.invalidPath.label);
        await getNode(page, 'Option A').click();
        await expect(getNode(page, 'Option A')).toContainText(COPY.platform.canvas.node.invalidBadge);
        await expectSaved(page);
        await page.reload();
        await waitForCanvas(page);
      });

      test('THEN the node still carries the invalid badge', async ({ page }) => {
        await expect(getNode(page, 'Option A')).toContainText(COPY.platform.canvas.node.invalidBadge);
      });
    });

    test.describe('WHEN the node is removed with the delete tool and the page is reloaded', () => {
      test.beforeEach(async ({ page }) => {
        await selectTool(page, COPY.platform.canvas.tools.items.delete.label);
        await getNode(page, 'Option A').click();
        await expect(getNodes(page)).toHaveCount(0);
        await expectSaved(page);
        await page.reload();
        await waitForCanvas(page);
      });

      test('THEN it stays gone', async ({ page }) => {
        await expect(getNodes(page)).toHaveCount(0);
      });
    });
  });

  test.describe('GIVEN a node that nothing leads to', () => {
    test.beforeEach(async ({ page, workspace, account }) => {
      const thread = await seedThread(workspace.id, 'Loose end', account.id, { question: 'Which option wins?' });
      await seedNodes(thread.id, account.id, [{ label: 'Lone claim', x: 460, y: 440 }]);
      await page.goto(`/platform/${workspace.id}/${thread.id}`);
      await waitForCanvas(page);
    });

    test.describe('WHEN the node is marked valid and then as the answer', () => {
      test.beforeEach(async ({ page }) => {
        await selectTool(page, COPY.platform.canvas.tools.items.validPath.label);
        await getNode(page, 'Lone claim').click();
        await selectTool(page, COPY.platform.canvas.tools.items.answer.label);
        await getNode(page, 'Lone claim').click();
      });

      test('THEN it shows as the answer and the discussion is resolved on both surfaces', async ({ page }) => {
        await expect(getNode(page, 'Lone claim')).toContainText(COPY.platform.canvas.node.answerBadge);
        await expect(page.getByText(COPY.platform.canvas.resolution.resolved, { exact: true })).toBeVisible();
        await expect(getNavItem(page, 'Loose end').getByLabel(COPY.platform.sidebar.resolved)).toBeVisible();
      });
    });

    test.describe('WHEN marking the answer valid is confirmed and the page is reloaded', () => {
      test.beforeEach(async ({ page }) => {
        await selectTool(page, COPY.platform.canvas.tools.items.answer.label);
        await getNode(page, 'Lone claim').click();
        await expect(page.getByText(COPY.platform.canvas.resolution.resolved, { exact: true })).toBeVisible();
        await selectTool(page, COPY.platform.canvas.tools.items.validPath.label);
        await getNode(page, 'Lone claim').click();
        await page
          .getByRole('alertdialog', { name: COPY.platform.canvas.answerChange.validTitle })
          .getByRole('button', { name: COPY.platform.canvas.context.markValid })
          .click();
        await expectSaved(page);
        await page.reload();
        await waitForCanvas(page);
      });

      test('THEN the node is valid, no longer the answer, and the discussion is open on both surfaces', async ({
        page,
      }) => {
        await expect(getNode(page, 'Lone claim')).toContainText(COPY.platform.canvas.node.validBadge);
        await expect(getNode(page, 'Lone claim')).not.toContainText(COPY.platform.canvas.node.answerBadge);
        await expect(page.getByText(COPY.platform.canvas.resolution.resolved, { exact: true })).toHaveCount(0);
        await expect(getNavItem(page, 'Loose end').getByLabel(COPY.platform.sidebar.resolved)).toHaveCount(0);
      });
    });

    test.describe('WHEN marking the answer invalid is confirmed and the page is reloaded', () => {
      test.beforeEach(async ({ page }) => {
        await selectTool(page, COPY.platform.canvas.tools.items.answer.label);
        await getNode(page, 'Lone claim').click();
        await expect(page.getByText(COPY.platform.canvas.resolution.resolved, { exact: true })).toBeVisible();
        await selectTool(page, COPY.platform.canvas.tools.items.invalidPath.label);
        await getNode(page, 'Lone claim').click();
        await page
          .getByRole('alertdialog', { name: COPY.platform.canvas.answerChange.invalidTitle })
          .getByRole('button', { name: COPY.platform.canvas.context.markInvalid })
          .click();
        await expectSaved(page);
        await page.reload();
        await waitForCanvas(page);
      });

      test('THEN the node is invalid, no longer the answer, and the discussion is open on both surfaces', async ({
        page,
      }) => {
        await expect(getNode(page, 'Lone claim')).toContainText(COPY.platform.canvas.node.invalidBadge);
        await expect(getNode(page, 'Lone claim')).not.toContainText(COPY.platform.canvas.node.answerBadge);
        await expect(page.getByText(COPY.platform.canvas.resolution.resolved, { exact: true })).toHaveCount(0);
        await expect(getNavItem(page, 'Loose end').getByLabel(COPY.platform.sidebar.resolved)).toHaveCount(0);
      });
    });

    test.describe('WHEN marking the answer invalid is confirmed, undone and the page is reloaded', () => {
      test.beforeEach(async ({ page }) => {
        await selectTool(page, COPY.platform.canvas.tools.items.validPath.label);
        await getNode(page, 'Lone claim').click();
        await selectTool(page, COPY.platform.canvas.tools.items.answer.label);
        await getNode(page, 'Lone claim').click();
        await selectTool(page, COPY.platform.canvas.tools.items.invalidPath.label);
        await getNode(page, 'Lone claim').click();
        await page
          .getByRole('alertdialog', { name: COPY.platform.canvas.answerChange.invalidTitle })
          .getByRole('button', { name: COPY.platform.canvas.context.markInvalid })
          .click();
        await expect(getNode(page, 'Lone claim')).toContainText(COPY.platform.canvas.node.invalidBadge);
        await selectTool(page, COPY.platform.canvas.tools.items.undo.label);
        await expect(getNode(page, 'Lone claim')).toContainText(COPY.platform.canvas.node.answerBadge);
        await expectSaved(page);
        await page.reload();
        await waitForCanvas(page);
      });

      test('THEN the node is the answer again and the discussion is resolved on both surfaces', async ({ page }) => {
        await expect(getNode(page, 'Lone claim')).toContainText(COPY.platform.canvas.node.answerBadge);
        await expect(getNode(page, 'Lone claim')).not.toContainText(COPY.platform.canvas.node.invalidBadge);
        await expect(page.getByText(COPY.platform.canvas.resolution.resolved, { exact: true })).toBeVisible();
        await expect(getNavItem(page, 'Loose end').getByLabel(COPY.platform.sidebar.resolved)).toBeVisible();
      });
    });

    test.describe('WHEN marking the answer invalid is cancelled', () => {
      test.beforeEach(async ({ page }) => {
        await selectTool(page, COPY.platform.canvas.tools.items.answer.label);
        await getNode(page, 'Lone claim').click();
        await selectTool(page, COPY.platform.canvas.tools.items.invalidPath.label);
        await getNode(page, 'Lone claim').click();
        await page
          .getByRole('alertdialog', { name: COPY.platform.canvas.answerChange.invalidTitle })
          .getByRole('button', { name: COPY.platform.canvas.answerChange.cancel })
          .click();
      });

      test('THEN the dialog closes and the node stays the answer of a resolved discussion', async ({ page }) => {
        await expect(page.getByRole('alertdialog')).toHaveCount(0);
        await expect(getNode(page, 'Lone claim')).toContainText(COPY.platform.canvas.node.answerBadge);
        await expect(page.getByText(COPY.platform.canvas.resolution.resolved, { exact: true })).toBeVisible();
      });
    });

    test.describe('WHEN the node is marked invalid, then as the answer, and the page is reloaded', () => {
      test.beforeEach(async ({ page }) => {
        await selectTool(page, COPY.platform.canvas.tools.items.invalidPath.label);
        await getNode(page, 'Lone claim').click();
        await expect(getNode(page, 'Lone claim')).toContainText(COPY.platform.canvas.node.invalidBadge);
        await selectTool(page, COPY.platform.canvas.tools.items.answer.label);
        await getNode(page, 'Lone claim').click();
        await expectSaved(page);
        await page.reload();
        await waitForCanvas(page);
      });

      test('THEN the invalid verdict is gone and the discussion is resolved on both surfaces', async ({ page }) => {
        await expect(getNode(page, 'Lone claim')).toContainText(COPY.platform.canvas.node.answerBadge);
        await expect(getNode(page, 'Lone claim')).not.toContainText(COPY.platform.canvas.node.invalidBadge);
        await expect(page.getByText(COPY.platform.canvas.resolution.resolved, { exact: true })).toBeVisible();
        await expect(getNavItem(page, 'Loose end').getByLabel(COPY.platform.sidebar.resolved)).toBeVisible();
      });
    });
  });
});
