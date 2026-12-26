import { readFileSync } from 'node:fs';

import { beforeEach, describe, expect, test } from 'vitest';

import { COMPACT_SCREEN_QUERY, NARROW_SCREEN_QUERY } from '@constants';

let stylesheet: string;

describe('screen queries', () => {
  describe('GIVEN the stylesheet that declares the matching variants', () => {
    beforeEach(() => {
      stylesheet = readFileSync('src/app/styles/viewport.css', 'utf8').replaceAll(/\s+/g, ' ');
    });

    describe('WHEN the queries are compared', () => {
      test('THEN the compact variant uses the compact query', () => {
        expect(stylesheet).toContain(`@custom-variant compact { @media ${COMPACT_SCREEN_QUERY} {`);
      });

      test('THEN the narrow variant uses the narrow query', () => {
        expect(stylesheet).toContain(`@custom-variant narrow { @media ${NARROW_SCREEN_QUERY} {`);
      });
    });
  });
});
