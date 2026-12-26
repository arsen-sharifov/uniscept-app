import {
  BROWSER_PHONE_SCREEN,
  COPY,
  IPHONE_TAG,
  LANDING_READY_SELECTOR,
  LANDING_SCREEN_SELECTOR,
  LANDING_SWIPE,
  LANDING_WHEEL_STEP_PX,
  LANDING_WORLD_SELECTOR,
  LOCALIZED_TRANSLATIONS,
  MOBILE_SCREENS,
  PHONE_SCREEN,
  PUBLIC_PAGES,
  UPRIGHT_SCREENS,
} from '../../consts';
import { expect, guestTest as test } from '../../fixtures';
import {
  canScrollSideways,
  dragFingerToRest,
  openPublicPage,
  readClippedTexts,
  readGapBelowHeader,
  readSmallFields,
  readSmallTargets,
  readTallestHeight,
} from '../../utils';

MOBILE_SCREENS.forEach(({ name, viewport }) => {
  test.describe(`the public pages on ${name}`, { tag: viewport === PHONE_SCREEN ? IPHONE_TAG : [] }, () => {
    test.use({ viewport });

    test.describe('GIVEN a visitor without a session', () => {
      PUBLIC_PAGES.forEach((publicPage) => {
        test.describe(`WHEN the ${publicPage.name} opens`, () => {
          test.beforeEach(async ({ page }) => {
            await openPublicPage(page, publicPage);
          });

          test('THEN it fits the screen and can be used with a finger', async ({ page }) => {
            const world = page.locator(LANDING_WORLD_SELECTOR);

            await expect.poll(() => canScrollSideways(page.locator('html'))).toBe(false);
            await expect.poll(() => canScrollSideways(world)).toBe(false);
            await expect.poll(() => readClippedTexts(world)).toEqual([]);
            await expect.poll(() => readSmallTargets(world)).toEqual([]);
            await expect.poll(() => readSmallFields(world)).toEqual([]);
          });
        });
      });
    });
  });
});

UPRIGHT_SCREENS.forEach(({ name, viewport }) => {
  LOCALIZED_TRANSLATIONS.forEach(({ name: language, locale, copy }) => {
    test.describe(`the public pages in ${language} on ${name}`, () => {
      test.use({ viewport, locale });

      test.describe('GIVEN a visitor without a session', () => {
        PUBLIC_PAGES.forEach((publicPage) => {
          test.describe(`WHEN the ${publicPage.name} opens`, () => {
            test.beforeEach(async ({ page }) => {
              await openPublicPage(page, publicPage, copy);
            });

            test('THEN it neither scrolls sideways nor cuts any text off', async ({ page }) => {
              const world = page.locator(LANDING_WORLD_SELECTOR);

              await expect.poll(() => canScrollSideways(page.locator('html'))).toBe(false);
              await expect.poll(() => canScrollSideways(world)).toBe(false);
              await expect.poll(() => readClippedTexts(world)).toEqual([]);
            });
          });
        });
      });
    });
  });
});

LOCALIZED_TRANSLATIONS.forEach(({ name: language, locale, copy }) => {
  test.describe(`the sections of the landing page in ${language} on a phone`, () => {
    test.use({ viewport: BROWSER_PHONE_SCREEN, locale });

    test.describe('GIVEN a visitor without a session', () => {
      test.describe('WHEN the landing page opens', () => {
        test.beforeEach(async ({ page }) => {
          await page.goto('/');
          await expect(page.getByRole('heading', { name: copy.landing.hero.title })).toBeVisible();
        });

        test('THEN every section fits the screen whole', async ({ page }) => {
          await expect
            .poll(() => readTallestHeight(page.locator(LANDING_SCREEN_SELECTOR)))
            .toBeLessThanOrEqual(BROWSER_PHONE_SCREEN.height);
        });
      });
    });
  });
});

test.describe('moving through the landing page on a phone', () => {
  test.use({ viewport: BROWSER_PHONE_SCREEN, contextOptions: { reducedMotion: 'no-preference' } });

  test.describe('GIVEN the first section on the screen', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/');
      await expect(page.locator(LANDING_READY_SELECTOR)).toBeVisible();
    });

    test.describe('WHEN a finger swipes up once', () => {
      test.beforeEach(async ({ page }) => {
        await dragFingerToRest(page, LANDING_SWIPE.from, LANDING_SWIPE.to);
      });

      test('THEN the page comes to rest at the start of the second section', async ({ page }) => {
        await expect.poll(async () => Math.abs(await readGapBelowHeader(page, '#problem'))).toBeLessThanOrEqual(2);
      });
    });

    test.describe('WHEN the wheel turns once', () => {
      test.beforeEach(async ({ page }) => {
        await page.mouse.move(LANDING_SWIPE.from.x, LANDING_SWIPE.from.y);
        await page.mouse.wheel(0, LANDING_WHEEL_STEP_PX);
      });

      test('THEN the page comes to rest at the start of the second section', async ({ page }) => {
        await expect.poll(async () => Math.abs(await readGapBelowHeader(page, '#problem'))).toBeLessThanOrEqual(2);
      });
    });
  });
});

test.describe('the landing page on a phone', { tag: IPHONE_TAG }, () => {
  test.describe('GIVEN a visitor on the landing page', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/');
    });

    test.describe('WHEN more is asked for', () => {
      test.beforeEach(async ({ page }) => {
        await page.getByRole('button', { name: COPY.landing.hero.ctaSecondary }).tap();
      });

      test('THEN the page scrolls to the next section below the header', async ({ page }) => {
        await expect(page.getByRole('heading', { name: COPY.landing.problem.title })).toBeInViewport();
        await expect.poll(async () => Math.abs(await readGapBelowHeader(page, '#problem'))).toBeLessThanOrEqual(2);
      });
    });

    test.describe('WHEN the row of features is scrolled to its end', () => {
      test.beforeEach(async ({ page }) => {
        await page
          .getByRole('heading', { name: COPY.landing.product.features.collaboration.title })
          .scrollIntoViewIfNeeded();
      });

      test('THEN the last feature is shown whole', async ({ page }) => {
        await expect(
          page.getByRole('article').filter({ hasText: COPY.landing.product.features.collaboration.title }),
        ).toBeInViewport({ ratio: 0.99 });
      });
    });
  });
});

test.describe('the way into the app on a phone', { tag: IPHONE_TAG }, () => {
  test.describe('GIVEN a visitor on the landing page', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto('/');
    });

    test.describe('WHEN the header sign-in link is tapped', () => {
      test.beforeEach(async ({ page }) => {
        await page.getByRole('banner').getByRole('link', { name: COPY.landing.header.signIn }).tap();
      });

      test('THEN the sign-in form opens', async ({ page }) => {
        await expect(page).toHaveURL(/\/login$/);
        await expect(page.getByRole('heading', { name: COPY.auth.signIn.heading })).toBeVisible();
      });
    });
  });
});
