import { randomInt } from 'node:crypto';

import type { Page } from '@playwright/test';

import { COPY } from '../consts';
import { fillField } from './forms';
import { getUserMenuTrigger } from './sidebar';

const isPlatformUrl = (url: URL): boolean => url.pathname.startsWith('/platform');

export const signIn = async (page: Page, email: string, password: string): Promise<void> => {
  await page.goto('/login');
  await fillField(page.getByLabel(COPY.auth.signIn.email), email);
  await fillField(page.getByLabel(COPY.auth.signIn.password), password);
  await page.getByRole('button', { name: COPY.auth.signIn.submit, exact: true }).click();
  await page.waitForURL(isPlatformUrl);
};

export const assignClientAddress = async (page: Page): Promise<string> => {
  const address = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}`;

  await page.setExtraHTTPHeaders({ 'x-forwarded-for': address });

  return address;
};

export const signOut = async (page: Page): Promise<void> => {
  await getUserMenuTrigger(page).click();
  await page.getByRole('dialog').getByRole('button', { name: COPY.platform.sidebar.signOut }).click();
  await page.waitForURL(/\/login$/);
};
