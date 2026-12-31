import { COPY, LONG_FINDINGS } from '../../consts';
import { expect, test } from '../../fixtures';
import {
  addNodeAt,
  editQuestion,
  expectSaved,
  getEdges,
  getNode,
  getNodes,
  getQuestionNode,
  openEdgeMenu,
  openNodeMenu,
  openPaneMenu,
  renameNode,
  seedEdge,
  seedNodes,
  seedThread,
  selectTool,
  waitForCanvas,
} from '../../utils';

test.describe('central question', () => {
  test.describe('GIVEN a thread that already carries a question', () => {
    test.beforeEach(async ({ page, workspace, account }) => {
      const thread = await seedThread(workspace.id, 'Question draft', account.id, { question: 'Old question?' });
      await page.goto(`/platform/${workspace.id}/${thread.id}`);
      await waitForCanvas(page);
    });

    test.describe('WHEN the question is rewritten on the central node and the page is reloaded', () => {
      test.beforeEach(async ({ page }) => {
        await editQuestion(page, 'Do we ship the beta in March?');
        await expectSaved(page);
        await page.reload();
        await waitForCanvas(page);
      });

      test('THEN the node keeps the new question', async ({ page }) => {
        await expect(getQuestionNode(page)).toContainText('Do we ship the beta in March?');
      });
    });
  });
});

test.describe('node building', () => {
  test.describe('GIVEN a thread canvas with only its question', () => {
    test.beforeEach(async ({ page, workspace, account }) => {
      const thread = await seedThread(workspace.id, 'Build', account.id, { question: 'Where do we start?' });
      await page.goto(`/platform/${workspace.id}/${thread.id}`);
      await waitForCanvas(page);
    });

    test.describe('WHEN a node is dropped and renamed and the page is reloaded', () => {
      test.beforeEach(async ({ page }) => {
        await addNodeAt(page, 480, 480);
        await expect(getNodes(page)).toHaveCount(1);
        await renameNode(page, getNodes(page).first(), 'Hire a designer');
        await expectSaved(page);
        await page.reload();
        await waitForCanvas(page);
      });

      test('THEN the renamed node is still there', async ({ page }) => {
        await expect(getNode(page, 'Hire a designer')).toBeVisible();
      });
    });

    test.describe('WHEN a dropped node is undone', () => {
      test.beforeEach(async ({ page }) => {
        await addNodeAt(page, 480, 480);
        await expect(getNodes(page)).toHaveCount(1);
        await selectTool(page, COPY.platform.canvas.tools.items.undo.label);
      });

      test('THEN the canvas is back to the question alone', async ({ page }) => {
        await expect(getNodes(page)).toHaveCount(0);
        await expect(getQuestionNode(page)).toBeVisible();
      });
    });

    test.describe('WHEN an undone node is redone and the page is reloaded', () => {
      test.beforeEach(async ({ page }) => {
        await addNodeAt(page, 480, 480);
        await expect(getNodes(page)).toHaveCount(1);
        await selectTool(page, COPY.platform.canvas.tools.items.undo.label);
        await expect(getNodes(page)).toHaveCount(0);
        await selectTool(page, COPY.platform.canvas.tools.items.redo.label);
        await expect(getNodes(page)).toHaveCount(1);
        await expectSaved(page);
        await page.reload();
        await waitForCanvas(page);
      });

      test('THEN the node is back', async ({ page }) => {
        await expect(getNodes(page)).toHaveCount(1);
      });
    });

    test.describe('WHEN a node is added from the pane context menu and the page is reloaded', () => {
      test.beforeEach(async ({ page }) => {
        const menu = await openPaneMenu(page, { x: 300, y: 620 });
        await menu.getByRole('menuitem', { name: COPY.platform.canvas.context.addNode }).click();
        await expect(getNodes(page)).toHaveCount(1);
        await expectSaved(page);
        await page.reload();
        await waitForCanvas(page);
      });

      test('THEN the node is still there', async ({ page }) => {
        await expect(getNodes(page)).toHaveCount(1);
      });
    });
  });
});

test.describe('node reading', () => {
  test.describe('GIVEN a canvas holding a node with a long text', () => {
    test.beforeEach(async ({ page, workspace, account }) => {
      const thread = await seedThread(workspace.id, 'Findings', account.id, { question: 'What did we learn?' });
      await seedNodes(thread.id, account.id, [{ ...LONG_FINDINGS, y: 260 }]);
      await page.goto(`/platform/${workspace.id}/${thread.id}`);
      await waitForCanvas(page);
    });

    test.describe('WHEN two quick presses ask for the rest of the text', () => {
      test.beforeEach(async ({ page }) => {
        await getNodes(page).getByRole('button', { name: COPY.platform.canvas.node.showMore }).dblclick();
      });

      test('THEN the text opens for reading and not for editing', async ({ page }) => {
        await expect(getNodes(page).getByRole('listitem').last()).toBeInViewport();
        await expect(getNodes(page).getByRole('textbox')).toHaveCount(0);
      });
    });
  });
});

test.describe('node wiring', () => {
  test.describe('GIVEN a canvas with two unconnected nodes', () => {
    test.beforeEach(async ({ page, workspace, account }) => {
      const thread = await seedThread(workspace.id, 'Wiring', account.id, { question: 'How does it connect?' });
      await seedNodes(thread.id, account.id, [
        { label: 'Cause', x: 380, y: 420 },
        { label: 'Effect', x: 800, y: 420 },
      ]);
      await page.goto(`/platform/${workspace.id}/${thread.id}`);
      await waitForCanvas(page);
      await expect(getEdges(page)).toHaveCount(0);
    });

    test.describe('WHEN the connect tool links them and the page is reloaded', () => {
      test.beforeEach(async ({ page }) => {
        await selectTool(page, COPY.platform.canvas.tools.items.connect.label);
        await getNode(page, 'Cause').click();
        await getNode(page, 'Effect').click();
        await expect(getEdges(page)).toHaveCount(1);
        await expectSaved(page);
        await page.reload();
        await waitForCanvas(page);
      });

      test('THEN the edge is still there', async ({ page }) => {
        await expect(getEdges(page)).toHaveCount(1);
      });
    });

    test.describe('WHEN the objection mode links them both ways and the page is reloaded', () => {
      test.beforeEach(async ({ page }) => {
        await selectTool(page, COPY.platform.canvas.tools.items.connect.label);
        await getNode(page, 'Cause').click();
        await getNode(page, 'Effect').click();
        await selectTool(page, COPY.platform.canvas.tools.items.connectObjection.label);
        await getNode(page, 'Effect').click();
        await getNode(page, 'Cause').click();
        await expect(getEdges(page)).toHaveCount(2);
        await expectSaved(page);
        await page.reload();
        await waitForCanvas(page);
      });

      test('THEN the ordinary line and the labelled objection are still two separate lines', async ({ page }) => {
        await expect(getEdges(page)).toHaveCount(2);
        await expect(page.locator('[data-kind="objection"]')).toHaveCount(1);
        await expect(page.getByText(COPY.platform.canvas.edge.objection, { exact: true })).toBeVisible();
      });
    });

    test.describe('WHEN an objection is drawn, undone, redone and the page is reloaded', () => {
      test.beforeEach(async ({ page }) => {
        await selectTool(page, COPY.platform.canvas.tools.items.connectObjection.label);
        await getNode(page, 'Effect').click();
        await getNode(page, 'Cause').click();
        await expect(page.locator('[data-kind="objection"]')).toHaveCount(1);
        await selectTool(page, COPY.platform.canvas.tools.items.undo.label);
        await expect(getEdges(page)).toHaveCount(0);
        await selectTool(page, COPY.platform.canvas.tools.items.redo.label);
        await expect(getEdges(page)).toHaveCount(1);
        await expectSaved(page);
        await page.reload();
        await waitForCanvas(page);
      });

      test('THEN the objection is back as an objection', async ({ page }) => {
        await expect(page.locator('[data-kind="objection"]')).toHaveCount(1);
      });
    });
  });

  test.describe('GIVEN a canvas with two connected nodes', () => {
    test.beforeEach(async ({ page, workspace, account }) => {
      const thread = await seedThread(workspace.id, 'Unwiring', account.id, { question: 'What disconnects?' });
      const [causeId, effectId] = await seedNodes(thread.id, account.id, [
        { label: 'Cause', x: 380, y: 420 },
        { label: 'Effect', x: 800, y: 420 },
      ]);
      await seedEdge(thread.id, causeId ?? '', effectId ?? '');
      await page.goto(`/platform/${workspace.id}/${thread.id}`);
      await waitForCanvas(page);
      await expect(getEdges(page)).toHaveCount(1);
    });

    test.describe('WHEN the edge is deleted from its context menu and the page is reloaded', () => {
      test.beforeEach(async ({ page }) => {
        const menu = await openEdgeMenu(page);
        await menu.getByRole('menuitem', { name: COPY.platform.canvas.context.deleteEdge }).click();
        await expect(getEdges(page)).toHaveCount(0);
        await expectSaved(page);
        await page.reload();
        await waitForCanvas(page);
      });

      test('THEN both nodes stay unconnected', async ({ page }) => {
        await expect(getEdges(page)).toHaveCount(0);
        await expect(getNodes(page)).toHaveCount(2);
      });
    });
  });
});

test.describe('node dragging', () => {
  test.describe('GIVEN a canvas holding a draggable node', () => {
    test.beforeEach(async ({ page, workspace, account }) => {
      const thread = await seedThread(workspace.id, 'Dragging', account.id, { question: 'Where does it land?' });
      await seedNodes(thread.id, account.id, [{ label: 'Wanderer', x: 460, y: 440 }]);
      await page.goto(`/platform/${workspace.id}/${thread.id}`);
      await waitForCanvas(page);
      await selectTool(page, COPY.platform.canvas.tools.items.select.label);
    });

    test.describe('WHEN the node is dragged to a new spot and the page is reloaded', () => {
      let draggedBox: { x: number; y: number };

      test.beforeEach(async ({ page }) => {
        const node = getNode(page, 'Wanderer');
        const box = (await node.boundingBox())!;

        await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
        await page.mouse.down();
        await page.mouse.move(box.x + box.width / 2 + 220, box.y + box.height / 2 - 120, { steps: 12 });
        await page.mouse.up();
        await expectSaved(page);

        const landed = (await node.boundingBox())!;
        draggedBox = { x: landed.x, y: landed.y };
        await page.reload();
        await waitForCanvas(page);
      });

      test('THEN the node keeps its new position', async ({ page }) => {
        const box = (await getNode(page, 'Wanderer').boundingBox())!;

        expect(Math.abs(box.x - draggedBox.x)).toBeLessThan(2);
        expect(Math.abs(box.y - draggedBox.y)).toBeLessThan(2);
      });
    });
  });
});

test.describe('node context menu', () => {
  test.describe('GIVEN a canvas holding a single node', () => {
    test.beforeEach(async ({ page, workspace, account }) => {
      const thread = await seedThread(workspace.id, 'Context', account.id, { question: 'What else?' });
      await seedNodes(thread.id, account.id, [{ label: 'Original idea', x: 460, y: 440 }]);
      await page.goto(`/platform/${workspace.id}/${thread.id}`);
      await waitForCanvas(page);
    });

    test.describe('WHEN the node is duplicated from its context menu and the page is reloaded', () => {
      test.beforeEach(async ({ page }) => {
        const menu = await openNodeMenu(page, getNode(page, 'Original idea'));
        await menu.getByRole('menuitem', { name: COPY.platform.canvas.context.duplicate }).click();
        await expectSaved(page);
        await page.reload();
        await waitForCanvas(page);
      });

      test('THEN both copies are still there', async ({ page }) => {
        await expect(getNode(page, 'Original idea')).toHaveCount(2);
      });
    });

    test.describe('WHEN the context menu opens on a node nothing leads to', () => {
      test.beforeEach(async ({ page }) => {
        await openNodeMenu(page, getNode(page, 'Original idea'));
      });

      test('THEN marking the node valid is available without conditions', async ({ page }) => {
        const menu = page.getByRole('menu', { name: COPY.platform.canvas.context.ariaLabel });
        const markValid = menu.getByRole('menuitem', { name: new RegExp(COPY.platform.canvas.context.markValid) });

        await expect(markValid).toBeEnabled();
        await expect(markValid).toHaveAttribute('aria-disabled', 'false');
      });
    });
  });
});
