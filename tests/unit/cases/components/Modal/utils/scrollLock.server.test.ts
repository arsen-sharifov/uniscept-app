// @vitest-environment node
import { describe, expect, test } from 'vitest';

import { adjustScrollLock } from '@/components/Modal/utils';

describe('adjustScrollLock', () => {
  describe('GIVEN a server environment', () => {
    describe('WHEN a modal locks the scroll', () => {
      test('THEN nothing happens', () => {
        expect(() => adjustScrollLock(1)).not.toThrow();
      });
    });
  });
});
