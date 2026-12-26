import { type CDPSession, expect, type Locator, type Page } from '@playwright/test';

import type { IScreenPoint } from '@interfaces';

import { COPY, FINGER_STOP_MS, PHONE_BAR_LABELS, TOUCH_MOVE_STEPS } from '../consts';
import type { IE2EFingerPath } from '../interfaces';
import { getNodes, getToolbar, getToolbarButton } from './canvas';
import { fillEditor } from './forms';
import { measureDistance, readPoint } from './layout';
import { pickBaseGuide } from './onboarding';

const sendTouch = (
  session: CDPSession,
  type: 'touchStart' | 'touchMove' | 'touchEnd',
  points: IScreenPoint[],
): Promise<unknown> =>
  session.send('Input.dispatchTouchEvent', { type, touchPoints: points.map((point, id) => ({ ...point, id })) });

const moveFingers = async (page: Page, paths: IE2EFingerPath[], restMs = 0, stopMs = 0): Promise<void> => {
  const session = await page.context().newCDPSession(page);

  await sendTouch(
    session,
    'touchStart',
    paths.map(({ from }) => from),
  );
  if (restMs > 0) await page.clock.runFor(restMs);
  await Array.from({ length: TOUCH_MOVE_STEPS }, (_, index) => (index + 1) / TOUCH_MOVE_STEPS).reduce(
    async (previous, progress) => {
      await previous;
      await sendTouch(
        session,
        'touchMove',
        paths.map(({ from, to }) => ({
          x: from.x + (to.x - from.x) * progress,
          y: from.y + (to.y - from.y) * progress,
        })),
      );
    },
    Promise.resolve(),
  );
  if (stopMs > 0) {
    await page.evaluate((durationMs) => new Promise((resolve) => setTimeout(resolve, durationMs)), stopMs);
  }
  await sendTouch(session, 'touchEnd', []);
  await session.detach();
};

export const dragFinger = (page: Page, from: IScreenPoint, to: IScreenPoint): Promise<void> =>
  moveFingers(page, [{ from, to }]);

export const dragFingerToRest = (page: Page, from: IScreenPoint, to: IScreenPoint): Promise<void> =>
  moveFingers(page, [{ from, to }], 0, FINGER_STOP_MS);

export const dragRestedFinger = async (
  page: Page,
  from: IScreenPoint,
  to: IScreenPoint,
  restMs: number,
): Promise<void> => {
  await page.clock.install();
  await moveFingers(page, [{ from, to }], restMs);
};

export const spreadFingers = (page: Page, center: IScreenPoint, fromGap: number, toGap: number): Promise<void> =>
  moveFingers(
    page,
    [-1, 1].map((side) => ({
      from: { x: center.x + (side * fromGap) / 2, y: center.y },
      to: { x: center.x + (side * toGap) / 2, y: center.y },
    })),
  );

const holdFingerUntil = async (page: Page, point: IScreenPoint, appeared: Locator): Promise<void> => {
  const session = await page.context().newCDPSession(page);

  await sendTouch(session, 'touchStart', [point]);
  await expect(appeared).toBeVisible();
  await sendTouch(session, 'touchEnd', []);
  await session.detach();
};

export const tapPoint = (page: Page, { x, y }: IScreenPoint): Promise<void> => page.touchscreen.tap(x, y);

export const tapTool = async (page: Page, label: string): Promise<void> => {
  await getToolbarButton(page, label).tap();
};

export const readBarPlaces = (page: Page): Promise<IScreenPoint[]> =>
  Promise.all(PHONE_BAR_LABELS.map((label) => readPoint(getToolbarButton(page, label))));

export const measureBarSpread = async (page: Page): Promise<number> => {
  const [places, bar] = await Promise.all([readBarPlaces(page), getToolbar(page).boundingBox()]);

  if (!bar) throw new Error('The bar is not laid out');

  const steps = places.slice(1).map((place, index) => measureDistance(places[index] ?? place, place));

  return (Math.min(...steps) * places.length) / Math.max(bar.width, bar.height);
};

export const openToolSheet = async (page: Page, copy = COPY): Promise<Locator> => {
  const { tools } = copy.platform.canvas.bar;
  await getToolbarButton(page, tools, copy).tap();

  const sheet = page.getByRole('menu', { name: tools });
  await expect(sheet).toBeVisible();

  return sheet;
};

export const tapSheetTool = async (page: Page, label: string): Promise<void> => {
  const sheet = await openToolSheet(page);
  await sheet.getByRole('menuitem', { name: label, exact: true }).tap();
};

export const startBasePassByTapping = async (page: Page): Promise<void> => {
  await tapSheetTool(page, COPY.platform.onboarding.menuGuides);
  await pickBaseGuide(page);
};

export const typeNodeText = async (page: Page, text: string): Promise<void> => {
  const editor = getNodes(page).getByRole('textbox', { name: COPY.platform.canvas.node.labelAriaLabel });
  await fillEditor(editor, text);
  await getNodes(page).getByRole('button', { name: COPY.platform.canvas.comments.saveEdit }).tap();
  await expect(editor).toHaveCount(0);
};

export const holdForMenu = async (page: Page, target: Locator): Promise<Locator> => {
  const menu = page.getByRole('menu', { name: COPY.platform.canvas.context.ariaLabel });
  await holdFingerUntil(page, await readPoint(target), menu);

  return menu;
};
