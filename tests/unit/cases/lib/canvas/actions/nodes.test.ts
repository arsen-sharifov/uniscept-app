import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import { THREAD_ID } from '@mocks/canvas';
import { EDIT_ACCESS } from '@mocks/roles';
import { addNodeAt } from '@/lib/canvas/actions';
import { useCanvasStore, usePermissionsStore } from '@/lib/stores';

beforeEach(() => {
  usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
  useCanvasStore.getState().loadCanvas(THREAD_ID, { nodes: [], edges: [], authors: {} });
});

afterEach(() => {
  useCanvasStore.getState().clearCanvas();
  usePermissionsStore.getState().clearAccess();
});

describe('addNodeAt', () => {
  describe('GIVEN an editor on an empty canvas', () => {
    describe('WHEN a node is added', () => {
      beforeEach(() => {
        addNodeAt({ x: 10, y: 20 }, false);
      });

      test('THEN it appears there and stays closed', () => {
        expect(useCanvasStore.getState().nodes).toEqual([expect.objectContaining({ position: { x: 10, y: 20 } })]);
        expect(useCanvasStore.getState().editingNodeId).toBeNull();
      });
    });

    describe('WHEN a node is added to be written at once', () => {
      beforeEach(() => {
        addNodeAt({ x: 10, y: 20 }, true);
      });

      test('THEN its text opens for editing', () => {
        expect(useCanvasStore.getState().editingNodeId).toBe(useCanvasStore.getState().nodes[0]?.id);
      });
    });
  });
});
