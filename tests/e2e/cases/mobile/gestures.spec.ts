import type { Locator } from '@playwright/test';

import type { IScreenPoint } from '@interfaces';

import {
  COPY,
  EMPTY_CANVAS_BOTTOM,
  EMPTY_CANVAS_EDGE,
  FINGER_REST_MS,
  FINGER_TRAVEL_PX,
  HALF_ZOOM,
  MOBILE_CAUSE,
  MOBILE_EFFECT,
  MOBILE_QUESTION,
  PINCH_END_GAP_PX,
  PINCH_START_GAP_PX,
} from '../../consts';
import { expect, test as base } from '../../fixtures';
import {
  deleteAccount,
  dragFinger,
  dragRestedFinger,
  getEdges,
  getNode,
  getPane,
  getQuestionNode,
  getSelectedNodes,
  holdForMenu,
  measureDistance,
  openThread,
  readCanvasZoom,
  readPoint,
  readSmallTargets,
  seedAccount,
  seedDefaultZoom,
  seedEdge,
  seedMember,
  seedNodes,
  seedThread,
  seedWorkspace,
  spreadFingers,
  typeNodeText,
  uniqueLabel,
  waitForCanvas,
} from '../../utils';

const test = base.extend<{ sharedThreadPath: string }>({
  sharedThreadPath: async ({ account }, use) => {
    const host = await seedAccount(uniqueLabel('mhost'));
    const workspace = await seedWorkspace(host.id, 'Shared workspace');
    await seedMember(workspace.id, account.id, 'viewer');
    const thread = await seedThread(workspace.id, 'Churn', host.id, { question: MOBILE_QUESTION });

    await use(`/platform/${workspace.id}/${thread.id}`);

    await deleteAccount(host.id);
  },
});

test.describe('moving around the canvas with fingers', () => {
  test.describe('GIVEN a canvas with only its question', () => {
    test.beforeEach(async ({ page, workspace, account }) => {
      const thread = await seedThread(workspace.id, 'Churn', account.id, { question: MOBILE_QUESTION });
      await openThread(page, workspace.id, thread.id);
    });

    test.describe('WHEN two fingers spread apart', () => {
      let zoomBefore: number;

      test.beforeEach(async ({ page }) => {
        zoomBefore = await readCanvasZoom(page);
        await spreadFingers(
          page,
          await readPoint(getPane(page), EMPTY_CANVAS_BOTTOM),
          PINCH_START_GAP_PX,
          PINCH_END_GAP_PX,
        );
      });

      test('THEN the canvas zooms in', async ({ page }) => {
        await expect.poll(() => readCanvasZoom(page)).toBeGreaterThan(zoomBefore);
      });
    });
  });

  test.describe('GIVEN a canvas with two connected nodes', () => {
    let questionBefore: IScreenPoint;
    let causeBefore: IScreenPoint;

    test.beforeEach(async ({ page, workspace, account }) => {
      const thread = await seedThread(workspace.id, 'Churn', account.id, { question: MOBILE_QUESTION });
      const [causeId = '', effectId = ''] = await seedNodes(thread.id, account.id, [MOBILE_CAUSE, MOBILE_EFFECT]);
      await seedEdge(thread.id, causeId, effectId);
      await openThread(page, workspace.id, thread.id);
      await expect(getEdges(page)).toHaveCount(1);
      [questionBefore, causeBefore] = await Promise.all([
        readPoint(getQuestionNode(page)),
        readPoint(getNode(page, MOBILE_CAUSE.label)),
      ]);
    });

    test.describe('WHEN one finger is drawn across the empty canvas', () => {
      test.beforeEach(async ({ page }) => {
        const from = await readPoint(getPane(page), EMPTY_CANVAS_EDGE);
        await dragFinger(page, from, { x: from.x, y: from.y + FINGER_TRAVEL_PX });
      });

      test('THEN everything on the canvas moves along', async ({ page }) => {
        await expect
          .poll(async () => measureDistance(questionBefore, await readPoint(getQuestionNode(page))))
          .toBeGreaterThan(FINGER_TRAVEL_PX / 2);
        await expect
          .poll(async () => measureDistance(causeBefore, await readPoint(getNode(page, MOBILE_CAUSE.label))))
          .toBeGreaterThan(FINGER_TRAVEL_PX / 2);
      });
    });

    test.describe('WHEN a node is dragged with a finger', () => {
      test.beforeEach(async ({ page }) => {
        await dragFinger(page, causeBefore, { x: causeBefore.x + FINGER_TRAVEL_PX, y: causeBefore.y });
      });

      test('THEN only that node moves', async ({ page }) => {
        await expect
          .poll(async () => measureDistance(causeBefore, await readPoint(getNode(page, MOBILE_CAUSE.label))))
          .toBeGreaterThan(FINGER_TRAVEL_PX / 2);
        await expect
          .poll(async () => measureDistance(questionBefore, await readPoint(getQuestionNode(page))))
          .toBeLessThan(1);
      });
    });

    test.describe('WHEN a finger rests on a node', () => {
      let menu: Locator;

      test.beforeEach(async ({ page }) => {
        menu = await holdForMenu(page, getNode(page, MOBILE_CAUSE.label));
      });

      test('THEN its menu stays open, fits the screen and can be used with a finger', async () => {
        await expect(menu).toBeInViewport({ ratio: 1 });
        await expect.poll(() => readSmallTargets(menu)).toEqual([]);
      });
    });

    test.describe('WHEN Edit is chosen after resting on a node and a new text is typed', () => {
      test.beforeEach(async ({ page }) => {
        const menu = await holdForMenu(page, getNode(page, MOBILE_CAUSE.label));
        await menu.getByRole('menuitem', { name: COPY.platform.canvas.context.edit, exact: true }).tap();
        await typeNodeText(page, 'Confusing first run');
      });

      test('THEN the node carries the new text', async ({ page }) => {
        await expect(getNode(page, 'Confusing first run')).toBeVisible();
        await expect(getNode(page, MOBILE_CAUSE.label)).toHaveCount(0);
      });
    });

    test.describe('WHEN Delete is chosen after resting on a node', () => {
      test.beforeEach(async ({ page }) => {
        const menu = await holdForMenu(page, getNode(page, MOBILE_CAUSE.label));
        await menu.getByRole('menuitem', { name: COPY.platform.canvas.context.delete }).tap();
      });

      test('THEN the node is gone together with its connection', async ({ page }) => {
        await expect(getNode(page, MOBILE_CAUSE.label)).toHaveCount(0);
        await expect(getEdges(page)).toHaveCount(0);
      });
    });

    test.describe('WHEN Delete is chosen after resting on the connection', () => {
      test.beforeEach(async ({ page }) => {
        const menu = await holdForMenu(page, getEdges(page));
        await menu.getByRole('menuitem', { name: COPY.platform.canvas.context.deleteEdge }).tap();
      });

      test('THEN the connection is gone and both nodes stay', async ({ page }) => {
        await expect(getEdges(page)).toHaveCount(0);
        await expect(getNode(page, MOBILE_CAUSE.label)).toBeVisible();
        await expect(getNode(page, MOBILE_EFFECT.label)).toBeVisible();
      });
    });
  });

  test.describe('GIVEN a canvas shown at half its size with a selected node', () => {
    let nodeBefore: IScreenPoint;

    test.beforeEach(async ({ page, workspace, account }) => {
      const thread = await seedThread(workspace.id, 'Churn', account.id, { question: MOBILE_QUESTION });
      await seedNodes(thread.id, account.id, [MOBILE_CAUSE]);
      await seedDefaultZoom(account.id, HALF_ZOOM);
      await openThread(page, workspace.id, thread.id);
      await expect.poll(() => readCanvasZoom(page)).toBe(HALF_ZOOM / 100);
      await getNode(page, MOBILE_CAUSE.label).tap();
      await expect(getSelectedNodes(page)).toHaveText(new RegExp(MOBILE_CAUSE.label));
      nodeBefore = await readPoint(getNode(page, MOBILE_CAUSE.label));
    });

    test.describe('WHEN the node is dragged with a finger', () => {
      test.beforeEach(async ({ page }) => {
        await dragFinger(page, nodeBefore, { x: nodeBefore.x, y: nodeBefore.y + FINGER_TRAVEL_PX });
      });

      test('THEN the node moves', async ({ page }) => {
        await expect
          .poll(async () => measureDistance(nodeBefore, await readPoint(getNode(page, MOBILE_CAUSE.label))))
          .toBeGreaterThan(FINGER_TRAVEL_PX / 2);
        await expect(getEdges(page)).toHaveCount(0);
      });
    });
  });

  test.describe('GIVEN a canvas that can only be viewed', () => {
    let questionBefore: IScreenPoint;

    test.beforeEach(async ({ page, sharedThreadPath }) => {
      await page.goto(sharedThreadPath);
      await waitForCanvas(page);
      questionBefore = await readPoint(getQuestionNode(page));
    });

    test.describe('WHEN a finger rests on the empty canvas and is then drawn across it', () => {
      test.beforeEach(async ({ page }) => {
        const from = await readPoint(getPane(page), EMPTY_CANVAS_EDGE);
        await dragRestedFinger(page, from, { x: from.x, y: from.y + FINGER_TRAVEL_PX }, FINGER_REST_MS);
      });

      test('THEN everything on the canvas moves along', async ({ page }) => {
        await expect
          .poll(async () => measureDistance(questionBefore, await readPoint(getQuestionNode(page))))
          .toBeGreaterThan(FINGER_TRAVEL_PX / 2);
      });
    });
  });
});
