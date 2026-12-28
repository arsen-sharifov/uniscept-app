import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import { ownsEscape } from '@/components/Sidebar/utils';

const byId = (id: string) => document.getElementById(id);

afterEach(() => {
  document.body.innerHTML = '';
});

describe('ownsEscape', () => {
  describe('GIVEN a sidebar with a search, a tree and a grip', () => {
    beforeEach(() => {
      document.body.innerHTML = `
        <input id="empty-search" />
        <input id="typed-search" value="churn" />
        <div role="tree"><input id="rename" /><button id="grip" data-dnd-grip></button></div>
        <button id="plain"></button>
      `;
    });

    describe('WHEN Escape lands on a control that has its own use for it', () => {
      test('THEN the control keeps it', () => {
        expect(ownsEscape(byId('typed-search'))).toBe(true);
        expect(ownsEscape(byId('rename'))).toBe(true);
        expect(ownsEscape(byId('grip'))).toBe(true);
      });
    });

    describe('WHEN Escape lands anywhere else', () => {
      test('THEN it is free to close the sidebar', () => {
        expect(ownsEscape(byId('empty-search'))).toBe(false);
        expect(ownsEscape(byId('plain'))).toBe(false);
        expect(ownsEscape(window)).toBe(false);
        expect(ownsEscape(null)).toBe(false);
      });
    });
  });
});
