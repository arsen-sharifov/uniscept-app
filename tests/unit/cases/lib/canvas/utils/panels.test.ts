import { describe, expect, test } from 'vitest';

import { CLOSED_CANVAS_PANELS, OPEN_NODE_MENU } from '@mocks/canvas';
import { isCanvasPanelOpen } from '@/lib/canvas';

describe('isCanvasPanelOpen', () => {
  describe('GIVEN a canvas with nothing open over it', () => {
    describe('WHEN it is checked', () => {
      test('THEN no panel is open', () => {
        expect(isCanvasPanelOpen(CLOSED_CANVAS_PANELS)).toBe(false);
      });
    });
  });

  describe('GIVEN a canvas with an editor, comments, a reference search or a menu', () => {
    describe('WHEN it is checked', () => {
      test('THEN a panel is open', () => {
        expect(isCanvasPanelOpen({ ...CLOSED_CANVAS_PANELS, editingNodeId: 'n1' })).toBe(true);
        expect(isCanvasPanelOpen({ ...CLOSED_CANVAS_PANELS, openCommentsNodeId: 'n1' })).toBe(true);
        expect(isCanvasPanelOpen({ ...CLOSED_CANVAS_PANELS, referenceSearchPosition: { x: 0, y: 0 } })).toBe(true);
        expect(isCanvasPanelOpen({ ...CLOSED_CANVAS_PANELS, contextMenu: OPEN_NODE_MENU })).toBe(true);
      });
    });
  });
});
