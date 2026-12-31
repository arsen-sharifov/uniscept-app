import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import {
  CANVAS_AUTHORS,
  CANVAS_CONTENT,
  OPEN_NODE_MENU,
  OWN_REPLIED_COMMENT,
  REPLIED_THREAD,
  THREAD_ID,
  canvasEdge,
  canvasNode,
  comment,
  commentedForeignNode,
  objectionEdge,
  questionNode,
  referenceNode,
} from '@mocks/canvas';
import { FORMATTED_DOCUMENT, FORMATTED_TEXT, RESTYLED_DOCUMENT } from '@mocks/richText';
import { COMMENT_ACCESS, EDIT_ACCESS, FULL_ACCESS, READONLY_ACCESS } from '@mocks/roles';
import { ECanvasTool } from '@/components/tools';
import { subscribeCanvasOperations } from '@/lib/canvas';
import { useCanvasStore, usePermissionsStore } from '@/lib/stores';

const onOperation = vi.fn();

const storedNode = (id: string) => useCanvasStore.getState().nodes.find((node) => node.id === id);

const unsubscribers: Array<() => void> = [];

afterEach(() => {
  unsubscribers.splice(0).forEach((unsubscribe) => unsubscribe());
  useCanvasStore.getState().clearCanvas();
  usePermissionsStore.getState().clearAccess();
  vi.restoreAllMocks();
});

describe('canvasStore', () => {
  describe('GIVEN an editor in a canvas with their own and a foreign node', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('own', { createdBy: 'user-1' }), canvasNode('foreign', { createdBy: 'user-2' })],
        edges: [canvasEdge('e1', 'own', 'foreign')],
        authors: {},
      });
      unsubscribers.push(subscribeCanvasOperations(onOperation));
    });

    describe('WHEN they add a node', () => {
      beforeEach(() => {
        useCanvasStore.getState().addNode({ x: 10, y: 20 });
      });

      test('THEN the node appears without text, with the author and isNew flag', () => {
        expect(useCanvasStore.getState().nodes.at(-1)).toMatchObject({
          data: {
            label: '',
            status: null,
            isAnswer: false,
            comments: [],
            createdBy: 'user-1',
            createdAt: expect.any(String),
            isNew: true,
          },
        });
      });

      test('THEN a create operation is emitted', () => {
        expect(onOperation).toHaveBeenCalledExactlyOnceWith(
          expect.objectContaining({ type: 'createCanvasNode', threadId: THREAD_ID, x: 10, y: 20, label: '' }),
        );
      });
    });

    describe('WHEN they add a node under an id chosen up front', () => {
      beforeEach(() => {
        useCanvasStore.getState().addNode({ x: 0, y: 0 }, 'preset-id');
      });

      test('THEN the node keeps that id', () => {
        expect(useCanvasStore.getState().nodes.map((node) => node.id)).toContain('preset-id');
      });
    });

    describe('WHEN a fit is asked for around chosen nodes with room kept free and then around the whole canvas', () => {
      let requestsBefore: number;
      let focused: unknown;

      beforeEach(() => {
        requestsBefore = useCanvasStore.getState().fitRequest;
        useCanvasStore.getState().requestFit({ padding: { bottom: '300px' }, nodeIds: ['n1'] });
        focused = useCanvasStore.getState().fitOptions;
        useCanvasStore.getState().requestFit();
      });

      test('THEN each request carries its own options', () => {
        expect(focused).toEqual({ padding: { bottom: '300px' }, nodeIds: ['n1'] });
        expect(useCanvasStore.getState().fitRequest).toBe(requestsBefore + 2);
        expect(useCanvasStore.getState().fitOptions).toEqual({});
      });
    });

    describe('WHEN a fit was asked for and then another canvas is loaded', () => {
      let requested: number;

      beforeEach(() => {
        useCanvasStore.getState().requestFit();
        requested = useCanvasStore.getState().fitRequest;
        useCanvasStore.getState().loadCanvas('another-thread', { nodes: [], edges: [], authors: {} });
      });

      test('THEN the request counter is not rewound, so the switch does not fire a fit of its own', () => {
        expect(useCanvasStore.getState().fitRequest).toBe(requested);
      });
    });

    describe('WHEN they connect the two nodes in the reverse direction', () => {
      beforeEach(() => {
        useCanvasStore.getState().setPendingConnection('foreign');
        useCanvasStore
          .getState()
          .connectNodes({ source: 'foreign', target: 'own', sourceHandle: 'right', targetHandle: 'left' });
      });

      test('THEN the edge appears in state and the pending connection resets', () => {
        expect(useCanvasStore.getState().edges).toHaveLength(2);
        expect(useCanvasStore.getState().pendingConnection).toBeNull();
      });

      test('THEN a create edge operation is emitted', () => {
        expect(onOperation).toHaveBeenCalledExactlyOnceWith(
          expect.objectContaining({ type: 'createEdge', source: 'foreign', target: 'own' }),
        );
      });
    });

    describe('WHEN they connect the two nodes without handle ids', () => {
      beforeEach(() => {
        useCanvasStore
          .getState()
          .connectNodes({ source: 'foreign', target: 'own', sourceHandle: null, targetHandle: null });
      });

      test('THEN the edge leaves on the right and arrives on the left', () => {
        expect(onOperation).toHaveBeenCalledExactlyOnceWith(
          expect.objectContaining({ type: 'createEdge', sourceHandle: 'right', targetHandle: 'left' }),
        );
      });
    });

    describe('WHEN their node is moved in one step without drag frames', () => {
      beforeEach(() => {
        useCanvasStore
          .getState()
          .onNodesChange([{ type: 'position', id: 'own', position: { x: 30, y: 40 }, dragging: false }]);
      });

      test('THEN one position operation is emitted and one undo step is recorded', () => {
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({ type: 'updateNodePosition', id: 'own', x: 30, y: 40 });
        expect(useCanvasStore.temporal.getState().pastStates).toHaveLength(1);
      });
    });

    describe('WHEN they connect the same nodes twice', () => {
      beforeEach(() => {
        useCanvasStore
          .getState()
          .connectNodes({ source: 'foreign', target: 'own', sourceHandle: 'right', targetHandle: 'left' });
        useCanvasStore
          .getState()
          .connectNodes({ source: 'foreign', target: 'own', sourceHandle: 'right', targetHandle: 'left' });
      });

      test('THEN only one extra edge exists', () => {
        expect(useCanvasStore.getState().edges).toHaveLength(2);
      });

      test('THEN the create edge operation is emitted once', () => {
        expect(onOperation).toHaveBeenCalledTimes(1);
      });
    });

    describe('WHEN they delete their own node', () => {
      beforeEach(() => {
        useCanvasStore.getState().deleteNode('own');
      });

      test('THEN the node and its edges are removed from state', () => {
        expect(useCanvasStore.getState().nodes.map((node) => node.id)).toEqual(['foreign']);
        expect(useCanvasStore.getState().edges).toHaveLength(0);
      });

      test('THEN a delete operation is emitted', () => {
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({ type: 'deleteNode', id: 'own' });
      });
    });

    describe('WHEN they delete the foreign node', () => {
      beforeEach(() => {
        useCanvasStore.getState().deleteNode('foreign');
      });

      test('THEN the node stays in state', () => {
        expect(useCanvasStore.getState().nodes).toHaveLength(2);
      });

      test('THEN nothing is emitted', () => {
        expect(onOperation).not.toHaveBeenCalled();
      });
    });

    describe('WHEN they delete the foreign node with the delete key', () => {
      beforeEach(() => {
        useCanvasStore.getState().deleteElements(['foreign'], []);
      });

      test('THEN the node and its edge stay and nothing is emitted', () => {
        expect(useCanvasStore.getState().nodes).toHaveLength(2);
        expect(useCanvasStore.getState().edges).toHaveLength(1);
        expect(onOperation).not.toHaveBeenCalled();
      });
    });

    describe('WHEN React Flow reports node and edge removals as changes', () => {
      beforeEach(() => {
        useCanvasStore.getState().onEdgesChange([{ type: 'remove', id: 'e1' }]);
        useCanvasStore.getState().onNodesChange([{ type: 'remove', id: 'own' }]);
      });

      test('THEN the changes are ignored because deletions go through deleteElements', () => {
        expect(useCanvasStore.getState().nodes).toHaveLength(2);
        expect(useCanvasStore.getState().edges).toHaveLength(1);
        expect(onOperation).not.toHaveBeenCalled();
      });
    });

    describe('WHEN they rename their own node', () => {
      beforeEach(() => {
        useCanvasStore.getState().updateNodeLabel('own', 'Renamed');
      });

      test('THEN the label updates', () => {
        expect(useCanvasStore.getState().nodes.find((node) => node.id === 'own')).toMatchObject({
          data: { label: 'Renamed' },
        });
      });

      test('THEN a label operation is emitted', () => {
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({ type: 'updateNodeLabel', id: 'own', label: 'Renamed' });
      });

      test('THEN the node is marked edited by them', () => {
        expect(useCanvasStore.getState().nodes.find((node) => node.id === 'own')?.data).toMatchObject({
          editedAt: expect.any(String),
          editedBy: 'user-1',
        });
      });
    });

    describe('WHEN they write the first text into a node they just added', () => {
      beforeEach(() => {
        useCanvasStore.getState().addNode({ x: 0, y: 0 }, 'fresh');
        useCanvasStore.getState().updateNodeLabel('fresh', 'First thought');
      });

      test('THEN the text counts as written, not as edited', () => {
        const data = useCanvasStore.getState().nodes.find((node) => node.id === 'fresh')?.data;

        expect(data?.label).toBe('First thought');
        expect(data?.editedAt).toBeUndefined();
      });
    });

    describe('WHEN they rewrite the first text of a node they just added', () => {
      beforeEach(() => {
        useCanvasStore.getState().addNode({ x: 0, y: 0 }, 'fresh');
        useCanvasStore.getState().updateNodeLabel('fresh', 'First thought');
        useCanvasStore.getState().updateNodeLabel('fresh', 'Second thought');
      });

      test('THEN the node is marked edited by them', () => {
        expect(useCanvasStore.getState().nodes.find((node) => node.id === 'fresh')?.data).toMatchObject({
          label: 'Second thought',
          editedAt: expect.any(String),
          editedBy: 'user-1',
        });
      });
    });

    describe('WHEN they format the label of their own node', () => {
      beforeEach(() => {
        useCanvasStore.getState().updateNodeLabel('own', FORMATTED_TEXT, FORMATTED_DOCUMENT);
      });

      test('THEN the node keeps the text and its formatting', () => {
        expect(useCanvasStore.getState().nodes.find((node) => node.id === 'own')).toMatchObject({
          data: { label: FORMATTED_TEXT, richLabel: FORMATTED_DOCUMENT },
        });
      });

      test('THEN a label operation carrying the formatting is emitted', () => {
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({
          type: 'updateNodeLabel',
          id: 'own',
          label: FORMATTED_TEXT,
          richLabel: FORMATTED_DOCUMENT,
        });
      });
    });

    describe('WHEN they rename the foreign node', () => {
      beforeEach(() => {
        useCanvasStore.getState().updateNodeLabel('foreign', 'Hijacked');
      });

      test('THEN the label stays', () => {
        expect(useCanvasStore.getState().nodes.find((node) => node.id === 'foreign')).toMatchObject({
          data: { label: 'Node foreign' },
        });
      });

      test('THEN nothing is emitted', () => {
        expect(onOperation).not.toHaveBeenCalled();
      });
    });

    describe('WHEN they delete the existing edge', () => {
      beforeEach(() => {
        useCanvasStore.getState().deleteEdge('e1');
      });

      test('THEN the edge is removed from state', () => {
        expect(useCanvasStore.getState().edges).toHaveLength(0);
      });

      test('THEN a delete edge operation is emitted', () => {
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({ type: 'deleteEdge', id: 'e1' });
      });
    });

    describe('WHEN they delete the selected edge with the delete key', () => {
      beforeEach(() => {
        useCanvasStore.getState().deleteElements([], ['e1']);
      });

      test('THEN the edge is removed and a delete operation is emitted', () => {
        expect(useCanvasStore.getState().edges).toHaveLength(0);
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({ type: 'deleteEdge', id: 'e1' });
      });
    });

    describe('WHEN they delete their own node with the delete key', () => {
      beforeEach(() => {
        useCanvasStore.getState().deleteElements(['own'], []);
      });

      test('THEN the node and its edge are removed', () => {
        expect(useCanvasStore.getState().nodes.map((node) => node.id)).toEqual(['foreign']);
        expect(useCanvasStore.getState().edges).toHaveLength(0);
      });

      test('THEN only the node delete is emitted because the database removes its edges', () => {
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({ type: 'deleteNode', id: 'own' });
      });
    });

    describe('WHEN a delete key deletion of their own node is undone once', () => {
      beforeEach(() => {
        useCanvasStore.getState().deleteElements(['own'], []);
        onOperation.mockClear();
        useCanvasStore.getState().undo();
      });

      test('THEN the node and its edge come back in one step', () => {
        expect(useCanvasStore.getState().nodes.map((node) => node.id)).toEqual(['own', 'foreign']);
        expect(useCanvasStore.getState().edges.map((edge) => edge.id)).toEqual(['e1']);
      });

      test('THEN the node and the edge are created again', () => {
        expect(onOperation.mock.calls.map(([operation]) => operation)).toEqual([
          expect.objectContaining({ type: 'createCanvasNode', id: 'own' }),
          expect.objectContaining({ type: 'createEdge', id: 'e1', source: 'own', target: 'foreign' }),
        ]);
      });
    });

    describe('WHEN they add a reference node from an open search', () => {
      beforeEach(() => {
        useCanvasStore.getState().setReferenceSearchPosition({ x: 5, y: 5 });
        useCanvasStore.getState().addReferenceNode({ x: 10, y: 20 }, referenceNode('ref').data);
      });

      test('THEN the node appears with the author and the search closes', () => {
        const added = useCanvasStore.getState().nodes.find((node) => node.data.sourceNodeId === 'origin');

        expect(added).toMatchObject({
          position: { x: 10, y: 20 },
          data: { createdBy: 'user-1', createdAt: expect.any(String) },
        });
        expect(useCanvasStore.getState().referenceSearchPosition).toBeNull();
      });

      test('THEN a create reference operation with the raw data is emitted', () => {
        expect(onOperation).toHaveBeenCalledExactlyOnceWith(
          expect.objectContaining({
            type: 'createReferenceNode',
            threadId: THREAD_ID,
            x: 10,
            y: 20,
            data: referenceNode('ref').data,
          }),
        );
      });
    });

    describe('WHEN they connect a node to itself', () => {
      beforeEach(() => {
        useCanvasStore.getState().setPendingConnection('own');
        useCanvasStore
          .getState()
          .connectNodes({ source: 'own', target: 'own', sourceHandle: 'right', targetHandle: 'left' });
      });

      test('THEN nothing is emitted and the pending connection resets', () => {
        expect(useCanvasStore.getState().edges).toHaveLength(1);
        expect(useCanvasStore.getState().pendingConnection).toBeNull();
        expect(onOperation).not.toHaveBeenCalled();
      });
    });

    describe('WHEN they connect with an unknown handle id', () => {
      beforeEach(() => {
        useCanvasStore.getState().setPendingConnection('own');
        useCanvasStore
          .getState()
          .connectNodes({ source: 'own', target: 'foreign', sourceHandle: 'center', targetHandle: 'left' });
      });

      test('THEN nothing is emitted and the pending connection resets', () => {
        expect(useCanvasStore.getState().edges).toHaveLength(1);
        expect(useCanvasStore.getState().pendingConnection).toBeNull();
        expect(onOperation).not.toHaveBeenCalled();
      });
    });

    describe('WHEN they duplicate their own node', () => {
      beforeEach(() => {
        useCanvasStore.getState().duplicateNode('own');
      });

      test('THEN a shifted copy with reset comments and answer appears', () => {
        const copies = useCanvasStore.getState().nodes.filter((node) => node.data.label === 'Node own');
        const copy = copies.find((node) => node.id !== 'own');

        expect(copies).toHaveLength(2);
        expect(copy).toMatchObject({
          position: { x: 24, y: 24 },
          data: { isAnswer: false, comments: [], createdBy: 'user-1', createdAt: expect.any(String), isNew: true },
        });
      });

      test('THEN a single create operation is emitted', () => {
        expect(onOperation).toHaveBeenCalledExactlyOnceWith(
          expect.objectContaining({ type: 'createCanvasNode', label: 'Node own' }),
        );
      });

      test('THEN neither the copy nor its create operation carries formatting', () => {
        const copy = useCanvasStore
          .getState()
          .nodes.find((node) => node.data.label === 'Node own' && node.id !== 'own');

        expect(copy?.data).toMatchObject({ richLabel: undefined });
        expect(onOperation.mock.calls[0]?.[0]).not.toHaveProperty('richLabel');
      });
    });
  });

  describe('GIVEN an editor whose own node carries a formatted label', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('own', { createdBy: 'user-1', label: FORMATTED_TEXT, richLabel: FORMATTED_DOCUMENT })],
        edges: [],
        authors: {},
      });
      unsubscribers.push(subscribeCanvasOperations(onOperation));
    });

    describe('WHEN they rewrite the label as plain text', () => {
      beforeEach(() => {
        useCanvasStore.getState().updateNodeLabel('own', 'Plain');
      });

      test('THEN the formatting is cleared from the node', () => {
        expect(useCanvasStore.getState().nodes[0]).toMatchObject({ data: { label: 'Plain', richLabel: undefined } });
      });

      test('THEN a label operation without a formatting key is emitted', () => {
        expect(onOperation.mock.calls.map(([operation]) => operation)).toStrictEqual([
          { type: 'updateNodeLabel', id: 'own', label: 'Plain' },
        ]);
      });
    });

    describe('WHEN a change that only restyles the label is undone', () => {
      beforeEach(() => {
        useCanvasStore.getState().updateNodeLabel('own', FORMATTED_TEXT, RESTYLED_DOCUMENT);
        onOperation.mockClear();
        useCanvasStore.getState().undo();
      });

      test('THEN the original formatting comes back', () => {
        expect(useCanvasStore.getState().nodes[0]).toMatchObject({
          data: { label: FORMATTED_TEXT, richLabel: FORMATTED_DOCUMENT },
        });
      });

      test('THEN a label operation restoring the original formatting is replayed', () => {
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({
          type: 'updateNodeLabel',
          id: 'own',
          label: FORMATTED_TEXT,
          richLabel: FORMATTED_DOCUMENT,
        });
      });
    });

    describe('WHEN the undone restyle is redone', () => {
      beforeEach(() => {
        useCanvasStore.getState().updateNodeLabel('own', FORMATTED_TEXT, RESTYLED_DOCUMENT);
        useCanvasStore.getState().undo();
        onOperation.mockClear();
        useCanvasStore.getState().redo();
      });

      test('THEN the restyled formatting returns', () => {
        expect(useCanvasStore.getState().nodes[0]).toMatchObject({ data: { richLabel: RESTYLED_DOCUMENT } });
      });

      test('THEN a label operation carrying the restyled formatting is replayed', () => {
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({
          type: 'updateNodeLabel',
          id: 'own',
          label: FORMATTED_TEXT,
          richLabel: RESTYLED_DOCUMENT,
        });
      });
    });

    describe('WHEN the undone removal of the formatting is redone', () => {
      beforeEach(() => {
        useCanvasStore.getState().updateNodeLabel('own', FORMATTED_TEXT);
        useCanvasStore.getState().undo();
        onOperation.mockClear();
        useCanvasStore.getState().redo();
      });

      test('THEN a label operation without a formatting key is replayed', () => {
        expect(onOperation.mock.calls.map(([operation]) => operation)).toStrictEqual([
          { type: 'updateNodeLabel', id: 'own', label: FORMATTED_TEXT },
        ]);
      });
    });

    describe('WHEN they duplicate the formatted node', () => {
      beforeEach(() => {
        useCanvasStore.getState().duplicateNode('own');
      });

      test('THEN the copy carries the formatting over', () => {
        expect(useCanvasStore.getState().nodes.find((node) => node.id !== 'own')).toMatchObject({
          data: { label: FORMATTED_TEXT, richLabel: FORMATTED_DOCUMENT, comments: [] },
        });
      });

      test('THEN the create operation carries the formatting', () => {
        expect(onOperation).toHaveBeenCalledExactlyOnceWith(
          expect.objectContaining({ type: 'createCanvasNode', label: FORMATTED_TEXT, richLabel: FORMATTED_DOCUMENT }),
        );
      });
    });
  });

  describe('GIVEN the workspace owner in a canvas with a foreign node a member wrote and commented on', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', FULL_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [commentedForeignNode('foreign')],
        edges: [],
        authors: {},
      });
      unsubscribers.push(subscribeCanvasOperations(onOperation));
    });

    describe('WHEN they delete the foreign node', () => {
      beforeEach(() => {
        useCanvasStore.getState().deleteNode('foreign');
      });

      test('THEN the node is removed from state', () => {
        expect(useCanvasStore.getState().nodes).toHaveLength(0);
      });

      test('THEN a delete operation is emitted', () => {
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({ type: 'deleteNode', id: 'foreign' });
      });
    });

    describe('WHEN the deletion of the foreign node is undone', () => {
      beforeEach(() => {
        useCanvasStore.getState().deleteNode('foreign');
        onOperation.mockClear();
        useCanvasStore.getState().undo();
      });

      test('THEN the node and its comment come back with their authors and creation times', () => {
        expect(useCanvasStore.getState().nodes).toEqual([commentedForeignNode('foreign')]);
      });

      test('THEN the node and its comment are created again under their own ids', () => {
        expect(onOperation.mock.calls.map(([operation]) => operation)).toEqual([
          expect.objectContaining({ type: 'createCanvasNode', id: 'foreign' }),
          expect.objectContaining({ type: 'createComment', id: 'c-member', nodeId: 'foreign' }),
        ]);
      });
    });

    describe('WHEN they rename the foreign node', () => {
      beforeEach(() => {
        useCanvasStore.getState().updateNodeLabel('foreign', 'Curated');
      });

      test('THEN the label stays as its author wrote it', () => {
        expect(useCanvasStore.getState().nodes.find((node) => node.id === 'foreign')).toMatchObject({
          data: { label: 'Node foreign' },
        });
      });

      test('THEN nothing is emitted', () => {
        expect(onOperation).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN an editor with a node on the canvas but no loaded thread', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.setState({ nodes: [canvasNode('a')] });
      unsubscribers.push(subscribeCanvasOperations(onOperation));
    });

    describe('WHEN they try to add, connect or duplicate nodes', () => {
      beforeEach(() => {
        useCanvasStore.getState().addNode({ x: 0, y: 0 });
        useCanvasStore.getState().duplicateNode('a');
        useCanvasStore.getState().addReferenceNode({ x: 0, y: 0 }, referenceNode('ref').data);
        useCanvasStore
          .getState()
          .connectNodes({ source: 'a', target: 'b', sourceHandle: 'right', targetHandle: 'left' });
      });

      test('THEN only the existing node stays and nothing is emitted', () => {
        expect(useCanvasStore.getState().nodes).toEqual([canvasNode('a')]);
        expect(useCanvasStore.getState().edges).toHaveLength(0);
        expect(onOperation).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN a member without canvas edit access', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', READONLY_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('n1', { createdBy: 'user-1' }), canvasNode('n2', { createdBy: 'user-2' })],
        edges: [canvasEdge('e1', 'n1', 'n2')],
        authors: {},
      });
      unsubscribers.push(subscribeCanvasOperations(onOperation));
    });

    describe('WHEN they try to add a node or a reference', () => {
      beforeEach(() => {
        useCanvasStore.getState().addNode({ x: 0, y: 0 });
        useCanvasStore.getState().addReferenceNode({ x: 0, y: 0 }, referenceNode('ref').data);
      });

      test('THEN the state stays unchanged and nothing is emitted', () => {
        expect(useCanvasStore.getState().nodes).toHaveLength(2);
        expect(onOperation).not.toHaveBeenCalled();
      });
    });

    describe('WHEN they try to delete their own node with the delete key', () => {
      beforeEach(() => {
        useCanvasStore.getState().deleteElements(['n1'], []);
      });

      test('THEN the node stays in state and nothing is emitted', () => {
        expect(useCanvasStore.getState().nodes).toHaveLength(2);
        expect(onOperation).not.toHaveBeenCalled();
      });
    });

    describe('WHEN they try to drag a node', () => {
      beforeEach(() => {
        useCanvasStore
          .getState()
          .onNodesChange([{ type: 'position', id: 'n1', position: { x: 99, y: 99 }, dragging: true }]);
      });

      test('THEN the position stays unchanged', () => {
        expect(useCanvasStore.getState().nodes.find((node) => node.id === 'n1')).toMatchObject({
          position: { x: 0, y: 0 },
        });
      });
    });

    describe('WHEN they try to delete the edge with the delete key', () => {
      beforeEach(() => {
        useCanvasStore.getState().deleteElements([], ['e1']);
      });

      test('THEN the edge stays in state and nothing is emitted', () => {
        expect(useCanvasStore.getState().edges).toHaveLength(1);
        expect(onOperation).not.toHaveBeenCalled();
      });
    });

    describe('WHEN they try to comment', () => {
      beforeEach(() => {
        useCanvasStore.getState().addComment('n1', 'Sneaky comment');
      });

      test('THEN no comment appears and nothing is emitted', () => {
        expect(useCanvasStore.getState().nodes.find((node) => node.id === 'n1')).toMatchObject({
          data: { comments: [] },
        });
        expect(onOperation).not.toHaveBeenCalled();
      });
    });

    describe('WHEN they try to delete the edge directly', () => {
      beforeEach(() => {
        useCanvasStore.getState().deleteEdge('e1');
      });

      test('THEN the edge stays and nothing is emitted', () => {
        expect(useCanvasStore.getState().edges).toHaveLength(1);
        expect(onOperation).not.toHaveBeenCalled();
      });
    });

    describe('WHEN they try to connect the nodes', () => {
      beforeEach(() => {
        useCanvasStore.getState().setPendingConnection('n1');
        useCanvasStore
          .getState()
          .connectNodes({ source: 'n1', target: 'n2', sourceHandle: 'right', targetHandle: 'left' });
      });

      test('THEN nothing is emitted and the pending connection resets', () => {
        expect(useCanvasStore.getState().edges).toHaveLength(1);
        expect(useCanvasStore.getState().pendingConnection).toBeNull();
        expect(onOperation).not.toHaveBeenCalled();
      });
    });

    describe('WHEN they try to change a status or the answer', () => {
      beforeEach(() => {
        useCanvasStore.getState().setNodeStatus('n1', 'valid');
        useCanvasStore.getState().setNodeAnswer('n1');
      });

      test('THEN the node stays untouched and nothing is emitted', () => {
        expect(useCanvasStore.getState().nodes.find((node) => node.id === 'n1')).toMatchObject({
          data: { status: null, isAnswer: false },
        });
        expect(onOperation).not.toHaveBeenCalled();
      });
    });

    describe('WHEN they try to duplicate their own node', () => {
      beforeEach(() => {
        useCanvasStore.getState().duplicateNode('n1');
      });

      test('THEN no copy appears and nothing is emitted', () => {
        expect(useCanvasStore.getState().nodes).toHaveLength(2);
        expect(onOperation).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN a commenter on a node with a discussion', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', COMMENT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('n1', { comments: REPLIED_THREAD })],
        edges: [],
        authors: {},
      });
      unsubscribers.push(subscribeCanvasOperations(onOperation));
    });

    describe('WHEN they reply to the opening comment', () => {
      beforeEach(() => {
        useCanvasStore.getState().addComment('n1', 'Agreed', undefined, 'c1');
      });

      test('THEN the reply is added under that comment and saved with it', () => {
        expect(storedNode('n1')?.data.comments).toEqual([
          ...REPLIED_THREAD,
          expect.objectContaining({ text: 'Agreed', authorId: 'user-1', parentId: 'c1' }),
        ]);
        expect(onOperation).toHaveBeenCalledExactlyOnceWith(
          expect.objectContaining({ type: 'createComment', nodeId: 'n1', text: 'Agreed', parentId: 'c1' }),
        );
      });
    });

    describe('WHEN they reply to a reply or to a comment that is gone', () => {
      beforeEach(() => {
        useCanvasStore.getState().addComment('n1', 'Nested', undefined, 'r1');
        useCanvasStore.getState().addComment('n1', 'Lost', undefined, 'c-gone');
      });

      test('THEN nothing is added and nothing is emitted', () => {
        expect(storedNode('n1')?.data.comments).toEqual(REPLIED_THREAD);
        expect(onOperation).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN a commenter whose own comment has a reply', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', COMMENT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('n1', { comments: OWN_REPLIED_COMMENT })],
        edges: [],
        authors: {},
      });
      unsubscribers.push(subscribeCanvasOperations(onOperation));
    });

    describe('WHEN they delete the comment', () => {
      beforeEach(() => {
        useCanvasStore.getState().deleteComment('n1', 'c1');
      });

      test('THEN it turns into a deleted mark without text and the reply stays under it', () => {
        expect(storedNode('n1')?.data.comments).toEqual([
          { ...OWN_REPLIED_COMMENT[0], text: '', richText: undefined, deletedAt: expect.any(String) },
          OWN_REPLIED_COMMENT[1],
        ]);
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({ type: 'deleteComment', id: 'c1' });
      });
    });

    describe('WHEN they delete the comment and undo it', () => {
      beforeEach(() => {
        useCanvasStore.getState().deleteComment('n1', 'c1');
        onOperation.mockClear();
        useCanvasStore.getState().undo();
      });

      test('THEN the comment comes back as it was, without an edited mark, restored from its kept copy', () => {
        expect(storedNode('n1')?.data.comments).toEqual(OWN_REPLIED_COMMENT);
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({ type: 'restoreComment', id: 'c1', nodeId: 'n1' });
      });
    });

    describe('WHEN they delete the comment and then try to rewrite or delete the mark', () => {
      beforeEach(() => {
        useCanvasStore.getState().deleteComment('n1', 'c1');
        onOperation.mockClear();
        useCanvasStore.getState().updateComment('n1', 'c1', 'Back again');
        useCanvasStore.getState().deleteComment('n1', 'c1');
      });

      test('THEN the mark stays as it is and nothing is emitted', () => {
        expect(storedNode('n1')?.data.comments).toEqual([
          expect.objectContaining({ text: '', deletedAt: expect.any(String) }),
          OWN_REPLIED_COMMENT[1],
        ]);
        expect(onOperation).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN a viewer looking at their own earlier comment', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', READONLY_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('n1', { comments: [comment('c-own')] })],
        edges: [],
        authors: {},
      });
      unsubscribers.push(subscribeCanvasOperations(onOperation));
    });

    describe('WHEN they try to delete it', () => {
      beforeEach(() => {
        useCanvasStore.getState().deleteComment('n1', 'c-own');
      });

      test('THEN the comment stays and nothing is emitted', () => {
        expect(useCanvasStore.getState().nodes[0]?.data.comments).toEqual([comment('c-own')]);
        expect(onOperation).not.toHaveBeenCalled();
      });
    });

    describe('WHEN they try to rewrite it', () => {
      beforeEach(() => {
        useCanvasStore.getState().updateComment('n1', 'c-own', 'Reworded');
      });

      test('THEN the comment stays and nothing is emitted', () => {
        expect(useCanvasStore.getState().nodes[0]?.data.comments).toEqual([comment('c-own')]);
        expect(onOperation).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN a commenter without edit access', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', COMMENT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [
          canvasNode('n1', {
            comments: [
              comment('c-own', { text: 'mine' }),
              comment('c-foreign', { text: 'theirs', authorId: 'user-2' }),
            ],
          }),
        ],
        edges: [],
        authors: {},
      });
      unsubscribers.push(subscribeCanvasOperations(onOperation));
    });

    describe('WHEN they add a comment', () => {
      beforeEach(() => {
        useCanvasStore.getState().addComment('n1', 'Nice catch');
      });

      test('THEN the comment appears with their authorship', () => {
        const node = useCanvasStore.getState().nodes.find((candidate) => candidate.id === 'n1');

        expect(node).toMatchObject({
          data: {
            comments: [
              comment('c-own', { text: 'mine' }),
              comment('c-foreign', { text: 'theirs', authorId: 'user-2' }),
              expect.objectContaining({ text: 'Nice catch', authorId: 'user-1', createdAt: expect.any(String) }),
            ],
          },
        });
      });

      test('THEN a create comment operation is emitted', () => {
        expect(onOperation).toHaveBeenCalledExactlyOnceWith(
          expect.objectContaining({ type: 'createComment', nodeId: 'n1', text: 'Nice catch' }),
        );
      });

      test('THEN neither the comment nor its operation carries formatting', () => {
        expect(useCanvasStore.getState().nodes[0]?.data).toMatchObject({
          comments: expect.arrayContaining([expect.objectContaining({ text: 'Nice catch', richText: undefined })]),
        });
        expect(onOperation.mock.calls[0]?.[0]).not.toHaveProperty('richText');
      });
    });

    describe('WHEN they add a formatted comment', () => {
      beforeEach(() => {
        useCanvasStore.getState().addComment('n1', FORMATTED_TEXT, FORMATTED_DOCUMENT);
      });

      test('THEN the comment keeps its formatting and their authorship', () => {
        expect(useCanvasStore.getState().nodes[0]).toMatchObject({
          data: {
            comments: [
              comment('c-own', { text: 'mine' }),
              comment('c-foreign', { text: 'theirs', authorId: 'user-2' }),
              expect.objectContaining({ text: FORMATTED_TEXT, richText: FORMATTED_DOCUMENT, authorId: 'user-1' }),
            ],
          },
        });
      });

      test('THEN a create comment operation carrying the formatting is emitted', () => {
        expect(onOperation).toHaveBeenCalledExactlyOnceWith(
          expect.objectContaining({
            type: 'createComment',
            nodeId: 'n1',
            text: FORMATTED_TEXT,
            richText: FORMATTED_DOCUMENT,
          }),
        );
      });
    });

    describe('WHEN they rewrite their own comment', () => {
      beforeEach(() => {
        useCanvasStore.getState().updateComment('n1', 'c-own', FORMATTED_TEXT, FORMATTED_DOCUMENT);
      });

      test('THEN the comment takes the new text and is marked edited', () => {
        expect(useCanvasStore.getState().nodes[0]?.data.comments).toEqual([
          { ...comment('c-own'), text: FORMATTED_TEXT, richText: FORMATTED_DOCUMENT, editedAt: expect.any(String) },
          comment('c-foreign', { text: 'theirs', authorId: 'user-2' }),
        ]);
      });

      test('THEN a rewrite operation is emitted', () => {
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({
          type: 'updateComment',
          id: 'c-own',
          nodeId: 'n1',
          text: FORMATTED_TEXT,
          richText: FORMATTED_DOCUMENT,
        });
      });
    });

    describe("WHEN they rewrite someone else's comment", () => {
      beforeEach(() => {
        useCanvasStore.getState().updateComment('n1', 'c-foreign', 'Overwritten');
      });

      test('THEN the comment stays and nothing is emitted', () => {
        expect(useCanvasStore.getState().nodes[0]?.data.comments).toEqual([
          comment('c-own', { text: 'mine' }),
          comment('c-foreign', { text: 'theirs', authorId: 'user-2' }),
        ]);
        expect(onOperation).not.toHaveBeenCalled();
      });
    });

    describe('WHEN a rewrite of their own comment is undone', () => {
      beforeEach(() => {
        useCanvasStore.getState().updateComment('n1', 'c-own', 'Reworded');
        onOperation.mockClear();
        useCanvasStore.getState().undo();
      });

      test('THEN the earlier text comes back, still marked edited, and the rewrite is replayed', () => {
        expect(useCanvasStore.getState().nodes[0]?.data.comments).toEqual([
          { ...comment('c-own', { text: 'mine' }), editedAt: expect.any(String) },
          comment('c-foreign', { text: 'theirs', authorId: 'user-2' }),
        ]);
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({
          type: 'updateComment',
          id: 'c-own',
          nodeId: 'n1',
          text: 'mine',
        });
      });
    });

    describe('WHEN they delete their own comment', () => {
      beforeEach(() => {
        useCanvasStore.getState().deleteComment('n1', 'c-own');
      });

      test('THEN the comment is removed', () => {
        expect(useCanvasStore.getState().nodes.find((node) => node.id === 'n1')).toMatchObject({
          data: { comments: [comment('c-foreign', { text: 'theirs', authorId: 'user-2' })] },
        });
      });

      test('THEN a delete comment operation is emitted', () => {
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({ type: 'deleteComment', id: 'c-own' });
      });
    });

    describe('WHEN the deletion of their own comment is undone', () => {
      beforeEach(() => {
        useCanvasStore.getState().deleteComment('n1', 'c-own');
        onOperation.mockClear();
        useCanvasStore.getState().undo();
      });

      test('THEN the comment comes back with its author and creation time', () => {
        expect(useCanvasStore.getState().nodes[0]?.data.comments).toEqual([
          comment('c-own', { text: 'mine' }),
          comment('c-foreign', { text: 'theirs', authorId: 'user-2' }),
        ]);
      });

      test('THEN the comment is created again under its own id', () => {
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({
          type: 'createComment',
          id: 'c-own',
          nodeId: 'n1',
          text: 'mine',
        });
      });
    });

    describe("WHEN they delete someone else's comment", () => {
      beforeEach(() => {
        useCanvasStore.getState().deleteComment('n1', 'c-foreign');
      });

      test('THEN the comment stays and nothing is emitted', () => {
        const node = useCanvasStore.getState().nodes.find((candidate) => candidate.id === 'n1');

        expect(node).toMatchObject({
          data: {
            comments: [
              comment('c-own', { text: 'mine' }),
              comment('c-foreign', { text: 'theirs', authorId: 'user-2' }),
            ],
          },
        });
        expect(onOperation).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN an editor whose own node already holds written text next to their reference', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('own', { createdBy: 'user-1' }), referenceNode('ref', { createdBy: 'user-1' })],
        edges: [],
        authors: {},
      });
      useCanvasStore.getState().updateNodeLabel('own', 'Rewritten');
      unsubscribers.push(subscribeCanvasOperations(onOperation));
    });

    describe('WHEN the rewrite is undone', () => {
      beforeEach(() => {
        useCanvasStore.getState().undo();
      });

      test('THEN the earlier text comes back marked edited', () => {
        expect(useCanvasStore.getState().nodes[0]?.data).toMatchObject({
          label: 'Node own',
          editedAt: expect.any(String),
          editedBy: 'user-1',
        });
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({ type: 'updateNodeLabel', id: 'own', label: 'Node own' });
      });

      test('THEN the reference beside it is not marked edited', () => {
        expect(useCanvasStore.getState().nodes[1]?.data).not.toHaveProperty('editedAt');
      });
    });
  });

  describe('GIVEN an editor who wrote the first text of a fresh node', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('own', { createdBy: 'user-1', label: '' })],
        edges: [],
        authors: {},
      });
      useCanvasStore.getState().updateNodeLabel('own', 'First thought');
    });

    describe('WHEN the first text is undone', () => {
      beforeEach(() => {
        useCanvasStore.getState().undo();
      });

      test('THEN the node is empty again and marked edited, as the database records it', () => {
        expect(useCanvasStore.getState().nodes[0]?.data).toMatchObject({ label: '', editedAt: expect.any(String) });
      });
    });

    describe('WHEN the first text is undone and redone', () => {
      beforeEach(() => {
        useCanvasStore.getState().undo();
        useCanvasStore.getState().redo();
      });

      test('THEN the text comes back still marked edited', () => {
        expect(useCanvasStore.getState().nodes[0]?.data).toMatchObject({
          label: 'First thought',
          editedAt: expect.any(String),
        });
      });
    });
  });

  describe('GIVEN a canvas loaded with the workspace authors', () => {
    beforeEach(() => {
      useCanvasStore.getState().loadCanvas(THREAD_ID, CANVAS_CONTENT);
    });

    describe('WHEN the store is read', () => {
      test('THEN the authors are available by id', () => {
        expect(useCanvasStore.getState().authors).toEqual(CANVAS_AUTHORS);
      });
    });

    describe('WHEN the canvas is cleared', () => {
      beforeEach(() => {
        useCanvasStore.getState().clearCanvas();
      });

      test('THEN no authors are kept', () => {
        expect(useCanvasStore.getState().authors).toEqual({});
      });
    });
  });

  describe('GIVEN a canvas with a question node, a chain under it and a node nothing leads to', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [questionNode('q'), canvasNode('n1', { status: 'valid' }), canvasNode('n2'), canvasNode('n3')],
        edges: [canvasEdge('e-q1', 'q', 'n1'), canvasEdge('e-12', 'n1', 'n2')],
        authors: {},
      });
      unsubscribers.push(subscribeCanvasOperations(onOperation));
    });

    describe('WHEN the child of a valid node is marked valid', () => {
      beforeEach(() => {
        useCanvasStore.getState().setNodeStatus('n2', 'valid');
      });

      test('THEN its status updates', () => {
        expect(useCanvasStore.getState().nodes.find((node) => node.id === 'n2')).toMatchObject({
          data: { status: 'valid' },
        });
      });

      test('THEN a status operation is emitted', () => {
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({ type: 'updateNodeStatus', id: 'n2', status: 'valid' });
      });
    });

    describe('WHEN the node nothing leads to is marked valid', () => {
      beforeEach(() => {
        useCanvasStore.getState().setNodeStatus('n3', 'valid');
      });

      test('THEN it is marked valid without a path from the question', () => {
        expect(useCanvasStore.getState().nodes.find((node) => node.id === 'n3')).toMatchObject({
          data: { status: 'valid' },
        });
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({ type: 'updateNodeStatus', id: 'n3', status: 'valid' });
      });
    });

    describe('WHEN an already valid node is marked valid again', () => {
      beforeEach(() => {
        useCanvasStore.getState().setNodeStatus('n1', 'valid');
      });

      test('THEN the status toggles off', () => {
        expect(useCanvasStore.getState().nodes.find((node) => node.id === 'n1')).toMatchObject({
          data: { status: null },
        });
      });

      test('THEN a status reset operation is emitted', () => {
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({ type: 'updateNodeStatus', id: 'n1', status: null });
      });
    });

    describe('WHEN the node nothing leads to is marked invalid', () => {
      beforeEach(() => {
        useCanvasStore.getState().setNodeStatus('n3', 'invalid');
      });

      test('THEN the status applies', () => {
        expect(useCanvasStore.getState().nodes.find((node) => node.id === 'n3')).toMatchObject({
          data: { status: 'invalid' },
        });
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({ type: 'updateNodeStatus', id: 'n3', status: 'invalid' });
      });
    });

    describe('WHEN a node in the chain is marked as the answer', () => {
      beforeEach(() => {
        useCanvasStore.getState().setNodeAnswer('n2');
      });

      test('THEN it becomes the answer', () => {
        expect(useCanvasStore.getState().nodes.find((node) => node.id === 'n2')).toMatchObject({
          data: { isAnswer: true },
        });
      });

      test('THEN an answer operation is emitted', () => {
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({ type: 'updateNodeAnswer', id: 'n2', isAnswer: true });
      });
    });

    describe('WHEN the answer moves to another node', () => {
      beforeEach(() => {
        useCanvasStore.getState().setNodeAnswer('n2');
        useCanvasStore.getState().setNodeAnswer('n1');
      });

      test('THEN the previous answer clears', () => {
        expect(useCanvasStore.getState().nodes.find((node) => node.id === 'n1')).toMatchObject({
          data: { isAnswer: true },
        });
        expect(useCanvasStore.getState().nodes.find((node) => node.id === 'n2')).toMatchObject({
          data: { isAnswer: false },
        });
      });

      test('THEN answer updates are emitted for both nodes', () => {
        const answerOps = onOperation.mock.calls
          .map(([operation]) => operation)
          .filter((operation) => operation.type === 'updateNodeAnswer');

        expect(answerOps).toContainEqual({ type: 'updateNodeAnswer', id: 'n1', isAnswer: true });
        expect(answerOps).toContainEqual({ type: 'updateNodeAnswer', id: 'n2', isAnswer: false });
      });
    });

    describe('WHEN the node nothing leads to is marked as the answer', () => {
      beforeEach(() => {
        useCanvasStore.getState().setNodeAnswer('n3');
      });

      test('THEN it becomes the answer without any other condition', () => {
        expect(useCanvasStore.getState().nodes.find((node) => node.id === 'n3')).toMatchObject({
          data: { isAnswer: true },
        });
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({ type: 'updateNodeAnswer', id: 'n3', isAnswer: true });
      });
    });

    describe('WHEN the answer is toggled off after the node above it lost its verdict', () => {
      beforeEach(() => {
        useCanvasStore.getState().setNodeAnswer('n2');
        useCanvasStore.getState().setNodeStatus('n1', 'valid');
        onOperation.mockClear();
        useCanvasStore.getState().setNodeAnswer('n2');
      });

      test('THEN the answer clears', () => {
        expect(useCanvasStore.getState().nodes.find((node) => node.id === 'n2')).toMatchObject({
          data: { isAnswer: false },
        });
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({ type: 'updateNodeAnswer', id: 'n2', isAnswer: false });
      });
    });

    describe('WHEN the question node is deleted', () => {
      beforeEach(() => {
        useCanvasStore.getState().deleteNode('q');
      });

      test('THEN it stays and nothing is emitted', () => {
        expect(useCanvasStore.getState().nodes.find((node) => node.id === 'q')).toBeDefined();
        expect(onOperation).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN an editor on a canvas with their own answer, a valid node and an invalid node', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [
          questionNode('q'),
          canvasNode('answer', { isAnswer: true, createdBy: 'user-1' }),
          canvasNode('good', { status: 'valid' }),
          canvasNode('wrong', { status: 'invalid' }),
        ],
        edges: [canvasEdge('e-qa', 'q', 'answer')],
        authors: {},
      });
      unsubscribers.push(subscribeCanvasOperations(onOperation));
    });

    describe('WHEN they ask to mark the answer valid', () => {
      beforeEach(() => {
        useCanvasStore.getState().markNodeStatus('answer', 'valid');
      });

      test('THEN a confirmation is pending for the answer', () => {
        expect(useCanvasStore.getState().pendingAnswerChange).toStrictEqual({ nodeId: 'answer', change: 'valid' });
      });

      test('THEN the answer stays untouched and nothing is emitted', () => {
        expect(storedNode('answer')).toMatchObject({ data: { status: null, isAnswer: true } });
        expect(onOperation).not.toHaveBeenCalled();
      });
    });

    describe('WHEN they ask to mark the answer invalid', () => {
      beforeEach(() => {
        useCanvasStore.getState().markNodeStatus('answer', 'invalid');
      });

      test('THEN a confirmation is pending and nothing changes yet', () => {
        expect(useCanvasStore.getState().pendingAnswerChange).toStrictEqual({ nodeId: 'answer', change: 'invalid' });
        expect(storedNode('answer')).toMatchObject({ data: { status: null, isAnswer: true } });
        expect(onOperation).not.toHaveBeenCalled();
      });
    });

    describe('WHEN they ask to unmark the answer', () => {
      beforeEach(() => {
        useCanvasStore.getState().markNodeAnswer('answer');
      });

      test('THEN a confirmation is pending and nothing changes yet', () => {
        expect(useCanvasStore.getState().pendingAnswerChange).toStrictEqual({ nodeId: 'answer', change: 'unmark' });
        expect(storedNode('answer')).toMatchObject({ data: { isAnswer: true } });
        expect(onOperation).not.toHaveBeenCalled();
      });
    });

    describe('WHEN they ask twice to mark the valid node invalid', () => {
      beforeEach(() => {
        useCanvasStore.getState().markNodeStatus('good', 'invalid');
        useCanvasStore.getState().markNodeStatus('good', 'invalid');
      });

      test('THEN the verdict toggles at once without a confirmation', () => {
        expect(storedNode('good')).toMatchObject({ data: { status: null } });
        expect(useCanvasStore.getState().pendingAnswerChange).toBeNull();
        expect(onOperation.mock.calls.map(([operation]) => operation)).toStrictEqual([
          { type: 'updateNodeStatus', id: 'good', status: 'invalid' },
          { type: 'updateNodeStatus', id: 'good', status: null },
        ]);
      });
    });

    describe('WHEN they mark the invalid node as the answer', () => {
      beforeEach(() => {
        useCanvasStore.getState().markNodeAnswer('wrong');
      });

      test('THEN it becomes the answer at once without its verdict and the old answer clears', () => {
        expect(useCanvasStore.getState().pendingAnswerChange).toBeNull();
        expect(storedNode('wrong')).toMatchObject({ data: { status: null, isAnswer: true } });
        expect(storedNode('answer')).toMatchObject({ data: { isAnswer: false } });
      });

      test('THEN the verdict reset and both answer changes are emitted', () => {
        expect(onOperation.mock.calls.map(([operation]) => operation)).toStrictEqual([
          { type: 'updateNodeStatus', id: 'wrong', status: null },
          { type: 'updateNodeAnswer', id: 'answer', isAnswer: false },
          { type: 'updateNodeAnswer', id: 'wrong', isAnswer: true },
        ]);
      });
    });

    describe('WHEN they mark the valid node as the answer', () => {
      beforeEach(() => {
        useCanvasStore.getState().markNodeAnswer('good');
      });

      test('THEN the answer replaces its valid verdict', () => {
        expect(storedNode('good')).toMatchObject({ data: { status: null, isAnswer: true } });
      });
    });

    describe('WHEN marking the answer valid is confirmed', () => {
      beforeEach(() => {
        useCanvasStore.getState().markNodeStatus('answer', 'valid');
        useCanvasStore.getState().confirmAnswerChange();
      });

      test('THEN it is valid, no longer the answer, and no confirmation is pending', () => {
        expect(storedNode('answer')).toMatchObject({ data: { status: 'valid', isAnswer: false } });
        expect(useCanvasStore.getState().pendingAnswerChange).toBeNull();
      });

      test('THEN a status and an answer operation are emitted', () => {
        expect(onOperation.mock.calls.map(([operation]) => operation)).toStrictEqual([
          { type: 'updateNodeStatus', id: 'answer', status: 'valid' },
          { type: 'updateNodeAnswer', id: 'answer', isAnswer: false },
        ]);
      });
    });

    describe('WHEN marking the answer invalid is confirmed', () => {
      beforeEach(() => {
        useCanvasStore.getState().markNodeStatus('answer', 'invalid');
        useCanvasStore.getState().confirmAnswerChange();
      });

      test('THEN it is invalid and no longer the answer', () => {
        expect(storedNode('answer')).toMatchObject({ data: { status: 'invalid', isAnswer: false } });
      });

      test('THEN a status and an answer operation are emitted', () => {
        expect(onOperation.mock.calls.map(([operation]) => operation)).toStrictEqual([
          { type: 'updateNodeStatus', id: 'answer', status: 'invalid' },
          { type: 'updateNodeAnswer', id: 'answer', isAnswer: false },
        ]);
      });
    });

    describe('WHEN unmarking the answer is confirmed', () => {
      beforeEach(() => {
        useCanvasStore.getState().markNodeAnswer('answer');
        useCanvasStore.getState().confirmAnswerChange();
      });

      test('THEN the node has no verdict and is no longer the answer', () => {
        expect(storedNode('answer')).toMatchObject({ data: { status: null, isAnswer: false } });
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({
          type: 'updateNodeAnswer',
          id: 'answer',
          isAnswer: false,
        });
      });
    });

    describe('WHEN a confirmed change of the answer is undone', () => {
      beforeEach(() => {
        useCanvasStore.getState().markNodeStatus('answer', 'invalid');
        useCanvasStore.getState().confirmAnswerChange();
        onOperation.mockClear();
        useCanvasStore.getState().undo();
      });

      test('THEN one step brings back the answer without a verdict', () => {
        expect(storedNode('answer')).toMatchObject({ data: { status: null, isAnswer: true } });
      });

      test('THEN both changes are replayed', () => {
        expect(onOperation.mock.calls.map(([operation]) => operation)).toStrictEqual([
          { type: 'updateNodeStatus', id: 'answer', status: null },
          { type: 'updateNodeAnswer', id: 'answer', isAnswer: true },
        ]);
      });
    });

    describe('WHEN the pending change is cancelled', () => {
      beforeEach(() => {
        useCanvasStore.getState().markNodeStatus('answer', 'valid');
        useCanvasStore.getState().cancelAnswerChange();
      });

      test('THEN nothing is pending, the answer stays and nothing is emitted', () => {
        expect(useCanvasStore.getState().pendingAnswerChange).toBeNull();
        expect(storedNode('answer')).toMatchObject({ data: { status: null, isAnswer: true } });
        expect(onOperation).not.toHaveBeenCalled();
      });
    });

    describe('WHEN the answer is deleted before the change is confirmed', () => {
      beforeEach(() => {
        useCanvasStore.getState().markNodeAnswer('answer');
        useCanvasStore.getState().deleteNode('answer');
        onOperation.mockClear();
        useCanvasStore.getState().confirmAnswerChange();
      });

      test('THEN the confirmation does nothing', () => {
        expect(useCanvasStore.getState().pendingAnswerChange).toBeNull();
        expect(onOperation).not.toHaveBeenCalled();
      });
    });

    describe('WHEN all overlays close while a change is pending and a menu is open', () => {
      beforeEach(() => {
        useCanvasStore.getState().markNodeStatus('answer', 'invalid');
        useCanvasStore.getState().setContextMenu(OPEN_NODE_MENU);
        useCanvasStore.getState().closeAllOverlays();
      });

      test('THEN nothing is pending and no menu is left', () => {
        expect(useCanvasStore.getState().pendingAnswerChange).toBeNull();
        expect(useCanvasStore.getState().contextMenu).toBeNull();
      });
    });
  });

  describe('GIVEN an editor on a canvas whose answer was saved as invalid earlier', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('answer', { isAnswer: true, status: 'invalid' })],
        edges: [],
        authors: {},
      });
      unsubscribers.push(subscribeCanvasOperations(onOperation));
    });

    describe('WHEN marking it invalid is confirmed', () => {
      beforeEach(() => {
        useCanvasStore.getState().markNodeStatus('answer', 'invalid');
        useCanvasStore.getState().confirmAnswerChange();
      });

      test('THEN it keeps the invalid verdict and only the answer is cleared', () => {
        expect(storedNode('answer')).toMatchObject({ data: { status: 'invalid', isAnswer: false } });
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({
          type: 'updateNodeAnswer',
          id: 'answer',
          isAnswer: false,
        });
      });
    });
  });

  describe('GIVEN a viewer on a canvas with an answer', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', READONLY_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('answer', { isAnswer: true })],
        edges: [],
        authors: {},
      });
      unsubscribers.push(subscribeCanvasOperations(onOperation));
    });

    describe('WHEN they ask to change or unmark the answer', () => {
      beforeEach(() => {
        useCanvasStore.getState().markNodeStatus('answer', 'invalid');
        useCanvasStore.getState().markNodeAnswer('answer');
      });

      test('THEN no confirmation opens and nothing changes', () => {
        expect(useCanvasStore.getState().pendingAnswerChange).toBeNull();
        expect(storedNode('answer')).toMatchObject({ data: { status: null, isAnswer: true } });
        expect(onOperation).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN an editor with a claim linked from the question and a claim that speaks against it', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [questionNode('q'), canvasNode('claim'), canvasNode('doubt')],
        edges: [canvasEdge('e-q', 'q', 'claim')],
        authors: {},
      });
      unsubscribers.push(subscribeCanvasOperations(onOperation));
    });

    describe('WHEN they connect the doubt to the claim as an objection', () => {
      beforeEach(() => {
        useCanvasStore
          .getState()
          .connectNodes({ source: 'doubt', target: 'claim', sourceHandle: 'top', targetHandle: 'bottom' }, 'objection');
      });

      test('THEN the objection runs from the objecting node to its target and keeps its kind', () => {
        expect(useCanvasStore.getState().edges[1]).toMatchObject({
          source: 'doubt',
          target: 'claim',
          data: { kind: 'objection' },
        });
        expect(onOperation).toHaveBeenCalledExactlyOnceWith(
          expect.objectContaining({ type: 'createEdge', source: 'doubt', target: 'claim', kind: 'objection' }),
        );
      });

      test('THEN no verdict changes', () => {
        expect(useCanvasStore.getState().nodes.map((node) => node.data.status ?? null)).toEqual([null, null, null]);
      });
    });

    describe('WHEN they draw an ordinary line and an objection between the same two nodes', () => {
      beforeEach(() => {
        useCanvasStore
          .getState()
          .connectNodes({ source: 'doubt', target: 'claim', sourceHandle: null, targetHandle: null });
        useCanvasStore
          .getState()
          .connectNodes({ source: 'doubt', target: 'claim', sourceHandle: null, targetHandle: null }, 'objection');
      });

      test('THEN both lines exist side by side', () => {
        expect(useCanvasStore.getState().edges.map((edge) => edge.data?.kind)).toEqual([
          undefined,
          'ordinary',
          'objection',
        ]);
      });
    });

    describe('WHEN they draw the same objection twice', () => {
      beforeEach(() => {
        useCanvasStore
          .getState()
          .connectNodes({ source: 'doubt', target: 'claim', sourceHandle: null, targetHandle: null }, 'objection');
        useCanvasStore
          .getState()
          .connectNodes({ source: 'doubt', target: 'claim', sourceHandle: null, targetHandle: null }, 'objection');
      });

      test('THEN only one objection is kept', () => {
        expect(useCanvasStore.getState().edges).toHaveLength(2);
      });
    });

    describe('WHEN they try to object to the question or let the question object', () => {
      beforeEach(() => {
        useCanvasStore
          .getState()
          .connectNodes({ source: 'doubt', target: 'q', sourceHandle: null, targetHandle: null }, 'objection');
        useCanvasStore
          .getState()
          .connectNodes({ source: 'q', target: 'doubt', sourceHandle: null, targetHandle: null }, 'objection');
      });

      test('THEN no objection is drawn and nothing is emitted', () => {
        expect(useCanvasStore.getState().edges).toHaveLength(1);
        expect(onOperation).not.toHaveBeenCalled();
      });
    });

    describe('WHEN they undo and redo an objection', () => {
      beforeEach(() => {
        useCanvasStore
          .getState()
          .connectNodes({ source: 'doubt', target: 'claim', sourceHandle: null, targetHandle: null }, 'objection');
        useCanvasStore.getState().undo();
        onOperation.mockClear();
        useCanvasStore.getState().redo();
      });

      test('THEN the objection comes back as an objection', () => {
        expect(useCanvasStore.getState().edges[1]).toMatchObject({ data: { kind: 'objection' } });
        expect(onOperation).toHaveBeenCalledExactlyOnceWith(
          expect.objectContaining({ type: 'createEdge', kind: 'objection' }),
        );
      });
    });
  });

  describe('GIVEN an editor on an answered canvas where a valid node objects to a claim', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [
          canvasNode('answer', { isAnswer: true }),
          canvasNode('claim'),
          canvasNode('doubt', { status: 'valid', createdBy: 'user-1' }),
        ],
        edges: [objectionEdge('o1', 'doubt', 'claim')],
        authors: {},
      });
    });

    describe('WHEN they mark the objecting node invalid', () => {
      beforeEach(() => {
        useCanvasStore.getState().markNodeStatus('doubt', 'invalid');
      });

      test('THEN the verdict changes at once and nothing asks or changes the answer', () => {
        expect(useCanvasStore.getState().pendingAnswerChange).toBeNull();
        expect(useCanvasStore.getState().nodes.map((node) => [node.id, node.data.status, node.data.isAnswer])).toEqual([
          ['answer', null, true],
          ['claim', null, false],
          ['doubt', 'invalid', false],
        ]);
      });
    });

    describe('WHEN they delete the valid objecting node', () => {
      beforeEach(() => {
        useCanvasStore.getState().deleteNode('doubt');
      });

      test('THEN it is gone with its line and nothing asks or changes the answer', () => {
        expect(useCanvasStore.getState().pendingAnswerChange).toBeNull();
        expect(useCanvasStore.getState().edges).toEqual([]);
        expect(useCanvasStore.getState().nodes.map((node) => [node.id, node.data.isAnswer])).toEqual([
          ['answer', true],
          ['claim', false],
        ]);
      });
    });

    describe('WHEN they clear the verdict of the valid objecting node', () => {
      beforeEach(() => {
        useCanvasStore.getState().markNodeStatus('doubt', 'valid');
      });

      test('THEN the verdict is gone at once and nothing asks or changes the answer', () => {
        expect(useCanvasStore.getState().pendingAnswerChange).toBeNull();
        expect(useCanvasStore.getState().nodes.map((node) => [node.id, node.data.status, node.data.isAnswer])).toEqual([
          ['answer', null, true],
          ['claim', null, false],
          ['doubt', null, false],
        ]);
      });
    });
  });

  describe('GIVEN an editor with a claim and a reference to a node on another canvas', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('claim'), referenceNode('ref')],
        edges: [],
        authors: {},
      });
      unsubscribers.push(subscribeCanvasOperations(onOperation));
    });

    describe('WHEN the reference objects to the claim and the claim objects back', () => {
      beforeEach(() => {
        useCanvasStore
          .getState()
          .connectNodes({ source: 'ref', target: 'claim', sourceHandle: null, targetHandle: null }, 'objection');
        useCanvasStore
          .getState()
          .connectNodes({ source: 'claim', target: 'ref', sourceHandle: null, targetHandle: null }, 'objection');
      });

      test('THEN both objections are drawn and saved', () => {
        expect(useCanvasStore.getState().edges).toEqual([
          expect.objectContaining({ source: 'ref', target: 'claim', data: { kind: 'objection' } }),
          expect.objectContaining({ source: 'claim', target: 'ref', data: { kind: 'objection' } }),
        ]);
        expect(onOperation).toHaveBeenCalledWith(
          expect.objectContaining({ type: 'createEdge', source: 'ref', target: 'claim', kind: 'objection' }),
        );
        expect(onOperation).toHaveBeenCalledWith(
          expect.objectContaining({ type: 'createEdge', source: 'claim', target: 'ref', kind: 'objection' }),
        );
      });
    });
  });

  describe('GIVEN an editor with an ordinary line and an objection running the other way', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('a'), canvasNode('b')],
        edges: [canvasEdge('ab', 'a', 'b'), objectionEdge('ba', 'b', 'a')],
        authors: {},
      });
    });

    describe('WHEN they delete the objection', () => {
      beforeEach(() => {
        useCanvasStore.getState().deleteEdge('ba');
      });

      test('THEN the ordinary line stays', () => {
        expect(useCanvasStore.getState().edges).toEqual([canvasEdge('ab', 'a', 'b')]);
      });
    });

    describe('WHEN they delete the ordinary line', () => {
      beforeEach(() => {
        useCanvasStore.getState().deleteEdge('ab');
      });

      test('THEN the objection stays', () => {
        expect(useCanvasStore.getState().edges).toEqual([objectionEdge('ba', 'b', 'a')]);
      });
    });
  });

  describe('GIVEN a canvas where a validated node points back into the question node', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [questionNode('q'), canvasNode('n1', { status: 'valid' })],
        edges: [canvasEdge('e-q1', 'q', 'n1'), canvasEdge('e-1q', 'n1', 'q')],
        authors: {},
      });
      unsubscribers.push(subscribeCanvasOperations(onOperation));
    });

    describe('WHEN the question node is marked valid and as the answer', () => {
      beforeEach(() => {
        useCanvasStore.getState().setNodeStatus('q', 'valid');
        useCanvasStore.getState().setNodeAnswer('q');
      });

      test('THEN nothing changes and nothing is emitted', () => {
        expect(useCanvasStore.getState().nodes.find((node) => node.id === 'q')).toMatchObject({
          data: { status: null, isAnswer: false },
        });
        expect(onOperation).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN an editor with a validated node, the question node and their own reference node', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [
          questionNode('q'),
          canvasNode('n1', { createdBy: 'user-1', status: 'valid' }),
          referenceNode('ref', { createdBy: 'user-1' }),
        ],
        edges: [],
        authors: {},
      });
      unsubscribers.push(subscribeCanvasOperations(onOperation));
    });

    describe('WHEN they duplicate the validated node', () => {
      beforeEach(() => {
        useCanvasStore.getState().duplicateNode('n1');
      });

      test('THEN the copy carries the status over', () => {
        const copy = useCanvasStore.getState().nodes.find((node) => node.data.label === 'Node n1' && node.id !== 'n1');

        expect(copy).toMatchObject({ data: { status: 'valid', isAnswer: false, comments: [] } });
      });

      test('THEN a create and a status operation are emitted', () => {
        expect(onOperation).toHaveBeenCalledTimes(2);
        expect(onOperation).toHaveBeenCalledWith(
          expect.objectContaining({ type: 'createCanvasNode', label: 'Node n1' }),
        );
        expect(onOperation).toHaveBeenCalledWith(
          expect.objectContaining({ type: 'updateNodeStatus', status: 'valid' }),
        );
      });
    });

    describe('WHEN they duplicate the question node', () => {
      beforeEach(() => {
        useCanvasStore.getState().duplicateNode('q');
      });

      test('THEN nothing changes and nothing is emitted', () => {
        expect(useCanvasStore.getState().nodes).toHaveLength(3);
        expect(onOperation).not.toHaveBeenCalled();
      });
    });

    describe('WHEN they duplicate or rename the reference node', () => {
      beforeEach(() => {
        useCanvasStore.getState().duplicateNode('ref');
        useCanvasStore.getState().updateNodeLabel('ref', 'Renamed');
      });

      test('THEN nothing changes and nothing is emitted', () => {
        expect(useCanvasStore.getState().nodes).toHaveLength(3);
        expect(useCanvasStore.getState().nodes.find((node) => node.id === 'ref')).toEqual(
          referenceNode('ref', { createdBy: 'user-1' }),
        );
        expect(onOperation).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN an editor about to delete the node behind the open overlays', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('n1', { createdBy: 'user-1' })],
        edges: [],
        authors: {},
      });
    });

    describe('WHEN the edited node is deleted', () => {
      beforeEach(() => {
        useCanvasStore.getState().setEditingNodeId('n1');
        useCanvasStore.getState().setPendingConnection('n1');
        useCanvasStore.getState().deleteNode('n1');
      });

      test('THEN the editor overlay and the pending connection clear', () => {
        expect(useCanvasStore.getState()).toMatchObject({ editingNodeId: null, pendingConnection: null });
      });
    });

    describe('WHEN the commented node is deleted', () => {
      beforeEach(() => {
        useCanvasStore.getState().setOpenCommentsNodeId('n1');
        useCanvasStore.getState().deleteNode('n1');
      });

      test('THEN the comments overlay clears', () => {
        expect(useCanvasStore.getState().openCommentsNodeId).toBeNull();
      });
    });
  });

  describe('GIVEN an editor dragging a node', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('n1', { createdBy: 'user-1' })],
        edges: [],
        authors: {},
      });
      unsubscribers.push(subscribeCanvasOperations(onOperation));
      useCanvasStore
        .getState()
        .onNodesChange([{ type: 'position', id: 'n1', position: { x: 50, y: 60 }, dragging: true }]);
      useCanvasStore
        .getState()
        .onNodesChange([{ type: 'position', id: 'n1', position: { x: 100, y: 120 }, dragging: true }]);
    });

    describe('WHEN the drag completes', () => {
      beforeEach(() => {
        useCanvasStore
          .getState()
          .onNodesChange([{ type: 'position', id: 'n1', position: { x: 100, y: 120 }, dragging: false }]);
      });

      test('THEN the node rests at the final position', () => {
        expect(useCanvasStore.getState().nodes.find((node) => node.id === 'n1')).toMatchObject({
          position: { x: 100, y: 120 },
        });
      });

      test('THEN a single position operation with the final coordinates is emitted', () => {
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({ type: 'updateNodePosition', id: 'n1', x: 100, y: 120 });
      });
    });

    describe('WHEN the completed drag is undone', () => {
      beforeEach(() => {
        useCanvasStore
          .getState()
          .onNodesChange([{ type: 'position', id: 'n1', position: { x: 100, y: 120 }, dragging: false }]);
        onOperation.mockClear();
        useCanvasStore.getState().undo();
      });

      test('THEN the node returns to the origin', () => {
        expect(useCanvasStore.getState().nodes.find((node) => node.id === 'n1')).toMatchObject({
          position: { x: 0, y: 0 },
        });
      });

      test('THEN a position rollback operation is emitted', () => {
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({ type: 'updateNodePosition', id: 'n1', x: 0, y: 0 });
      });
    });
  });

  describe('GIVEN an editor who just added a node', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, { nodes: [], edges: [], authors: {} });
      unsubscribers.push(subscribeCanvasOperations(onOperation));
      useCanvasStore.getState().addNode({ x: 0, y: 0 }, 'draft');
    });

    describe('WHEN the addition is undone', () => {
      beforeEach(() => {
        onOperation.mockClear();
        useCanvasStore.getState().undo();
      });

      test('THEN the canvas empties', () => {
        expect(useCanvasStore.getState().nodes).toHaveLength(0);
      });

      test('THEN a delete operation is emitted through the replay', () => {
        expect(onOperation).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ type: 'deleteNode' }));
      });
    });

    describe('WHEN the undone addition is redone', () => {
      beforeEach(() => {
        useCanvasStore.getState().undo();
        onOperation.mockClear();
        useCanvasStore.getState().redo();
      });

      test('THEN the node returns', () => {
        expect(useCanvasStore.getState().nodes.map((node) => node.id)).toEqual(['draft']);
      });

      test('THEN a create operation is emitted through the replay', () => {
        expect(onOperation).toHaveBeenCalledExactlyOnceWith(
          expect.objectContaining({ type: 'createCanvasNode', id: 'draft' }),
        );
      });
    });

    describe('WHEN the new flag is cleared', () => {
      beforeEach(() => {
        useCanvasStore.getState().clearNewFlag(useCanvasStore.getState().nodes[0]!.id);
      });

      test('THEN the flag disappears without a new history entry', () => {
        expect(useCanvasStore.getState().nodes[0]!.data).not.toHaveProperty('isNew');
        expect(useCanvasStore.temporal.getState().pastStates).toHaveLength(1);
      });
    });
  });

  describe('GIVEN a freshly loaded canvas with persisted nodes', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, { nodes: [canvasNode('n1')], edges: [], authors: {} });
      unsubscribers.push(subscribeCanvasOperations(onOperation));
    });

    describe('WHEN undo is called immediately', () => {
      beforeEach(() => {
        useCanvasStore.getState().undo();
      });

      test('THEN the nodes remain and nothing is emitted', () => {
        expect(useCanvasStore.getState().nodes).toHaveLength(1);
        expect(onOperation).not.toHaveBeenCalled();
      });
    });

    describe('WHEN redo is called immediately', () => {
      beforeEach(() => {
        useCanvasStore.getState().redo();
      });

      test('THEN the nodes remain and nothing is emitted', () => {
        expect(useCanvasStore.getState().nodes).toHaveLength(1);
        expect(onOperation).not.toHaveBeenCalled();
      });
    });

    describe('WHEN the new flag is cleared on a persisted node', () => {
      let nodesBefore: unknown;

      beforeEach(() => {
        nodesBefore = useCanvasStore.getState().nodes;
        useCanvasStore.getState().clearNewFlag('n1');
      });

      test('THEN the canvas state is left untouched', () => {
        expect(useCanvasStore.getState().nodes).toBe(nodesBefore);
      });
    });

    describe('WHEN a fresh canvas loads over pending edits', () => {
      beforeEach(() => {
        useCanvasStore.getState().setEditingNodeId('n1');
        useCanvasStore.getState().addNode({ x: 1, y: 1 });
        useCanvasStore.getState().loadCanvas('thread-2', { nodes: [canvasNode('n2')], edges: [], authors: {} });
      });

      test('THEN the overlays, history and content reset to the new thread', () => {
        expect(useCanvasStore.getState()).toMatchObject({ threadId: 'thread-2', hydrated: true, editingNodeId: null });
        expect(useCanvasStore.getState().nodes.map((node) => node.id)).toEqual(['n2']);
        expect(useCanvasStore.temporal.getState().pastStates).toHaveLength(0);
      });
    });

    describe('WHEN the canvas is cleared', () => {
      beforeEach(() => {
        useCanvasStore.getState().clearCanvas();
      });

      test('THEN the store returns to its empty unhydrated shape', () => {
        expect(useCanvasStore.getState()).toMatchObject({ threadId: null, hydrated: false, nodes: [], edges: [] });
        expect(useCanvasStore.temporal.getState().pastStates).toHaveLength(0);
      });
    });
  });

  describe('GIVEN an editor with a selected node and an open editor overlay', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [{ ...canvasNode('n1'), selected: true }],
        edges: [],
        authors: {},
      });
      useCanvasStore.getState().setEditingNodeId('n1');
    });

    describe('WHEN the editor overlay opens', () => {
      test('THEN it tracks the node', () => {
        expect(useCanvasStore.getState().editingNodeId).toBe('n1');
      });
    });

    describe('WHEN the comments overlay opens', () => {
      beforeEach(() => {
        useCanvasStore.getState().setOpenCommentsNodeId('n1');
      });

      test('THEN the editor overlay closes', () => {
        expect(useCanvasStore.getState()).toMatchObject({ editingNodeId: null, openCommentsNodeId: 'n1' });
      });
    });

    describe('WHEN all overlays are closed', () => {
      beforeEach(() => {
        useCanvasStore.getState().closeAllOverlays();
      });

      test('THEN every overlay field resets', () => {
        expect(useCanvasStore.getState()).toMatchObject({
          pendingConnection: null,
          referenceSearchPosition: null,
          editingNodeId: null,
          openCommentsNodeId: null,
        });
      });
    });

    describe('WHEN another tool is selected', () => {
      beforeEach(() => {
        useCanvasStore.getState().setActiveTool(ECanvasTool.Pan);
      });

      test('THEN the node selection is cleared', () => {
        expect(useCanvasStore.getState().nodes[0]).toMatchObject({ selected: false });
      });

      test('THEN the overlays close and the tool switches', () => {
        expect(useCanvasStore.getState()).toMatchObject({ editingNodeId: null, activeTool: ECanvasTool.Pan });
      });
    });

    describe('WHEN the already active tool is selected again', () => {
      beforeEach(() => {
        useCanvasStore.getState().setActiveTool(ECanvasTool.Select);
      });

      test('THEN the selection and the overlay survive the early return', () => {
        expect(useCanvasStore.getState().nodes[0]).toMatchObject({ selected: true });
        expect(useCanvasStore.getState().editingNodeId).toBe('n1');
      });
    });
  });

  describe('GIVEN an editor with a selected edge', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('n1'), canvasNode('n2')],
        edges: [{ ...canvasEdge('e1', 'n1', 'n2'), selected: true }],
        authors: {},
      });
    });

    describe('WHEN another tool is selected', () => {
      beforeEach(() => {
        useCanvasStore.getState().setActiveTool(ECanvasTool.Pan);
      });

      test('THEN the edge selection is cleared', () => {
        expect(useCanvasStore.getState().edges[0]).toMatchObject({ selected: false });
      });
    });
  });

  describe('GIVEN an editor watching the undo history', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('n1', { createdBy: 'user-1' }), canvasNode('n2', { createdBy: 'user-1' })],
        edges: [canvasEdge('e1', 'n1', 'n2')],
        authors: {},
      });
    });

    describe('WHEN a node is merely selected', () => {
      beforeEach(() => {
        useCanvasStore.getState().onNodesChange([{ type: 'select', id: 'n1', selected: true }]);
      });

      test('THEN no history entry is recorded', () => {
        expect(useCanvasStore.temporal.getState().pastStates).toHaveLength(0);
      });
    });

    describe('WHEN an edge is merely selected', () => {
      beforeEach(() => {
        useCanvasStore.getState().onEdgesChange([{ type: 'select', id: 'e1', selected: true }]);
      });

      test('THEN no history entry is recorded', () => {
        expect(useCanvasStore.temporal.getState().pastStates).toHaveLength(0);
      });
    });

    describe('WHEN a node label changes', () => {
      beforeEach(() => {
        useCanvasStore.getState().updateNodeLabel('n1', 'Changed');
      });

      test('THEN one history entry is recorded', () => {
        expect(useCanvasStore.temporal.getState().pastStates).toHaveLength(1);
      });
    });

    describe('WHEN a comment is added', () => {
      beforeEach(() => {
        useCanvasStore.getState().addComment('n1', 'Another take');
      });

      test('THEN one history entry is recorded', () => {
        expect(useCanvasStore.temporal.getState().pastStates).toHaveLength(1);
      });
    });
  });

  describe('GIVEN an editor who renamed a node past the hundred-entry history capacity', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('n1', { createdBy: 'user-1' })],
        edges: [],
        authors: {},
      });
      Array.from({ length: 105 }, (_, index) => `Rename ${index + 1}`).forEach((label) =>
        useCanvasStore.getState().updateNodeLabel('n1', label),
      );
    });

    describe('WHEN the recorded history is inspected', () => {
      test('THEN the history caps at one hundred entries', () => {
        expect(useCanvasStore.temporal.getState().pastStates).toHaveLength(100);
      });

      test('THEN the oldest entries are dropped in favor of the newest', () => {
        expect(useCanvasStore.temporal.getState().pastStates[0]).toMatchObject({
          nodes: [{ data: { label: 'Rename 5' } }],
        });
      });
    });

    describe('WHEN undo is applied past the capped history', () => {
      beforeEach(() => {
        Array.from({ length: 105 }).forEach(() => useCanvasStore.getState().undo());
      });

      test('THEN the state rewinds only to the oldest retained entry', () => {
        expect(useCanvasStore.getState().nodes[0]).toMatchObject({ data: { label: 'Rename 5' } });
      });

      test('THEN the exhausted history moves into the redo stack', () => {
        expect(useCanvasStore.temporal.getState().pastStates).toHaveLength(0);
        expect(useCanvasStore.temporal.getState().futureStates).toHaveLength(100);
      });
    });
  });

  describe('GIVEN a loaded canvas', () => {
    beforeEach(() => {
      useCanvasStore.getState().loadCanvas(THREAD_ID, { nodes: [canvasNode('n1')], edges: [], authors: {} });
    });

    describe('WHEN the middle pan engages', () => {
      beforeEach(() => {
        useCanvasStore.getState().setMiddlePan(true);
      });

      test('THEN the flag raises without a history entry', () => {
        expect(useCanvasStore.getState().middlePan).toBe(true);
        expect(useCanvasStore.temporal.getState().pastStates).toHaveLength(0);
      });
    });

    describe('WHEN the middle pan engages and releases', () => {
      beforeEach(() => {
        useCanvasStore.getState().setMiddlePan(true);
        useCanvasStore.getState().setMiddlePan(false);
      });

      test('THEN the flag clears', () => {
        expect(useCanvasStore.getState().middlePan).toBe(false);
      });
    });

    describe('WHEN the reference search opens at a canvas position', () => {
      beforeEach(() => {
        useCanvasStore.getState().setReferenceSearchPosition({ x: 12, y: 34 });
      });

      test('THEN the position is stored without a history entry', () => {
        expect(useCanvasStore.getState().referenceSearchPosition).toEqual({ x: 12, y: 34 });
        expect(useCanvasStore.temporal.getState().pastStates).toHaveLength(0);
      });
    });

    describe('WHEN the open reference search closes', () => {
      beforeEach(() => {
        useCanvasStore.getState().setReferenceSearchPosition({ x: 12, y: 34 });
        useCanvasStore.getState().setReferenceSearchPosition(null);
      });

      test('THEN the position clears', () => {
        expect(useCanvasStore.getState().referenceSearchPosition).toBeNull();
      });
    });
  });

  describe('GIVEN an editor with a bidirectional pair and a one-way edge', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('a'), canvasNode('b', { createdBy: 'user-1' }), canvasNode('c')],
        edges: [canvasEdge('ab', 'a', 'b'), canvasEdge('ba', 'b', 'a'), canvasEdge('bc', 'b', 'c')],
        authors: {},
      });
      unsubscribers.push(subscribeCanvasOperations(onOperation));
    });

    describe('WHEN they delete one direction of the pair', () => {
      beforeEach(() => {
        useCanvasStore.getState().deleteEdge('ab');
      });

      test('THEN both directions disappear and the one-way edge stays', () => {
        expect(useCanvasStore.getState().edges.map((edge) => edge.id)).toEqual(['bc']);
      });

      test('THEN a delete operation is emitted for each direction', () => {
        expect(onOperation.mock.calls.map(([operation]) => operation)).toEqual([
          { type: 'deleteEdge', id: 'ab' },
          { type: 'deleteEdge', id: 'ba' },
        ]);
      });
    });

    describe('WHEN they delete the rendered direction of the pair with the delete key', () => {
      beforeEach(() => {
        useCanvasStore.getState().deleteElements([], ['ab']);
      });

      test('THEN both directions disappear and the one-way edge stays', () => {
        expect(useCanvasStore.getState().edges.map((edge) => edge.id)).toEqual(['bc']);
      });

      test('THEN a delete operation is emitted for each direction', () => {
        expect(onOperation.mock.calls.map(([operation]) => operation)).toEqual([
          { type: 'deleteEdge', id: 'ab' },
          { type: 'deleteEdge', id: 'ba' },
        ]);
      });
    });

    describe('WHEN they delete the shared node together with one direction of the pair', () => {
      beforeEach(() => {
        useCanvasStore.getState().deleteElements(['b'], ['ab']);
      });

      test('THEN the node and every edge touching it disappear', () => {
        expect(useCanvasStore.getState().nodes.map((node) => node.id)).toEqual(['a', 'c']);
        expect(useCanvasStore.getState().edges).toEqual([]);
      });

      test('THEN only the node delete is emitted because the database removes its edges', () => {
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({ type: 'deleteNode', id: 'b' });
      });
    });

    describe('WHEN they delete the one-way edge', () => {
      beforeEach(() => {
        useCanvasStore.getState().deleteEdge('bc');
      });

      test('THEN only that edge disappears', () => {
        expect(useCanvasStore.getState().edges.map((edge) => edge.id)).toEqual(['ab', 'ba']);
        expect(onOperation).toHaveBeenCalledExactlyOnceWith({ type: 'deleteEdge', id: 'bc' });
      });
    });

    describe('WHEN the deletion of the pair is undone', () => {
      beforeEach(() => {
        useCanvasStore.getState().deleteEdge('ab');
        onOperation.mockClear();
        useCanvasStore.getState().undo();
      });

      test('THEN both directions come back in one step', () => {
        expect(useCanvasStore.getState().edges.map((edge) => edge.id)).toEqual(['ab', 'ba', 'bc']);
      });

      test('THEN a create operation is replayed for each direction', () => {
        expect(onOperation.mock.calls.map(([operation]) => operation)).toEqual([
          expect.objectContaining({ type: 'createEdge', id: 'ab', source: 'a', target: 'b' }),
          expect.objectContaining({ type: 'createEdge', id: 'ba', source: 'b', target: 'a' }),
        ]);
      });
    });
  });
});
