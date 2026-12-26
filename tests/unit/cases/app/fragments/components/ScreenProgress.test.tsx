import { render } from '@testing-library/react';
import { beforeEach, describe, expect, test } from 'vitest';

import { LANDING_SCREEN_LABELS } from '@mocks/landing';
import { ScreenProgress } from '@/app/fragments/components';

describe('ScreenProgress', () => {
  let marks: Element[];

  describe('GIVEN the third section on the screen', () => {
    describe('WHEN it renders', () => {
      beforeEach(() => {
        const { container } = render(<ScreenProgress labels={LANDING_SCREEN_LABELS} activeIndex={2} />);
        marks = [...container.querySelectorAll('span')];
      });

      test('THEN it shows a mark for every section and points out the third one', () => {
        expect(marks).toHaveLength(LANDING_SCREEN_LABELS.length);
        expect(marks.map((mark) => mark.hasAttribute('data-active')).indexOf(true)).toBe(2);
        expect(marks.filter((mark) => mark.hasAttribute('data-active'))).toHaveLength(1);
      });
    });
  });
});
