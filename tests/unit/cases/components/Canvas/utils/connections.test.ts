import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import { CONNECTION_QUESTION, CONNECTION_SOURCE, CONNECTION_TARGET, THREAD_ID, canvasEdge } from '@mocks/canvas';
import { EDIT_ACCESS } from '@mocks/roles';
import { pickConnectionEnd } from '@/components/Canvas/utils';
import { useCanvasStore, usePermissionsStore } from '@/lib/stores';

let isConnected: boolean;

beforeEach(() => {
  usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
  useCanvasStore.getState().loadCanvas(THREAD_ID, {
    nodes: [CONNECTION_QUESTION, CONNECTION_SOURCE, CONNECTION_TARGET],
    edges: [],
    authors: {},
  });
});

afterEach(() => {
  useCanvasStore.getState().clearCanvas();
  usePermissionsStore.getState().clearAccess();
});

describe('pickConnectionEnd', () => {
  describe('GIVEN no connection in progress', () => {
    describe('WHEN a node is picked', () => {
      beforeEach(() => {
        isConnected = pickConnectionEnd(CONNECTION_SOURCE, 'ordinary');
      });

      test('THEN the connection starts at it', () => {
        expect(isConnected).toBe(false);
        expect(useCanvasStore.getState().pendingConnection).toBe('source');
      });
    });

    describe('WHEN the question is picked for an ordinary connection', () => {
      beforeEach(() => {
        isConnected = pickConnectionEnd(CONNECTION_QUESTION, 'ordinary');
      });

      test('THEN the connection starts at it', () => {
        expect(useCanvasStore.getState().pendingConnection).toBe('question');
      });
    });

    describe('WHEN the question is picked for an objection', () => {
      beforeEach(() => {
        isConnected = pickConnectionEnd(CONNECTION_QUESTION, 'objection');
      });

      test('THEN nothing starts', () => {
        expect(isConnected).toBe(false);
        expect(useCanvasStore.getState().pendingConnection).toBeNull();
      });
    });
  });

  describe('GIVEN a connection started at a node', () => {
    beforeEach(() => {
      useCanvasStore.getState().setPendingConnection('source');
    });

    describe('WHEN another node is picked', () => {
      beforeEach(() => {
        isConnected = pickConnectionEnd(CONNECTION_TARGET, 'objection');
      });

      test('THEN the two are joined by their nearest sides', () => {
        expect(isConnected).toBe(true);
        expect(useCanvasStore.getState().edges).toEqual([
          expect.objectContaining({
            source: 'source',
            target: 'target',
            sourceHandle: 'bottom',
            targetHandle: 'top',
            data: expect.objectContaining({ kind: 'objection' }),
          }),
        ]);
      });
    });
  });

  describe('GIVEN a connection started at a node that is already joined to another', () => {
    beforeEach(() => {
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [CONNECTION_SOURCE, CONNECTION_TARGET],
        edges: [canvasEdge('edge', 'source', 'target')],
        authors: {},
      });
      useCanvasStore.getState().setPendingConnection('source');
    });

    describe('WHEN the same two are joined again', () => {
      beforeEach(() => {
        isConnected = pickConnectionEnd(CONNECTION_TARGET, 'ordinary');
      });

      test('THEN no second connection appears', () => {
        expect(isConnected).toBe(false);
        expect(useCanvasStore.getState().edges).toHaveLength(1);
      });
    });
  });

  describe('GIVEN a connection started at a node that is gone', () => {
    beforeEach(() => {
      useCanvasStore.getState().setPendingConnection('gone');
    });

    describe('WHEN a node is picked', () => {
      beforeEach(() => {
        isConnected = pickConnectionEnd(CONNECTION_TARGET, 'ordinary');
      });

      test('THEN nothing is joined', () => {
        expect(isConnected).toBe(false);
        expect(useCanvasStore.getState().edges).toEqual([]);
      });
    });
  });
});
