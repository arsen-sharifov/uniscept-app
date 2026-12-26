import {
  COPY,
  MOBILE_LOW_CANVAS_POINT,
  MOBILE_QUESTION,
  TOUR_CARD_PARTS_SELECTOR,
  TOUR_CARD_SELECTOR,
} from '../../consts';
import { expect, test } from '../../fixtures';
import {
  countCoveredPoints,
  declineTourOffer,
  deleteOnboarding,
  getMenuButton,
  getNodes,
  getStepCard,
  getTourHint,
  holdForMenu,
  isCovering,
  readClippedTexts,
  openThread,
  readOnStep,
  readSmallTargets,
  seedThread,
  startBasePassByTapping,
  tapPoint,
  tapTool,
  walkToQuestionStep,
} from '../../utils';

test.describe('the onboarding tour on a phone', () => {
  test.describe('GIVEN an account that has never answered the offer', () => {
    test.beforeEach(async ({ page, workspace, account }) => {
      await deleteOnboarding(account.id);
      const thread = await seedThread(workspace.id, 'Churn', account.id, { question: MOBILE_QUESTION });
      await openThread(page, workspace.id, thread.id);
    });

    test.describe('WHEN the offer is declined', () => {
      test.beforeEach(async ({ page }) => {
        await declineTourOffer(page);
        await expect(getTourHint(page)).toContainText(COPY.platform.onboarding.continueHint.afterDecline.title);
      });

      test('THEN the hint fits the screen and leaves the menu button free', async ({ page }) => {
        await expect(getTourHint(page)).toBeInViewport({ ratio: 1 });
        await expect.poll(() => isCovering(getTourHint(page), getMenuButton(page))).toBe(false);
        await expect.poll(() => readClippedTexts(getTourHint(page))).toEqual([]);
        await expect.poll(() => readSmallTargets(getTourHint(page))).toEqual([]);
      });
    });
  });

  test.describe('GIVEN a started first run', () => {
    test.beforeEach(async ({ page, workspace, account }) => {
      const thread = await seedThread(workspace.id, 'Churn', account.id);
      await openThread(page, workspace.id, thread.id);
      await startBasePassByTapping(page);
    });

    test.describe('WHEN its first card shows', () => {
      test.beforeEach(async ({ page }) => {
        await expect(getStepCard(page, COPY.platform.onboarding.steps.baseIntro.title)).toBeVisible();
      });

      test('THEN the card fits the screen and leaves the menu button free', async ({ page }) => {
        const card = page.locator(TOUR_CARD_SELECTOR);

        await expect(card).toBeInViewport({ ratio: 1 });
        await expect.poll(() => isCovering(page.locator(TOUR_CARD_PARTS_SELECTOR), getMenuButton(page))).toBe(false);
        await expect.poll(() => readClippedTexts(card)).toEqual([]);
        await expect.poll(() => readSmallTargets(card)).toEqual([]);
      });
    });

    test.describe('WHEN it reaches the question', () => {
      test.beforeEach(async ({ page }) => {
        await walkToQuestionStep(page);
        await expect(getStepCard(page, COPY.platform.onboarding.steps.baseQuestion.title)).toBeVisible();
      });

      test('THEN the card fits the screen and leaves the menu button free', async ({ page }) => {
        const card = page.locator(TOUR_CARD_SELECTOR);

        await expect(card).toBeInViewport({ ratio: 1 });
        await expect.poll(() => isCovering(page.locator(TOUR_CARD_PARTS_SELECTOR), getMenuButton(page))).toBe(false);
        await expect.poll(() => readClippedTexts(card)).toEqual([]);
        await expect.poll(() => readSmallTargets(card)).toEqual([]);
      });
    });
  });

  test.describe('GIVEN the first run at the step that adds a claim', () => {
    test.beforeEach(async ({ page, workspace, account }) => {
      const thread = await seedThread(workspace.id, 'Churn', account.id, { question: MOBILE_QUESTION });
      await openThread(page, workspace.id, thread.id);
      await startBasePassByTapping(page);
      await walkToQuestionStep(page);
      await readOnStep(page, COPY.platform.onboarding.steps.baseQuestion.title);
      await readOnStep(page, COPY.platform.onboarding.steps.baseArgue.title);
      await tapTool(page, COPY.platform.canvas.tools.items.addNode.label);
    });

    test.describe('WHEN a node is placed low on the canvas', () => {
      test.beforeEach(async ({ page }) => {
        await tapPoint(page, MOBILE_LOW_CANVAS_POINT);
        await expect(getStepCard(page, COPY.platform.onboarding.steps.baseNodeText.title)).toBeVisible();
      });

      test('THEN the node stays in sight of the person who writes it', async ({ page }) => {
        const save = getNodes(page).getByRole('button', { name: COPY.platform.canvas.comments.saveEdit });

        await expect(getNodes(page).getByRole('textbox')).toBeFocused();
        await expect(getNodes(page)).toBeInViewport({ ratio: 1 });
        await expect(save).toBeInViewport({ ratio: 1 });
        await expect.poll(() => isCovering(page.locator(TOUR_CARD_PARTS_SELECTOR), getNodes(page))).toBe(false);
        await expect.poll(() => isCovering(page.locator(TOUR_CARD_PARTS_SELECTOR), save)).toBe(false);
      });
    });

    test.describe('WHEN the new node is held for its menu', () => {
      test.beforeEach(async ({ page }) => {
        await tapPoint(page, MOBILE_LOW_CANVAS_POINT);
        await getNodes(page).getByRole('button', { name: COPY.platform.canvas.comments.cancelEdit }).tap();
        await expect.poll(() => isCovering(page.locator(TOUR_CARD_PARTS_SELECTOR), getNodes(page))).toBe(false);
        await holdForMenu(page, getNodes(page));
      });

      test('THEN nothing of the tour lies over the menu', async ({ page }) => {
        const menu = page.getByRole('menu', { name: COPY.platform.canvas.context.ariaLabel });

        await expect(menu).toBeInViewport({ ratio: 1 });
        await expect.poll(() => countCoveredPoints(menu)).toBe(0);
      });
    });
  });
});
