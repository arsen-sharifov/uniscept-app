import { expect, type Locator } from '@playwright/test';

import { FIELD_SETTLE_TIMEOUT_MS } from '../consts';

export const fillField = async (field: Locator, value: string): Promise<void> => {
  await expect(async () => {
    await field.clear();
    await field.fill(value);
    await expect(field).toHaveAttribute('value', value, { timeout: FIELD_SETTLE_TIMEOUT_MS });
  }).toPass();
};

export const fillEditor = async (editor: Locator, text: string): Promise<void> => {
  await expect(editor).toBeFocused();
  await expect(async () => {
    await editor.fill(text);
    await expect(editor).toHaveText(text, { timeout: FIELD_SETTLE_TIMEOUT_MS });
  }).toPass();
};
