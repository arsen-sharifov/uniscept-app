// @vitest-environment node
import { describe, expect, test } from 'vitest';

import { DEFAULT_PREFERENCES, PREFERENCES_STORAGE_KEY } from '@constants';
import { readFromStorage, writeToStorage } from '@/app/platform/components/Settings/utils';

describe('readFromStorage', () => {
  describe('GIVEN a server environment', () => {
    describe('WHEN storage is read', () => {
      test('THEN the defaults apply', () => {
        expect(readFromStorage()).toEqual(DEFAULT_PREFERENCES);
      });
    });
  });
});

describe('writeToStorage', () => {
  describe('GIVEN a server environment', () => {
    describe('WHEN storage is written', () => {
      test('THEN nothing throws and nothing is stored', () => {
        expect(() => writeToStorage(DEFAULT_PREFERENCES)).not.toThrow();
        expect(localStorage.getItem(PREFERENCES_STORAGE_KEY)).toBeNull();
      });
    });
  });
});
