import { expect, type Page } from '@playwright/test';

import type { TTranslations } from '@interfaces';

import { COPY, FIELD_SETTLE_TIMEOUT_MS } from '../consts';
import type { IE2EPublicPage } from '../interfaces';

export const openPublicPage = async (
  page: Page,
  { path, readHeading, readStep }: IE2EPublicPage,
  copy: TTranslations = COPY,
): Promise<void> => {
  await page.goto(path);
  await expect(page.getByRole('heading', { name: readHeading(copy) })).toBeVisible();

  const step = readStep?.(copy);
  if (!step) return;

  const field = page.getByLabel(step.field, { exact: true });

  await expect(async () => {
    if (await field.isVisible()) return;

    await page.getByRole('button', { name: step.button }).tap({ timeout: FIELD_SETTLE_TIMEOUT_MS });
    await expect(field).toBeVisible({ timeout: FIELD_SETTLE_TIMEOUT_MS });
  }).toPass();
};
