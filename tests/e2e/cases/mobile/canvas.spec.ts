import type { Download, Locator } from '@playwright/test';

import type { IScreenPoint } from '@interfaces';

import {
  BAR_SCREENS,
  COPY,
  EMPTY_CANVAS_BOTTOM,
  EMPTY_CANVAS_EDGE,
  EMPTY_CANVAS_UNDER_QUESTION,
  EVEN_BAR_SPREAD,
  EXPORT_TIMEOUT_MS,
  IPHONE_TAG,
  LANDSCAPE_PHONE_SCREEN,
  MOBILE_CAUSE,
  MOBILE_EFFECT,
  MOBILE_QUESTION,
  MOBILE_TALL_NODE,
  PHONE_SCREEN,
  TABLET_SCREENS,
  TOOL_SHEET_GAP_PX,
  TOOL_SHEET_ITEMS,
} from '../../consts';
import { expect, test } from '../../fixtures';
import {
  canScrollSideways,
  countCoveredPoints,
  countRows,
  dragFinger,
  expectSaved,
  fillEditor,
  getCommentsSheet,
  getEdges,
  getNode,
  getNodes,
  getPane,
  getSelectedNodes,
  getToolbar,
  getToolbarButton,
  isCovering,
  isHintPainted,
  measureBarSpread,
  measureGap,
  openThread,
  openToolSheet,
  readBarPlaces,
  readClippedTexts,
  readPoint,
  readSmallFields,
  readSmallTargets,
  seedEdge,
  seedNodeComment,
  seedNodes,
  seedThread,
  tapPoint,
  tapSheetTool,
  tapTool,
  typeNodeText,
  waitForCanvas,
} from '../../utils';

test.describe('building a canvas by tapping', { tag: IPHONE_TAG }, () => {
  test.describe('GIVEN a canvas with only its question', () => {
    test.beforeEach(async ({ page, workspace, account }) => {
      const thread = await seedThread(workspace.id, 'Churn', account.id, { question: MOBILE_QUESTION });
      await openThread(page, workspace.id, thread.id);
    });

    test.describe('WHEN a node is added with a tap, its text is typed and the page is reloaded', () => {
      test.beforeEach(async ({ page }) => {
        await tapTool(page, COPY.platform.canvas.tools.items.addNode.label);
        await tapPoint(page, await readPoint(getPane(page), EMPTY_CANVAS_UNDER_QUESTION));
        await typeNodeText(page, MOBILE_CAUSE.label);
        await expectSaved(page);
        await page.reload();
        await waitForCanvas(page);
      });

      test('THEN the node is there with its text', async ({ page }) => {
        await expect(getNode(page, MOBILE_CAUSE.label)).toBeVisible();
      });
    });
  });

  test.describe('GIVEN a canvas with two separate nodes', () => {
    test.beforeEach(async ({ page, workspace, account }) => {
      const thread = await seedThread(workspace.id, 'Churn', account.id, { question: MOBILE_QUESTION });
      await seedNodes(thread.id, account.id, [MOBILE_CAUSE, MOBILE_EFFECT]);
      await openThread(page, workspace.id, thread.id);
    });

    test.describe('WHEN one node and then the other are tapped with Connect and the page is reloaded', () => {
      test.beforeEach(async ({ page }) => {
        await tapTool(page, COPY.platform.canvas.tools.items.connect.label);
        await getNode(page, MOBILE_CAUSE.label).tap();
        await getNode(page, MOBILE_EFFECT.label).tap();
        await expect(getEdges(page)).toHaveCount(1);
        await expectSaved(page);
        await page.reload();
        await waitForCanvas(page);
      });

      test('THEN the two nodes stay connected', async ({ page }) => {
        await expect(getEdges(page)).toHaveCount(1);
      });
    });

    test.describe('WHEN a node is tapped', () => {
      test.beforeEach(async ({ page }) => {
        await getNode(page, MOBILE_CAUSE.label).tap();
      });

      test('THEN it is the selected node and its actions show above the tools', async ({ page }) => {
        await expect(getSelectedNodes(page)).toHaveText(new RegExp(MOBILE_CAUSE.label));
        await expect(getToolbar(page).getByRole('button', { name: COPY.platform.canvas.context.edit })).toBeVisible();
        await expect.poll(() => readClippedTexts(getToolbar(page))).toEqual([]);
        await expect.poll(() => readSmallTargets(getToolbar(page))).toEqual([]);
      });
    });

    test.describe('WHEN a node is tapped and then Connect is picked', () => {
      let placesAtRest: IScreenPoint[];
      let placesWithActions: IScreenPoint[];
      let placesWithTool: IScreenPoint[];

      test.beforeEach(async ({ page }) => {
        const { bar, context, tools } = COPY.platform.canvas;
        placesAtRest = await readBarPlaces(page);
        await getNode(page, MOBILE_CAUSE.label).tap();
        await expect(getToolbarButton(page, context.edit)).toBeVisible();
        placesWithActions = await readBarPlaces(page);
        await tapTool(page, tools.items.connect.label);
        await expect(getToolbarButton(page, bar.leaveTool)).toBeVisible();
        placesWithTool = await readBarPlaces(page);
      });

      test('THEN the buttons of the bar never move', () => {
        expect(placesWithActions).toEqual(placesAtRest);
        expect(placesWithTool).toEqual(placesAtRest);
      });
    });

    test.describe('WHEN a node is marked valid from its actions', () => {
      test.beforeEach(async ({ page }) => {
        await getNode(page, MOBILE_CAUSE.label).tap();
        await tapTool(page, COPY.platform.canvas.context.markValid);
      });

      test('THEN it carries the verdict', async ({ page }) => {
        await expect(getNode(page, MOBILE_CAUSE.label)).toContainText(COPY.platform.canvas.node.validBadge);
      });
    });

    test.describe('WHEN a connection is started from the actions of a node and the other node is tapped', () => {
      test.beforeEach(async ({ page }) => {
        await getNode(page, MOBILE_CAUSE.label).tap();
        await tapTool(page, COPY.platform.canvas.tools.items.connect.label);
        await getNode(page, MOBILE_EFFECT.label).tap();
      });

      test('THEN the two nodes are connected', async ({ page }) => {
        await expect(getEdges(page)).toHaveCount(1);
      });
    });

    test.describe('WHEN a node is selected and the empty canvas is tapped', () => {
      test.beforeEach(async ({ page }) => {
        await getNode(page, MOBILE_CAUSE.label).tap();
        await expect(getSelectedNodes(page)).toHaveCount(1);
        await tapPoint(page, await readPoint(getPane(page), EMPTY_CANVAS_EDGE));
      });

      test('THEN no node is selected', async ({ page }) => {
        await expect(getSelectedNodes(page)).toHaveCount(0);
      });
    });

    test.describe('WHEN a node is tapped with Delete', () => {
      test.beforeEach(async ({ page }) => {
        await tapSheetTool(page, COPY.platform.canvas.tools.items.delete.label);
        await getNode(page, MOBILE_CAUSE.label).tap();
      });

      test('THEN only that node is gone', async ({ page }) => {
        await expect(getNode(page, MOBILE_CAUSE.label)).toHaveCount(0);
        await expect(getNode(page, MOBILE_EFFECT.label)).toBeVisible();
      });
    });
  });

  test.describe('GIVEN a canvas with two connected nodes', () => {
    test.beforeEach(async ({ page, workspace, account }) => {
      const thread = await seedThread(workspace.id, 'Churn', account.id, { question: MOBILE_QUESTION });
      const [causeId = '', effectId = ''] = await seedNodes(thread.id, account.id, [MOBILE_CAUSE, MOBILE_EFFECT]);
      await seedEdge(thread.id, causeId, effectId);
      await openThread(page, workspace.id, thread.id);
      await expect(getEdges(page)).toHaveCount(1);
    });

    test.describe('WHEN the connection is tapped with Delete', () => {
      test.beforeEach(async ({ page }) => {
        await tapSheetTool(page, COPY.platform.canvas.tools.items.delete.label);
        await tapPoint(page, await readPoint(getEdges(page)));
      });

      test('THEN the connection is gone and both nodes stay', async ({ page }) => {
        await expect(getEdges(page)).toHaveCount(0);
        await expect(getNode(page, MOBILE_CAUSE.label)).toBeVisible();
        await expect(getNode(page, MOBILE_EFFECT.label)).toBeVisible();
      });
    });
  });
});

BAR_SCREENS.forEach(({ name, viewport }) => {
  test.describe(`the tools on ${name}`, { tag: viewport === PHONE_SCREEN ? IPHONE_TAG : [] }, () => {
    test.use({ viewport });

    test.describe('GIVEN a canvas with only its question', () => {
      let sheet: Locator;

      test.beforeEach(async ({ page, workspace, account }) => {
        const thread = await seedThread(workspace.id, 'Churn', account.id, { question: MOBILE_QUESTION });
        await openThread(page, workspace.id, thread.id);
      });

      test.describe('WHEN nothing has been tapped yet', () => {
        test('THEN the buttons of the bar share its whole length', async ({ page }) => {
          await expect.poll(() => measureBarSpread(page)).toBeGreaterThan(EVEN_BAR_SPREAD);
        });
      });

      test.describe('WHEN the tools open', () => {
        test.beforeEach(async ({ page }) => {
          sheet = await openToolSheet(page);
        });

        test('THEN all of them show at once and can be used with a finger', async () => {
          await expect(sheet.getByRole('menuitem')).toHaveCount(TOOL_SHEET_ITEMS);
          await expect(sheet).toBeInViewport({ ratio: 1 });
          await expect.poll(() => countCoveredPoints(sheet)).toBe(0);
          await expect.poll(() => readClippedTexts(sheet)).toEqual([]);
          await expect.poll(() => readSmallTargets(sheet)).toEqual([]);
        });

        test('THEN they stand next to the button that opened them', async ({ page }) => {
          const toolsButton = getToolbarButton(page, COPY.platform.canvas.bar.tools);

          expect(await measureGap(sheet, toolsButton)).toBeLessThan(TOOL_SHEET_GAP_PX);
        });
      });

      test.describe('WHEN the export is chosen', () => {
        test.beforeEach(async ({ page }) => {
          sheet = await openToolSheet(page);
          await sheet.getByRole('menuitem', { name: COPY.platform.canvas.export.label }).tap();
        });

        test('THEN its formats show in the same place', async () => {
          await expect(sheet.getByRole('menuitem', { name: 'PNG' })).toBeVisible();
          await expect(sheet).toBeInViewport({ ratio: 1 });
          await expect.poll(() => countCoveredPoints(sheet)).toBe(0);
          await expect.poll(() => readSmallTargets(sheet)).toEqual([]);
        });
      });

      test.describe('WHEN the canvas is exported', () => {
        let download: Download;

        test.beforeEach(async ({ page }) => {
          sheet = await openToolSheet(page);
          await sheet.getByRole('menuitem', { name: COPY.platform.canvas.export.label }).tap();
          [download] = await Promise.all([
            page.waitForEvent('download', { timeout: EXPORT_TIMEOUT_MS }),
            sheet.getByRole('menuitem', { name: 'PNG' }).tap(),
          ]);
        });

        test('THEN the picture downloads and the sheet closes', async () => {
          expect(download.suggestedFilename()).toMatch(/\.png$/);
          await expect(sheet).toHaveCount(0);
        });
      });
    });
  });
});

TABLET_SCREENS.forEach(({ name, viewport }) => {
  test.describe(`the tools on ${name}`, () => {
    test.use({ viewport });

    test.describe('GIVEN a canvas with only its question', () => {
      test.beforeEach(async ({ page, workspace, account }) => {
        const thread = await seedThread(workspace.id, 'Churn', account.id, { question: MOBILE_QUESTION });
        await openThread(page, workspace.id, thread.id);
      });

      test.describe('WHEN a finger draws the tools up', () => {
        const { addNode, crossReference } = COPY.platform.canvas.tools.items;

        test.beforeEach(async ({ page }) => {
          const from = await readPoint(getToolbarButton(page, addNode.label));
          await dragFinger(page, from, { x: from.x, y: 0 });
        });

        test('THEN they stand in one column down to the last of them', async ({ page }) => {
          const tools = getToolbar(page).getByRole('button');

          await expect(getToolbarButton(page, crossReference.label)).toBeInViewport({ ratio: 1 });
          expect(await countRows(tools)).toBe(await tools.count());
        });
      });
    });
  });
});

TABLET_SCREENS.forEach(({ name, viewport }) => {
  test.describe(`comments on ${name}`, () => {
    test.use({ viewport });

    test.describe('GIVEN a node with a comment', () => {
      test.beforeEach(async ({ page, workspace, account }) => {
        const thread = await seedThread(workspace.id, 'Churn', account.id, { question: MOBILE_QUESTION });
        const [causeId = ''] = await seedNodes(thread.id, account.id, [MOBILE_CAUSE]);
        await seedNodeComment(causeId, account.id, 'Measure it first.');
        await openThread(page, workspace.id, thread.id);
      });

      test.describe('WHEN its comments open', () => {
        test.beforeEach(async ({ page }) => {
          await getNode(page, MOBILE_CAUSE.label)
            .getByRole('button', { name: COPY.platform.canvas.node.viewComments })
            .tap();
          await expect(getCommentsSheet(page)).toContainText('Measure it first.');
        });

        test('THEN they stand beside the node and can be used with a finger', async ({ page }) => {
          await expect(getCommentsSheet(page)).toBeInViewport({ ratio: 1 });
          await expect(getNode(page, MOBILE_CAUSE.label)).toBeInViewport({ ratio: 1 });
          await expect.poll(() => isCovering(getCommentsSheet(page), getNode(page, MOBILE_CAUSE.label))).toBe(false);
          await expect.poll(() => readSmallTargets(getCommentsSheet(page))).toEqual([]);
          await expect.poll(() => readSmallFields(getCommentsSheet(page))).toEqual([]);
        });
      });
    });
  });
});

test.describe('comments in the bottom sheet', { tag: IPHONE_TAG }, () => {
  test.describe('GIVEN a node without comments', () => {
    test.beforeEach(async ({ page, workspace, account }) => {
      const thread = await seedThread(workspace.id, 'Churn', account.id, { question: MOBILE_QUESTION });
      await seedNodes(thread.id, account.id, [MOBILE_CAUSE]);
      await openThread(page, workspace.id, thread.id);
      await getNode(page, MOBILE_CAUSE.label).getByRole('button', { name: COPY.platform.canvas.node.addComment }).tap();
    });

    test.describe('WHEN nothing has been typed yet', () => {
      test('THEN the field shows its hint', async ({ page }) => {
        const field = getCommentsSheet(page).getByRole('textbox', {
          name: COPY.platform.canvas.node.addCommentPlaceholder,
        });

        await expect.poll(() => isHintPainted(field)).toBe(true);
      });
    });

    test.describe('WHEN a comment is sent from the sheet', () => {
      test.beforeEach(async ({ page }) => {
        const sheet = getCommentsSheet(page);
        await sheet
          .getByRole('textbox', { name: COPY.platform.canvas.node.addCommentPlaceholder })
          .fill('Which step takes so long?');
        await sheet.getByRole('button', { name: COPY.platform.canvas.node.sendComment }).tap();
      });

      test('THEN the sheet shows it', async ({ page }) => {
        await expect(getCommentsSheet(page).getByRole('article')).toContainText('Which step takes so long?');
      });
    });
  });

  test.describe('GIVEN the open sheet of a node with an own comment', () => {
    test.beforeEach(async ({ page, workspace, account }) => {
      const thread = await seedThread(workspace.id, 'Churn', account.id, { question: MOBILE_QUESTION });
      const [causeId = ''] = await seedNodes(thread.id, account.id, [MOBILE_CAUSE]);
      await seedNodeComment(causeId, account.id, 'Measure it first.');
      await openThread(page, workspace.id, thread.id);
      await getNode(page, MOBILE_CAUSE.label)
        .getByRole('button', { name: COPY.platform.canvas.node.viewComments })
        .tap();
      await expect(getCommentsSheet(page)).toContainText('Measure it first.');
    });

    test.describe('WHEN nothing in the sheet has been tapped yet', () => {
      test('THEN it fits the screen and can be used with a finger', async ({ page }) => {
        await expect(getCommentsSheet(page)).toBeInViewport({ ratio: 1 });
        await expect.poll(() => canScrollSideways(page.locator('html'))).toBe(false);
        await expect.poll(() => readSmallTargets(getCommentsSheet(page))).toEqual([]);
        await expect.poll(() => readSmallFields(getCommentsSheet(page))).toEqual([]);
      });
    });

    test.describe('WHEN the comment is rewritten', () => {
      test.beforeEach(async ({ page }) => {
        const sheet = getCommentsSheet(page);
        await sheet.getByRole('button', { name: COPY.platform.canvas.comments.editAriaLabel }).tap();
        await fillEditor(
          sheet.getByRole('textbox', { name: COPY.platform.canvas.comments.editorAriaLabel }),
          'Measure it twice.',
        );
        await sheet.getByRole('button', { name: COPY.platform.canvas.comments.saveEdit }).tap();
      });

      test('THEN the sheet shows the new text', async ({ page }) => {
        await expect(getCommentsSheet(page).getByRole('article')).toContainText('Measure it twice.');
        await expect(getCommentsSheet(page)).not.toContainText('Measure it first.');
      });
    });

    test.describe('WHEN the comment is deleted', () => {
      test.beforeEach(async ({ page }) => {
        await getCommentsSheet(page).getByRole('button', { name: COPY.platform.canvas.comments.deleteAriaLabel }).tap();
      });

      test('THEN the sheet has no comments left', async ({ page }) => {
        await expect(getCommentsSheet(page)).toContainText(COPY.platform.canvas.node.noComments);
      });
    });

    test.describe('WHEN the sheet is closed', () => {
      test.beforeEach(async ({ page }) => {
        await getCommentsSheet(page).getByRole('button', { name: COPY.platform.canvas.node.closeComments }).tap();
      });

      test('THEN the canvas is free again', async ({ page }) => {
        await expect(getCommentsSheet(page)).toHaveCount(0);
      });
    });
  });
});

test.describe('the canvas of a phone on its side', () => {
  test.use({ viewport: LANDSCAPE_PHONE_SCREEN });

  test.describe('GIVEN a node that ends past the edge of the screen', () => {
    test.describe('WHEN its thread opens', () => {
      test.beforeEach(async ({ page, workspace, account }) => {
        const thread = await seedThread(workspace.id, 'Churn', account.id, { question: MOBILE_QUESTION });
        await seedNodes(thread.id, account.id, [MOBILE_CAUSE]);
        await openThread(page, workspace.id, thread.id);
      });

      test('THEN the whole node is in view', async ({ page }) => {
        await expect(getNode(page, MOBILE_CAUSE.label)).toBeInViewport({ ratio: 1 });
      });
    });
  });

  test.describe('GIVEN the open text of a node taller than the screen', () => {
    test.beforeEach(async ({ page, workspace, account }) => {
      const thread = await seedThread(workspace.id, 'Churn', account.id, { question: MOBILE_QUESTION });
      await seedNodes(thread.id, account.id, [MOBILE_TALL_NODE]);
      await openThread(page, workspace.id, thread.id);
      await getNodes(page).tap();
      await tapTool(page, COPY.platform.canvas.context.edit);
    });

    test.describe('WHEN all of it is selected', () => {
      test.beforeEach(async ({ page }) => {
        await getNodes(page).getByRole('textbox').press('ControlOrMeta+a');
      });

      test('THEN the tools that format it stay on the screen', async ({ page }) => {
        const toolbar = page.getByRole('toolbar', { name: COPY.platform.canvas.formatting.toolbar });

        await expect(toolbar).toBeInViewport({ ratio: 1 });
      });
    });
  });
});

test.describe('adding a node close to the edge of the canvas', () => {
  test.describe('GIVEN a canvas with only its question', () => {
    test.beforeEach(async ({ page, workspace, account }) => {
      const thread = await seedThread(workspace.id, 'Churn', account.id, { question: MOBILE_QUESTION });
      await openThread(page, workspace.id, thread.id);
    });

    test.describe('WHEN a node is added with a tap right above the tools', () => {
      test.beforeEach(async ({ page }) => {
        await tapTool(page, COPY.platform.canvas.tools.items.addNode.label);
        await tapPoint(page, await readPoint(getPane(page), EMPTY_CANVAS_BOTTOM));
        await expect(getNodes(page).getByRole('textbox')).toBeFocused();
      });

      test('THEN the buttons that save and cancel its text are within reach', async ({ page }) => {
        const { saveEdit, cancelEdit } = COPY.platform.canvas.comments;

        await expect.poll(() => countCoveredPoints(getNodes(page).getByRole('button', { name: saveEdit }))).toBe(0);
        await expect.poll(() => countCoveredPoints(getNodes(page).getByRole('button', { name: cancelEdit }))).toBe(0);
      });
    });

    test.describe('WHEN the text of a node added right above the tools is saved', () => {
      test.beforeEach(async ({ page }) => {
        await tapTool(page, COPY.platform.canvas.tools.items.addNode.label);
        await tapPoint(page, await readPoint(getPane(page), EMPTY_CANVAS_BOTTOM));
        await expect(getNodes(page).getByRole('textbox')).toBeFocused();
        await page.keyboard.insertText(MOBILE_CAUSE.label);
        await getNodes(page).getByRole('button', { name: COPY.platform.canvas.comments.saveEdit }).tap();
      });

      test('THEN the node stays in sight', async ({ page }) => {
        await expect(getNodes(page).getByRole('textbox')).toHaveCount(0);
        await expect.poll(() => countCoveredPoints(getNodes(page))).toBe(0);
      });
    });
  });
});
