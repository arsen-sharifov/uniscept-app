import type { Node } from '@xyflow/react';
import { ExternalLink } from 'lucide-react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { ICanvasAction, INodeActionsOptions } from '@interfaces';

import {
  REFERENCE_TARGET_URL,
  THREAD_ID,
  canvasNode,
  comment,
  foreignQuestionNode,
  hiddenReferenceNode,
  questionNode,
  referenceNode,
} from '@mocks/canvas';
import { TRANSLATIONS } from '@mocks/i18n';
import { EDITOR, EDIT_ACCESS, OWNER, VIEWER } from '@mocks/roles';
import { buildEdgeActions, buildLinkActions, buildNodeActions, buildPaneActions } from '@/lib/canvas/actions';
import { useCanvasStore, usePermissionsStore } from '@/lib/stores';

const copy = TRANSLATIONS.platform.canvas;
const onOpen = vi.fn();

const openCanvas = (nodes: Node[]) => {
  usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
  useCanvasStore.setState({ threadId: THREAD_ID, hydrated: true, nodes, edges: [] });
};

const buildFor = (
  node: Node,
  access: INodeActionsOptions['access'] = { ...EDITOR, canComment: true },
  canReadComments = false,
) => buildNodeActions(copy, node, { access, canReadComments, onOpen });

const readIds = (groups: ICanvasAction[][]) => groups.map((group) => group.map((action) => action.id));

const readActiveIds = (node: Node) =>
  buildFor(node)
    .flat()
    .filter((action) => action.isActive)
    .map((action) => action.id);

const findAction = (actions: ICanvasAction[], id: string) => actions.find((action) => action.id === id);

const readLabel = (node: Node, id: string) => findAction(buildFor(node).flat(), id)?.label;

const run = (actions: ICanvasAction[], id: string) => findAction(actions, id)?.run();

afterEach(() => {
  useCanvasStore.getState().clearCanvas();
  usePermissionsStore.getState().clearAccess();
});

describe('buildPaneActions', () => {
  describe('GIVEN an empty place on the canvas', () => {
    beforeEach(() => {
      openCanvas([]);
    });

    describe('WHEN a node is added there', () => {
      beforeEach(() => {
        run(buildPaneActions(copy, { x: 10, y: 20 }, false), 'addNode');
      });

      test('THEN it appears in that place', () => {
        expect(useCanvasStore.getState().nodes).toEqual([expect.objectContaining({ position: { x: 10, y: 20 } })]);
      });
    });

    describe('WHEN a reference is added there', () => {
      beforeEach(() => {
        run(buildPaneActions(copy, { x: 10, y: 20 }, false), 'addReference');
      });

      test('THEN the search opens for that place', () => {
        expect(useCanvasStore.getState().referenceSearchPosition).toEqual({ x: 10, y: 20 });
      });
    });
  });
});

describe('buildEdgeActions', () => {
  describe('GIVEN an edge', () => {
    describe('WHEN its actions are built', () => {
      test('THEN it can only be deleted', () => {
        expect(buildEdgeActions(copy, 'e1')).toEqual([
          expect.objectContaining({ id: 'delete', label: copy.context.deleteEdge }),
        ]);
      });
    });
  });
});

describe('buildNodeActions', () => {
  describe('GIVEN an editor and their own node', () => {
    const node = canvasNode('n1', { createdBy: 'user-1' });

    beforeEach(() => {
      openCanvas([node]);
    });

    describe('WHEN the actions are built', () => {
      test('THEN every action is offered in its group', () => {
        expect(readIds(buildFor(node))).toEqual([
          ['edit'],
          ['valid', 'invalid', 'answer', 'comment'],
          ['duplicate'],
          ['delete'],
        ]);
      });
    });

    describe('WHEN the edit is chosen', () => {
      beforeEach(() => {
        run(buildFor(node).flat(), 'edit');
      });

      test('THEN the text of the node opens', () => {
        expect(useCanvasStore.getState().editingNodeId).toBe('n1');
      });
    });

    describe('WHEN the comments are chosen', () => {
      beforeEach(() => {
        run(buildFor(node).flat(), 'comment');
      });

      test('THEN the comments of the node open', () => {
        expect(useCanvasStore.getState().openCommentsNodeId).toBe('n1');
      });
    });

    describe('WHEN the node is duplicated', () => {
      beforeEach(() => {
        run(buildFor(node).flat(), 'duplicate');
      });

      test('THEN a second one appears', () => {
        expect(useCanvasStore.getState().nodes).toHaveLength(2);
      });
    });

    describe('WHEN the node is deleted', () => {
      beforeEach(() => {
        run(buildFor(node).flat(), 'delete');
      });

      test('THEN it leaves the canvas', () => {
        expect(useCanvasStore.getState().nodes).toEqual([]);
      });
    });
  });

  describe('GIVEN a node with a verdict', () => {
    describe('WHEN the actions are built', () => {
      test('THEN only the action of that verdict is marked as the current one', () => {
        expect(readActiveIds(canvasNode('n1', { status: 'valid' }))).toEqual(['valid']);
        expect(readActiveIds(canvasNode('n1', { status: 'invalid' }))).toEqual(['invalid']);
        expect(readActiveIds(canvasNode('n1', { isAnswer: true }))).toEqual(['answer']);
      });

      test('THEN the given verdict can be taken back', () => {
        expect(readLabel(canvasNode('n1', { status: 'valid' }), 'valid')).toBe(copy.context.unmarkValid);
        expect(readLabel(canvasNode('n1', { status: 'valid' }), 'invalid')).toBe(copy.context.markInvalid);
        expect(readLabel(canvasNode('n1', { status: 'invalid' }), 'invalid')).toBe(copy.context.unmarkInvalid);
        expect(readLabel(canvasNode('n1', { isAnswer: true }), 'answer')).toBe(copy.context.unmarkAnswer);
      });

      test('THEN the answer shows no other verdict', () => {
        expect(readLabel(canvasNode('n1', { status: 'valid', isAnswer: true }), 'valid')).toBe(copy.context.markValid);
      });
    });
  });

  describe('GIVEN a node of someone else', () => {
    const node = canvasNode('n1', { createdBy: 'user-2' });

    describe('WHEN an editor asks for its actions', () => {
      test('THEN the text stays closed and the deletion is blocked with a reason', () => {
        expect(readIds(buildFor(node)).flat()).not.toContain('edit');
        expect(findAction(buildFor(node).flat(), 'delete')).toMatchObject({
          isDisabled: true,
          hint: copy.context.deleteNotAllowed,
        });
      });
    });

    describe('WHEN the owner asks for its actions', () => {
      test('THEN the deletion is allowed', () => {
        expect(findAction(buildFor(node, { ...OWNER, canComment: true }).flat(), 'delete')).toMatchObject({
          isDisabled: false,
        });
      });
    });
  });

  describe('GIVEN a question', () => {
    describe('WHEN the actions are built', () => {
      test('THEN only its author can edit it', () => {
        expect(readIds(buildFor(questionNode('q')))).toEqual([['edit', 'comment']]);
        expect(readIds(buildFor(foreignQuestionNode('q')))).toEqual([['comment']]);
      });
    });
  });

  describe('GIVEN a reference', () => {
    describe('WHEN an editor or a viewer asks for its actions', () => {
      test('THEN both can open it and only the editor can delete it', () => {
        expect(readIds(buildFor(referenceNode('r1')))).toEqual([['open'], ['delete']]);
        expect(readIds(buildFor(referenceNode('r1'), { ...VIEWER, canComment: false }))).toEqual([['open'], []]);
      });
    });

    describe('WHEN it is opened', () => {
      beforeEach(() => {
        run(buildFor(referenceNode('r1'), { ...VIEWER, canComment: false }).flat(), 'open');
      });

      test('THEN the address of its source is asked for', () => {
        expect(onOpen).toHaveBeenCalledExactlyOnceWith(REFERENCE_TARGET_URL);
      });
    });
  });

  describe('GIVEN a reference to a node in a thread the reader cannot see', () => {
    describe('WHEN an editor or a viewer asks for its actions', () => {
      test('THEN opening is offered to both as unavailable with the reason and the editor can still delete it', () => {
        expect(readIds(buildFor(hiddenReferenceNode('r1')))).toEqual([['open'], ['delete']]);
        expect(readIds(buildFor(hiddenReferenceNode('r1'), { ...VIEWER, canComment: false }))).toEqual([['open'], []]);
        expect(findAction(buildFor(hiddenReferenceNode('r1')).flat(), 'open')).toMatchObject({
          icon: ExternalLink,
          isDisabled: true,
          hint: copy.reference.noAccess,
        });
      });
    });

    describe('WHEN opening it is asked for anyway', () => {
      beforeEach(() => {
        run(buildFor(hiddenReferenceNode('r1')).flat(), 'open');
      });

      test('THEN no address is asked for', () => {
        expect(onOpen).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN a viewer and a node with comments', () => {
    const node = canvasNode('n1', { comments: [comment('c1')] });
    const access = { ...VIEWER, canComment: false };

    describe('WHEN the actions are built', () => {
      test('THEN the comments are offered only where they can be read', () => {
        expect(readIds(buildFor(node, access)).flat()).toEqual([]);
        expect(buildFor(node, access, true).flat()).toEqual([
          expect.objectContaining({ id: 'comment', label: copy.node.commentsHeader }),
        ]);
      });

      test('THEN a node without comments offers nothing to read', () => {
        expect(buildFor(canvasNode('n2'), access, true).flat()).toEqual([]);
      });
    });
  });

  describe('GIVEN a commenter', () => {
    describe('WHEN the actions are built', () => {
      test('THEN they can comment on a node without comments', () => {
        expect(readIds(buildFor(canvasNode('n1'), { ...VIEWER, canComment: true })).flat()).toEqual(['comment']);
      });
    });
  });
});

describe('buildLinkActions', () => {
  describe('GIVEN a canvas node', () => {
    beforeEach(() => {
      openCanvas([canvasNode('n1')]);
    });

    describe('WHEN a connection starts from it', () => {
      beforeEach(() => {
        run(buildLinkActions(copy, canvasNode('n1')), 'connect');
      });

      test('THEN the canvas waits for the second node', () => {
        expect(useCanvasStore.getState()).toMatchObject({ activeTool: 'connect', pendingConnection: 'n1' });
      });
    });

    describe('WHEN an objection starts from it', () => {
      beforeEach(() => {
        run(buildLinkActions(copy, canvasNode('n1')), 'objection');
      });

      test('THEN the canvas waits for the point it speaks against', () => {
        expect(useCanvasStore.getState()).toMatchObject({ activeTool: 'connect-objection', pendingConnection: 'n1' });
      });
    });
  });

  describe('GIVEN the question', () => {
    describe('WHEN its links are built', () => {
      test('THEN it cannot object', () => {
        expect(buildLinkActions(copy, questionNode('q')).map((action) => action.id)).toEqual(['connect']);
      });
    });
  });
});
