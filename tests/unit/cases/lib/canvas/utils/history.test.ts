import type { Node } from '@xyflow/react';
import { beforeEach, describe, expect, test } from 'vitest';

import { ECanvasNodeType, type ICanvasHistoryState, type TCanvasOperation } from '@interfaces';

import {
  AUTHORSHIP_TIMES,
  THREAD_ID,
  canvasEdge,
  canvasNode,
  comment,
  questionNode,
  referenceNode,
} from '@mocks/canvas';
import { FORMATTED_DOCUMENT, FORMATTED_TEXT, RESTYLED_DOCUMENT, SHOWCASE_DOCUMENT } from '@mocks/richText';
import { diffHistoryStates, isSameHistoryState, toCreateOperations } from '@/lib/canvas';

const malformedNode = (id: string, type: ECanvasNodeType): Node => ({
  id,
  type,
  position: { x: 0, y: 0 },
  data: { label: 42 },
});

let operations: TCanvasOperation[];
let isSame: boolean;

describe('history', () => {
  describe('GIVEN a commented canvas node marked valid and as the answer', () => {
    describe('WHEN its create operations are built', () => {
      beforeEach(() => {
        operations = toCreateOperations(
          'n1',
          THREAD_ID,
          { x: 10, y: 20 },
          canvasNode('n1', { status: 'valid', isAnswer: true, comments: [comment('c1')] }).data,
        );
      });

      test('THEN the create comes first, followed by the status, the answer mark and the comment', () => {
        expect(operations).toEqual([
          { type: 'createCanvasNode', id: 'n1', threadId: THREAD_ID, x: 10, y: 20, label: 'Node n1' },
          { type: 'updateNodeStatus', id: 'n1', status: 'valid' },
          { type: 'updateNodeAnswer', id: 'n1', isAnswer: true },
          { type: 'createComment', id: 'c1', nodeId: 'n1', text: 'Comment c1' },
        ]);
      });
    });
  });

  describe('GIVEN a node with a formatted label and a formatted comment', () => {
    describe('WHEN its create operations are built', () => {
      beforeEach(() => {
        operations = toCreateOperations(
          'n1',
          THREAD_ID,
          { x: 10, y: 20 },
          canvasNode('n1', {
            label: FORMATTED_TEXT,
            richLabel: FORMATTED_DOCUMENT,
            comments: [comment('c1', { richText: SHOWCASE_DOCUMENT })],
          }).data,
        );
      });

      test('THEN the create and the comment carry their formatting', () => {
        expect(operations).toStrictEqual([
          {
            type: 'createCanvasNode',
            id: 'n1',
            threadId: THREAD_ID,
            x: 10,
            y: 20,
            label: FORMATTED_TEXT,
            richLabel: FORMATTED_DOCUMENT,
          },
          { type: 'createComment', id: 'c1', nodeId: 'n1', text: 'Comment c1', richText: SHOWCASE_DOCUMENT },
        ]);
      });
    });
  });

  describe('GIVEN a node with a plain label and a plain comment', () => {
    describe('WHEN its create operations are built', () => {
      beforeEach(() => {
        operations = toCreateOperations(
          'n1',
          THREAD_ID,
          { x: 0, y: 0 },
          canvasNode('n1', { comments: [comment('c1')] }).data,
        );
      });

      test('THEN neither operation carries a formatting key', () => {
        expect(operations).toStrictEqual([
          { type: 'createCanvasNode', id: 'n1', threadId: THREAD_ID, x: 0, y: 0, label: 'Node n1' },
          { type: 'createComment', id: 'c1', nodeId: 'n1', text: 'Comment c1' },
        ]);
      });
    });
  });

  describe('GIVEN a canvas holding the question and one that also holds a reference, an answer and an edge', () => {
    const empty: ICanvasHistoryState = { nodes: [], edges: [] };
    const before: ICanvasHistoryState = { nodes: [questionNode('q')], edges: [] };
    const after: ICanvasHistoryState = {
      nodes: [questionNode('q'), referenceNode('ref'), canvasNode('n1', { status: 'valid', isAnswer: true })],
      edges: [canvasEdge('e1', 'q', 'n1')],
    };

    describe('WHEN the step forward is diffed', () => {
      beforeEach(() => {
        operations = diffHistoryStates(before, after, THREAD_ID);
      });

      test('THEN the reference and the answer are created with their marks before the edge', () => {
        expect(operations).toEqual([
          {
            type: 'createReferenceNode',
            id: 'ref',
            threadId: THREAD_ID,
            x: 0,
            y: 0,
            data: referenceNode('ref').data,
          },
          { type: 'createCanvasNode', id: 'n1', threadId: THREAD_ID, x: 0, y: 0, label: 'Node n1' },
          { type: 'updateNodeStatus', id: 'n1', status: 'valid' },
          { type: 'updateNodeAnswer', id: 'n1', isAnswer: true },
          {
            type: 'createEdge',
            id: 'e1',
            threadId: THREAD_ID,
            source: 'q',
            target: 'n1',
            sourceHandle: 'right',
            targetHandle: 'left',
            kind: 'ordinary',
          },
        ]);
      });
    });

    describe('WHEN the step back is diffed', () => {
      beforeEach(() => {
        operations = diffHistoryStates(after, before, THREAD_ID);
      });

      test('THEN both nodes and the edge are deleted', () => {
        expect(operations).toEqual([
          { type: 'deleteNode', id: 'ref' },
          { type: 'deleteNode', id: 'n1' },
          { type: 'deleteEdge', id: 'e1' },
        ]);
      });
    });

    describe('WHEN the step that brings the question itself is diffed', () => {
      beforeEach(() => {
        operations = diffHistoryStates(empty, before, THREAD_ID);
      });

      test('THEN no create is produced for it', () => {
        expect(operations).toEqual([]);
      });
    });

    describe('WHEN the step is diffed without a loaded thread', () => {
      beforeEach(() => {
        operations = diffHistoryStates(before, after, null);
      });

      test('THEN no operation is produced', () => {
        expect(operations).toEqual([]);
      });
    });
  });

  describe('GIVEN a node whose position, label, marks and comments all changed', () => {
    const before: ICanvasHistoryState = {
      nodes: [canvasNode('n1', { label: 'Old', comments: [comment('c0'), comment('c1')] })],
      edges: [],
    };
    const after: ICanvasHistoryState = {
      nodes: [
        {
          ...canvasNode('n1', {
            label: 'New',
            status: 'invalid',
            isAnswer: true,
            comments: [comment('c0'), comment('c2')],
          }),
          position: { x: 5, y: 6 },
        },
      ],
      edges: [],
    };

    describe('WHEN the change is diffed', () => {
      beforeEach(() => {
        operations = diffHistoryStates(before, after, THREAD_ID);
      });

      test('THEN each changed field gets its own update and only the swapped comments are replayed', () => {
        expect(operations).toEqual([
          { type: 'updateNodePosition', id: 'n1', x: 5, y: 6 },
          { type: 'updateNodeLabel', id: 'n1', label: 'New' },
          { type: 'updateNodeStatus', id: 'n1', status: 'invalid' },
          { type: 'updateNodeAnswer', id: 'n1', isAnswer: true },
          { type: 'deleteComment', id: 'c1' },
          { type: 'createComment', id: 'c2', nodeId: 'n1', text: 'Comment c2' },
        ]);
      });
    });
  });

  describe('GIVEN a node with a comment and a reply to it', () => {
    const replied: ICanvasHistoryState = {
      nodes: [canvasNode('n1', { comments: [comment('c1'), comment('r1', { parentId: 'c1' })] })],
      edges: [],
    };
    const empty: ICanvasHistoryState = { nodes: [canvasNode('n1', { comments: [] })], edges: [] };
    const marked: ICanvasHistoryState = {
      nodes: [
        canvasNode('n1', {
          comments: [
            comment('c1', { text: '', deletedAt: AUTHORSHIP_TIMES.lastYear }),
            comment('r1', { parentId: 'c1' }),
          ],
        }),
      ],
      edges: [],
    };

    describe('WHEN a step that removes both is diffed', () => {
      beforeEach(() => {
        operations = diffHistoryStates(replied, empty, THREAD_ID);
      });

      test('THEN the reply is deleted before the comment it answers', () => {
        expect(operations).toEqual([
          { type: 'deleteComment', id: 'r1' },
          { type: 'deleteComment', id: 'c1' },
        ]);
      });
    });

    describe('WHEN a step that brings both back is diffed', () => {
      beforeEach(() => {
        operations = diffHistoryStates(empty, replied, THREAD_ID);
      });

      test('THEN the comment is created before the reply that names it', () => {
        expect(operations).toEqual([
          { type: 'createComment', id: 'c1', nodeId: 'n1', text: 'Comment c1' },
          { type: 'createComment', id: 'r1', nodeId: 'n1', text: 'Comment r1', parentId: 'c1' },
        ]);
      });
    });

    describe('WHEN a step that leaves a deleted mark is diffed', () => {
      beforeEach(() => {
        operations = diffHistoryStates(replied, marked, THREAD_ID);
      });

      test('THEN the comment is deleted and the database keeps the mark for its reply', () => {
        expect(operations).toEqual([{ type: 'deleteComment', id: 'c1' }]);
      });
    });

    describe('WHEN a step that takes the mark back is diffed', () => {
      beforeEach(() => {
        operations = diffHistoryStates(marked, replied, THREAD_ID);
      });

      test('THEN the comment is restored from its kept copy', () => {
        expect(operations).toEqual([{ type: 'restoreComment', id: 'c1', nodeId: 'n1' }]);
      });
    });

    describe('WHEN a whole node with a mark is created again', () => {
      beforeEach(() => {
        operations = diffHistoryStates({ nodes: [], edges: [] }, marked, THREAD_ID);
      });

      test('THEN the mark is created without text before the reply and the database keeps its deletion', () => {
        expect(operations.filter((operation) => operation.type === 'createComment')).toEqual([
          { type: 'createComment', id: 'c1', nodeId: 'n1', text: '' },
          { type: 'createComment', id: 'r1', nodeId: 'n1', text: 'Comment r1', parentId: 'c1' },
        ]);
      });
    });

    describe('WHEN the states with and without the mark are compared', () => {
      beforeEach(() => {
        isSame = isSameHistoryState(replied, marked);
      });

      test('THEN they differ', () => {
        expect(isSame).toBe(false);
      });
    });
  });

  describe('GIVEN a node whose label carries formatting', () => {
    describe('WHEN a step that only restyles the label is diffed', () => {
      beforeEach(() => {
        operations = diffHistoryStates(
          { nodes: [canvasNode('n1', { label: FORMATTED_TEXT, richLabel: FORMATTED_DOCUMENT })], edges: [] },
          { nodes: [canvasNode('n1', { label: FORMATTED_TEXT, richLabel: RESTYLED_DOCUMENT })], edges: [] },
          THREAD_ID,
        );
      });

      test('THEN a label update with the new formatting is produced', () => {
        expect(operations).toStrictEqual([
          { type: 'updateNodeLabel', id: 'n1', label: FORMATTED_TEXT, richLabel: RESTYLED_DOCUMENT },
        ]);
      });
    });

    describe('WHEN a step that strips the formatting from the same text is diffed', () => {
      beforeEach(() => {
        operations = diffHistoryStates(
          { nodes: [canvasNode('n1', { label: FORMATTED_TEXT, richLabel: FORMATTED_DOCUMENT })], edges: [] },
          { nodes: [canvasNode('n1', { label: FORMATTED_TEXT })], edges: [] },
          THREAD_ID,
        );
      });

      test('THEN a label update without a formatting key is produced', () => {
        expect(operations).toStrictEqual([{ type: 'updateNodeLabel', id: 'n1', label: FORMATTED_TEXT }]);
      });
    });

    describe('WHEN a step that holds the same formatting built separately is diffed', () => {
      beforeEach(() => {
        operations = diffHistoryStates(
          { nodes: [canvasNode('n1', { label: FORMATTED_TEXT, richLabel: FORMATTED_DOCUMENT })], edges: [] },
          {
            nodes: [canvasNode('n1', { label: FORMATTED_TEXT, richLabel: structuredClone(FORMATTED_DOCUMENT) })],
            edges: [],
          },
          THREAD_ID,
        );
      });

      test('THEN no operation is produced', () => {
        expect(operations).toEqual([]);
      });
    });
  });

  describe('GIVEN a node whose formatted comment was deleted', () => {
    describe('WHEN the step that brings the comment back is diffed', () => {
      beforeEach(() => {
        operations = diffHistoryStates(
          { nodes: [canvasNode('n1')], edges: [] },
          { nodes: [canvasNode('n1', { comments: [comment('c1', { richText: FORMATTED_DOCUMENT })] })], edges: [] },
          THREAD_ID,
        );
      });

      test('THEN the comment is created again with its formatting', () => {
        expect(operations).toStrictEqual([
          { type: 'createComment', id: 'c1', nodeId: 'n1', text: 'Comment c1', richText: FORMATTED_DOCUMENT },
        ]);
      });
    });
  });

  describe('GIVEN a node whose comment was rewritten', () => {
    describe('WHEN the step back to the earlier text is diffed', () => {
      beforeEach(() => {
        operations = diffHistoryStates(
          { nodes: [canvasNode('n1', { comments: [comment('c1', { text: 'Reworded' })] })], edges: [] },
          { nodes: [canvasNode('n1', { comments: [comment('c1', { text: 'Original' })] })], edges: [] },
          THREAD_ID,
        );
      });

      test('THEN only a rewrite of that comment is emitted', () => {
        expect(operations).toStrictEqual([{ type: 'updateComment', id: 'c1', nodeId: 'n1', text: 'Original' }]);
      });
    });

    describe('WHEN a step that only restyles the comment is diffed', () => {
      beforeEach(() => {
        operations = diffHistoryStates(
          { nodes: [canvasNode('n1', { comments: [comment('c1', { text: FORMATTED_TEXT })] })], edges: [] },
          {
            nodes: [
              canvasNode('n1', { comments: [comment('c1', { text: FORMATTED_TEXT, richText: FORMATTED_DOCUMENT })] }),
            ],
            edges: [],
          },
          THREAD_ID,
        );
      });

      test('THEN the rewrite carries the formatting', () => {
        expect(operations).toStrictEqual([
          { type: 'updateComment', id: 'c1', nodeId: 'n1', text: FORMATTED_TEXT, richText: FORMATTED_DOCUMENT },
        ]);
      });
    });

    describe('WHEN a step that only marks the comment edited is diffed', () => {
      beforeEach(() => {
        operations = diffHistoryStates(
          { nodes: [canvasNode('n1', { comments: [comment('c1')] })], edges: [] },
          {
            nodes: [canvasNode('n1', { comments: [comment('c1', { editedAt: AUTHORSHIP_TIMES.fiveMinutesAgo })] })],
            edges: [],
          },
          THREAD_ID,
        );
      });

      test('THEN nothing is emitted for the comment', () => {
        expect(operations).toStrictEqual([]);
      });
    });
  });

  describe('GIVEN nodes with malformed data and an edge with unknown handles', () => {
    const before: ICanvasHistoryState = { nodes: [malformedNode('kept', ECanvasNodeType.Canvas)], edges: [] };
    const after: ICanvasHistoryState = {
      nodes: [
        { ...malformedNode('kept', ECanvasNodeType.Canvas), position: { x: 1, y: 1 } },
        malformedNode('canvas', ECanvasNodeType.Canvas),
        malformedNode('reference', ECanvasNodeType.Reference),
      ],
      edges: [{ ...canvasEdge('e1', 'kept', 'canvas'), sourceHandle: 'north', targetHandle: null }],
    };

    describe('WHEN the change is diffed', () => {
      beforeEach(() => {
        operations = diffHistoryStates(before, after, THREAD_ID);
      });

      test('THEN only the move and the edge with default handles are produced', () => {
        expect(operations).toEqual([
          { type: 'updateNodePosition', id: 'kept', x: 1, y: 1 },
          {
            type: 'createEdge',
            id: 'e1',
            threadId: THREAD_ID,
            source: 'kept',
            target: 'canvas',
            sourceHandle: 'right',
            targetHandle: 'left',
            kind: 'ordinary',
          },
        ]);
      });
    });
  });

  describe('GIVEN two states that differ only in selection', () => {
    const reference = referenceNode('ref');
    const commented = canvasNode('n1', { comments: [comment('c1')] });

    describe('WHEN they are compared', () => {
      beforeEach(() => {
        isSame = isSameHistoryState(
          { nodes: [commented, reference], edges: [canvasEdge('e1', 'n1', 'ref')] },
          {
            nodes: [
              { ...commented, selected: true },
              { ...reference, selected: true },
            ],
            edges: [{ ...canvasEdge('e1', 'n1', 'ref'), selected: true }],
          },
        );
      });

      test('THEN they count as the same history entry', () => {
        expect(isSame).toBe(true);
      });
    });
  });

  describe('GIVEN two states whose only difference is a comment text', () => {
    describe('WHEN they are compared', () => {
      beforeEach(() => {
        isSame = isSameHistoryState(
          { nodes: [canvasNode('n1', { comments: [comment('c1')] })], edges: [] },
          { nodes: [canvasNode('n1', { comments: [comment('c1', { text: 'Edited' })] })], edges: [] },
        );
      });

      test('THEN they are different entries', () => {
        expect(isSame).toBe(false);
      });
    });
  });

  describe('GIVEN two states holding the same label and comment formatting built separately', () => {
    describe('WHEN they are compared', () => {
      beforeEach(() => {
        isSame = isSameHistoryState(
          {
            nodes: [
              canvasNode('n1', {
                richLabel: FORMATTED_DOCUMENT,
                comments: [comment('c1', { richText: SHOWCASE_DOCUMENT })],
              }),
            ],
            edges: [],
          },
          {
            nodes: [
              canvasNode('n1', {
                richLabel: structuredClone(FORMATTED_DOCUMENT),
                comments: [comment('c1', { richText: structuredClone(SHOWCASE_DOCUMENT) })],
              }),
            ],
            edges: [],
          },
        );
      });

      test('THEN they count as the same history entry', () => {
        expect(isSame).toBe(true);
      });
    });
  });

  describe('GIVEN two states whose only difference is the label formatting', () => {
    describe('WHEN they are compared', () => {
      beforeEach(() => {
        isSame = isSameHistoryState(
          { nodes: [canvasNode('n1', { richLabel: FORMATTED_DOCUMENT })], edges: [] },
          { nodes: [canvasNode('n1', { richLabel: RESTYLED_DOCUMENT })], edges: [] },
        );
      });

      test('THEN they are different entries', () => {
        expect(isSame).toBe(false);
      });
    });
  });

  describe('GIVEN two states whose only difference is a comment formatting', () => {
    describe('WHEN they are compared', () => {
      beforeEach(() => {
        isSame = isSameHistoryState(
          { nodes: [canvasNode('n1', { comments: [comment('c1', { richText: FORMATTED_DOCUMENT })] })], edges: [] },
          { nodes: [canvasNode('n1', { comments: [comment('c1', { richText: RESTYLED_DOCUMENT })] })], edges: [] },
        );
      });

      test('THEN they are different entries', () => {
        expect(isSame).toBe(false);
      });
    });
  });

  describe('GIVEN two states whose only difference is an added comment', () => {
    describe('WHEN they are compared', () => {
      beforeEach(() => {
        isSame = isSameHistoryState(
          { nodes: [canvasNode('n1', { comments: [comment('c1')] })], edges: [] },
          { nodes: [canvasNode('n1', { comments: [comment('c1'), comment('c2')] })], edges: [] },
        );
      });

      test('THEN they are different entries', () => {
        expect(isSame).toBe(false);
      });
    });
  });

  describe('GIVEN two states whose only difference is an edge handle', () => {
    describe('WHEN they are compared', () => {
      beforeEach(() => {
        isSame = isSameHistoryState(
          { nodes: [], edges: [canvasEdge('e1', 'n1', 'n2')] },
          { nodes: [], edges: [{ ...canvasEdge('e1', 'n1', 'n2'), targetHandle: 'top' }] },
        );
      });

      test('THEN they are different entries', () => {
        expect(isSame).toBe(false);
      });
    });
  });
});
