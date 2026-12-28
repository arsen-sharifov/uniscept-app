import { act, renderHook } from '@testing-library/react';
import type { Node } from '@xyflow/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { ICanvasAction, ISelectionActions, IWorkspaceAccess } from '@interfaces';

import {
  REFERENCE_TARGET_URL,
  THREAD_ID,
  canvasEdge,
  canvasNode,
  comment,
  questionNode,
  referenceNode,
  selected,
} from '@mocks/canvas';
import { router } from '@mocks/navigation';
import { COMMENT_ACCESS, EDIT_ACCESS, READONLY_ACCESS } from '@mocks/roles';
import { useSelectionActions } from '@/components/Toolbar/hooks';
import { useCanvasStore, usePermissionsStore } from '@/lib/stores';

vi.mock('next/navigation', () => import('@mocks/navigation'));
vi.mock('@/i18n', () => import('@mocks/i18n'));

const openCanvas = (access: IWorkspaceAccess, nodes: Node[], edges = [canvasEdge('e1', 'n1', 'n2')]) => {
  usePermissionsStore.getState().setAccess('ws-1', 'user-1', access);
  useCanvasStore.setState({ threadId: THREAD_ID, hydrated: true, nodes, edges });

  return renderHook(() => useSelectionActions()).result;
};

const readIds = (actions: ICanvasAction[]) => actions.map((action) => action.id);

let result: { current: ISelectionActions };

afterEach(() => {
  useCanvasStore.getState().clearCanvas();
  usePermissionsStore.getState().clearAccess();
});

describe('useSelectionActions', () => {
  describe('GIVEN an editor who selected their own node', () => {
    beforeEach(() => {
      result = openCanvas(EDIT_ACCESS, [selected(canvasNode('n1', { createdBy: 'user-1' })), canvasNode('n2')]);
    });

    describe('WHEN the actions are read', () => {
      test('THEN they go from the text of the node to its deletion', () => {
        expect(readIds(result.current.actions)).toEqual([
          'edit',
          'comment',
          'valid',
          'invalid',
          'answer',
          'objection',
          'duplicate',
          'delete',
        ]);
      });

      test('THEN both kinds of connection can start from the node', () => {
        expect(readIds(result.current.linkActions)).toEqual(['connect', 'objection']);
      });
    });

    describe('WHEN the node is dragged over the canvas', () => {
      let beforeDrag: ISelectionActions;

      beforeEach(() => {
        beforeDrag = result.current;
        act(() =>
          useCanvasStore
            .getState()
            .onNodesChange([{ id: 'n1', type: 'position', position: { x: 50, y: 50 }, dragging: true }]),
        );
      });

      test('THEN the actions are not built again on every move', () => {
        expect(useCanvasStore.getState().nodes[0]?.position).toEqual({ x: 50, y: 50 });
        expect(result.current).toBe(beforeDrag);
      });
    });

    describe('WHEN the selection is cleared', () => {
      beforeEach(() => {
        act(() => result.current.clearSelection());
      });

      test('THEN no node stays selected and no action is offered', () => {
        expect(useCanvasStore.getState().nodes.some((node) => node.selected)).toBe(false);
        expect(result.current).toMatchObject({ actions: [], linkActions: [] });
      });
    });
  });

  describe('GIVEN an editor who selected an edge', () => {
    beforeEach(() => {
      result = openCanvas(
        EDIT_ACCESS,
        [canvasNode('n1'), canvasNode('n2'), canvasNode('n3')],
        [selected(canvasEdge('e1', 'n1', 'n2')), canvasEdge('e2', 'n2', 'n3')],
      );
    });

    describe('WHEN the actions are read', () => {
      test('THEN the edge can only be deleted', () => {
        expect(readIds(result.current.actions)).toEqual(['delete']);
        expect(result.current.linkActions).toEqual([]);
      });
    });

    describe('WHEN the edge is deleted', () => {
      beforeEach(() => {
        act(() => result.current.actions[0]?.run());
      });

      test('THEN only the selected edge leaves the canvas', () => {
        expect(useCanvasStore.getState().edges.map((edge) => edge.id)).toEqual(['e2']);
      });
    });

    describe('WHEN the selection is cleared', () => {
      beforeEach(() => {
        act(() => result.current.clearSelection());
      });

      test('THEN no edge stays selected', () => {
        expect(useCanvasStore.getState().edges.some((edge) => edge.selected)).toBe(false);
      });
    });
  });

  describe('GIVEN an editor who selected a reference', () => {
    beforeEach(() => {
      result = openCanvas(EDIT_ACCESS, [selected(referenceNode('r1'))]);
    });

    describe('WHEN the referenced canvas is opened', () => {
      beforeEach(() => {
        act(() => result.current.actions[0]?.run());
      });

      test('THEN the router goes to the source node', () => {
        expect(router.push).toHaveBeenCalledExactlyOnceWith(REFERENCE_TARGET_URL);
      });
    });
  });

  describe('GIVEN an editor who selected two nodes', () => {
    beforeEach(() => {
      result = openCanvas(EDIT_ACCESS, [selected(canvasNode('n1')), selected(canvasNode('n2'))]);
    });

    describe('WHEN the actions are read', () => {
      test('THEN none is offered', () => {
        expect(result.current).toMatchObject({ actions: [], linkActions: [] });
      });
    });
  });

  describe('GIVEN a commenter who selected the question', () => {
    beforeEach(() => {
      result = openCanvas(COMMENT_ACCESS, [selected(questionNode('q'))]);
    });

    describe('WHEN the actions are read', () => {
      test('THEN they can only comment', () => {
        expect(readIds(result.current.actions)).toEqual(['comment']);
        expect(result.current.linkActions).toEqual([]);
      });
    });
  });

  describe('GIVEN a viewer who selected a discussed node', () => {
    beforeEach(() => {
      result = openCanvas(READONLY_ACCESS, [selected(canvasNode('n1', { comments: [comment('c1')] }))]);
    });

    describe('WHEN the actions are read', () => {
      test('THEN they can open the comments', () => {
        expect(readIds(result.current.actions)).toEqual(['comment']);
        expect(result.current.linkActions).toEqual([]);
      });
    });
  });

  describe('GIVEN a viewer who selected an edge', () => {
    beforeEach(() => {
      result = openCanvas(
        READONLY_ACCESS,
        [canvasNode('n1'), canvasNode('n2')],
        [selected(canvasEdge('e1', 'n1', 'n2'))],
      );
    });

    describe('WHEN the actions are read', () => {
      test('THEN none is offered', () => {
        expect(result.current).toMatchObject({ actions: [], linkActions: [] });
      });
    });
  });
});
