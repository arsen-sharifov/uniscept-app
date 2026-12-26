import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import { hasNestedPopover, isNestedTrigger, isWithinPopover } from '@/components/Popover/utils';

const byId = (id: string) => document.getElementById(id)!;

afterEach(() => {
  document.body.innerHTML = '';
});

describe('popover nesting', () => {
  describe('GIVEN a popover opened from inside another popover', () => {
    beforeEach(() => {
      document.body.innerHTML = `
        <button id="outer-trigger"></button>
        <dialog id="outer" data-popover-panel aria-labelledby="outer-trigger"><button id="inner-trigger"></button></dialog>
        <dialog id="inner" data-popover-panel aria-labelledby="inner-trigger"><span id="inner-item">Rename</span></dialog>
        <p id="outside"></p>
      `;
    });

    describe('WHEN the panels are asked what they hold', () => {
      test('THEN the outer one also holds everything inside the inner one', () => {
        expect(isWithinPopover(byId('outer'), byId('inner-trigger'))).toBe(true);
        expect(isWithinPopover(byId('outer'), byId('inner-item'))).toBe(true);
        expect(isWithinPopover(byId('outer'), byId('inner-item').firstChild!)).toBe(true);
        expect(isWithinPopover(byId('outer'), byId('outside'))).toBe(false);
      });

      test('THEN the inner one does not hold the outer one', () => {
        expect(isWithinPopover(byId('inner'), byId('inner-trigger'))).toBe(false);
      });
    });

    describe('WHEN the panels are asked for a nested popover', () => {
      test('THEN only the outer one has it', () => {
        expect(hasNestedPopover(byId('outer'))).toBe(true);
        expect(hasNestedPopover(byId('inner'))).toBe(false);
      });
    });

    describe('WHEN the triggers are checked', () => {
      test('THEN only the inner one is nested', () => {
        expect(isNestedTrigger(byId('inner-trigger'))).toBe(true);
        expect(isNestedTrigger(byId('outer-trigger'))).toBe(false);
      });
    });
  });

  describe('GIVEN a popover that is not on the page', () => {
    describe('WHEN it is asked what it holds', () => {
      test('THEN it holds nothing', () => {
        expect(isWithinPopover(null, document.body)).toBe(false);
        expect(hasNestedPopover(null)).toBe(false);
        expect(isNestedTrigger(null)).toBe(false);
      });
    });
  });
});
