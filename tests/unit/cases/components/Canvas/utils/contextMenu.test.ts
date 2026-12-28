import { describe, expect, test } from 'vitest';

import { canvasNode, referenceNode } from '@mocks/canvas';
import { COMMENT_ACCESS, EDIT_ACCESS, READONLY_ACCESS } from '@mocks/roles';
import { canOpenMenu } from '@/components/Canvas/utils';

describe('canOpenMenu', () => {
  describe('GIVEN an editor', () => {
    describe('WHEN a menu is asked for', () => {
      test('THEN it opens on a node and away from the nodes', () => {
        expect(canOpenMenu(EDIT_ACCESS, canvasNode('n1'))).toBe(true);
        expect(canOpenMenu(EDIT_ACCESS)).toBe(true);
      });
    });
  });

  describe('GIVEN a commenter', () => {
    describe('WHEN a menu is asked for', () => {
      test('THEN it opens only on a node', () => {
        expect(canOpenMenu(COMMENT_ACCESS, canvasNode('n1'))).toBe(true);
        expect(canOpenMenu(COMMENT_ACCESS)).toBe(false);
      });
    });
  });

  describe('GIVEN a viewer', () => {
    describe('WHEN a menu is asked for', () => {
      test('THEN it opens only on a reference', () => {
        expect(canOpenMenu(READONLY_ACCESS, referenceNode('r1'))).toBe(true);
        expect(canOpenMenu(READONLY_ACCESS, canvasNode('n1'))).toBe(false);
        expect(canOpenMenu(READONLY_ACCESS)).toBe(false);
      });
    });
  });
});
