import { describe, expect, test, vi } from 'vitest';

import { ECanvasNodeType } from '@interfaces';
import { countReferenceTargets, getCanvasContent, IDS_PER_REQUEST, searchReferenceTargets } from '@api/client';
import { FORMATTED_DOCUMENT, RESTYLED_DOCUMENT } from '@mocks/richText';
import {
  canvasEdgeRow,
  canvasNodeRow,
  canvasNodeWithThreadRow,
  nodeCommentRow,
  referenceQuoteRow,
  THREAD_ROW,
  workspaceMemberRow,
} from '@mocks/rows';
import { PERMISSION_DENIED_ERROR, primeSupabase } from '@mocks/supabase';

vi.mock('@/lib/supabase', () => import('@mocks/supabase'));

describe('getCanvasContent', () => {
  describe('GIVEN a thread with a canvas node, a reference node and a comment', () => {
    describe('WHEN the canvas content is assembled', () => {
      test('THEN nodes carry their grouped comments and reference meta, and the authors come from the workspace members', async () => {
        const { client } = primeSupabase(
          [
            THREAD_ROW,
            {
              data: [
                canvasNodeRow(),
                canvasNodeRow({ id: 'ref1', type: ECanvasNodeType.Reference, source_node_id: 'origin', label: 'Ref' }),
              ],
            },
            { data: [canvasEdgeRow()] },
            { data: [nodeCommentRow()] },
            {
              data: [
                canvasNodeWithThreadRow({
                  id: 'origin',
                  label: 'Origin node',
                  threads: {
                    id: 'th-2',
                    name: 'Other thread',
                    workspace_id: 'ws-2',
                    workspaces: { name: 'Other workspace' },
                  },
                }),
              ],
            },
          ],
          { rpc: { get_workspace_members: { data: [workspaceMemberRow()] } } },
        );

        await expect(getCanvasContent('ws-1', 'th-1')).resolves.toEqual({
          nodes: [
            {
              id: 'n1',
              type: ECanvasNodeType.Canvas,
              position: { x: 10, y: 20 },
              data: {
                label: 'Node',
                status: null,
                isAnswer: false,
                comments: [{ id: 'c-1', text: 'Comment', authorId: 'user-1', createdAt: '2026-01-01T00:00:00Z' }],
                createdBy: 'user-1',
                createdAt: '2026-01-01T00:00:00Z',
                editedAt: undefined,
                editedBy: undefined,
              },
            },
            {
              id: 'ref1',
              type: ECanvasNodeType.Reference,
              position: { x: 10, y: 20 },
              data: {
                sourceNodeId: 'origin',
                sourceNodeLabel: 'Origin node',
                sourceThreadId: 'th-2',
                sourceThreadName: 'Other thread',
                sourceWorkspaceId: 'ws-2',
                sourceWorkspaceName: 'Other workspace',
                createdBy: 'user-1',
                createdAt: '2026-01-01T00:00:00Z',
              },
            },
          ],
          edges: [
            {
              id: 'e1',
              source: 'n1',
              target: 'n2',
              sourceHandle: 'right',
              targetHandle: 'left',
              type: 'default',
              data: { kind: 'ordinary' },
            },
          ],
          authors: { 'user-1': { name: 'Arsen', avatarIcon: 'cat' } },
        });
        expect(client.rpc).toHaveBeenCalledExactlyOnceWith('get_workspace_members', { p_workspace_id: 'ws-1' });
      });
    });
  });

  describe('GIVEN a canvas with more reference nodes than one request may carry ids for', () => {
    describe('WHEN the canvas content is assembled', () => {
      test('THEN the reference targets are read in bounded requests and every reference keeps its source meta', async () => {
        const sourceIds = Array.from({ length: IDS_PER_REQUEST + 1 }, (_, index) => `origin-${index}`);
        const targets = sourceIds.map((sourceId) =>
          canvasNodeWithThreadRow({ id: sourceId, label: `Label ${sourceId}` }),
        );
        const { queries } = primeSupabase([
          THREAD_ROW,
          {
            data: sourceIds.map((sourceId) =>
              canvasNodeRow({ id: `ref-${sourceId}`, type: ECanvasNodeType.Reference, source_node_id: sourceId }),
            ),
          },
          { data: [] },
          { data: [] },
          { data: [] },
          { data: targets.slice(0, IDS_PER_REQUEST) },
          { data: targets.slice(IDS_PER_REQUEST) },
        ]);
        const targetFilters = [vi.spyOn(queries[5]!, 'in'), vi.spyOn(queries[6]!, 'in')];

        await expect(getCanvasContent('ws-1', 'th-1')).resolves.toMatchObject({
          nodes: sourceIds.map((sourceId) => ({
            data: { sourceNodeId: sourceId, sourceNodeLabel: `Label ${sourceId}` },
          })),
        });
        expect(targetFilters.map((filter) => filter.mock.calls)).toEqual([
          [['id', sourceIds.slice(0, IDS_PER_REQUEST)]],
          [['id', [`origin-${IDS_PER_REQUEST}`]]],
        ]);
      });
    });
  });

  describe('GIVEN two canvas nodes each with their own comments', () => {
    describe('WHEN the canvas content is assembled', () => {
      test('THEN each node receives only its own grouped comments', async () => {
        primeSupabase([
          THREAD_ROW,
          { data: [canvasNodeRow(), canvasNodeRow({ id: 'n2', label: 'Second' })] },
          { data: [] },
          {
            data: [
              nodeCommentRow({ id: 'c-1', node_id: 'n1', text: 'First comment' }),
              nodeCommentRow({ id: 'c-2', node_id: 'n2', text: 'Second comment' }),
              nodeCommentRow({ id: 'c-3', node_id: 'n1', text: 'Another for n1' }),
            ],
          },
        ]);

        await expect(getCanvasContent('ws-1', 'th-1')).resolves.toMatchObject({
          nodes: [
            expect.objectContaining({
              id: 'n1',
              data: expect.objectContaining({
                comments: [
                  expect.objectContaining({ id: 'c-1', text: 'First comment', authorId: 'user-1' }),
                  expect.objectContaining({ id: 'c-3', text: 'Another for n1', authorId: 'user-1' }),
                ],
              }),
            }),
            expect.objectContaining({
              id: 'n2',
              data: expect.objectContaining({
                comments: [expect.objectContaining({ id: 'c-2', text: 'Second comment', authorId: 'user-1' })],
              }),
            }),
          ],
        });
      });
    });
  });

  describe('GIVEN one reference to a visible node and one to a node of a hidden thread', () => {
    const primeReferences = (quotes: { data?: unknown; error?: unknown }) =>
      primeSupabase(
        [
          THREAD_ROW,
          {
            data: [
              canvasNodeRow({ id: 'ref1', type: ECanvasNodeType.Reference, source_node_id: 'n1', label: 'Old' }),
              canvasNodeRow({ id: 'ref2', type: ECanvasNodeType.Reference, source_node_id: 'hidden', label: 'Old' }),
            ],
          },
          { data: [] },
          { data: [] },
          { data: [canvasNodeWithThreadRow({ rich_label: FORMATTED_DOCUMENT })] },
        ],
        { rpc: { get_reference_quotes: quotes } },
      );

    describe('WHEN the canvas content is assembled', () => {
      test('THEN the hidden node lends its formatted text without its place and the visible one keeps both', async () => {
        const { client } = primeReferences({
          data: [
            referenceQuoteRow({ rich_label: RESTYLED_DOCUMENT }),
            referenceQuoteRow({ source_node_id: 'n1', label: 'Origin node' }),
          ],
        });

        await expect(getCanvasContent('ws-1', 'th-1')).resolves.toMatchObject({
          nodes: [
            {
              id: 'ref1',
              data: {
                sourceNodeLabel: 'Origin node',
                sourceNodeRichLabel: FORMATTED_DOCUMENT,
                sourceThreadId: 'th-1',
                sourceThreadName: 'Thread',
              },
            },
            {
              id: 'ref2',
              data: {
                sourceNodeId: 'hidden',
                sourceNodeLabel: 'Quoted text',
                sourceNodeRichLabel: RESTYLED_DOCUMENT,
                sourceThreadId: '',
                sourceThreadName: '',
                sourceWorkspaceId: '',
                sourceWorkspaceName: '',
              },
            },
          ],
        });
        expect(client.rpc).toHaveBeenCalledWith('get_reference_quotes', { p_thread_id: 'th-1' });
      });
    });

    describe('WHEN the hidden node is gone by the time its text is asked for', () => {
      test('THEN the reference arrives without a text instead of the one stored in its row', async () => {
        primeReferences({ data: null });

        await expect(getCanvasContent('ws-1', 'th-1')).resolves.toMatchObject({
          nodes: [{ id: 'ref1' }, { id: 'ref2', data: { sourceNodeLabel: '', sourceThreadId: '' } }],
        });
      });
    });

    describe('WHEN the text of the hidden node cannot be read', () => {
      test('THEN the canvas does not load', async () => {
        primeReferences({ error: PERMISSION_DENIED_ERROR });

        await expect(getCanvasContent('ws-1', 'th-1')).rejects.toBe(PERMISSION_DENIED_ERROR);
      });
    });
  });

  describe('GIVEN a thread without reference nodes', () => {
    describe('WHEN the canvas content is assembled', () => {
      test('THEN the reference target lookup is skipped', async () => {
        const { client } = primeSupabase([THREAD_ROW, { data: [canvasNodeRow()] }, { data: [] }, { data: [] }]);

        await expect(getCanvasContent('ws-1', 'th-1')).resolves.toMatchObject({
          nodes: [expect.objectContaining({ id: 'n1' })],
          edges: [],
        });
        expect(client.from).toHaveBeenCalledTimes(4);
      });
    });
  });

  describe('GIVEN a thread that belongs to another workspace than the one in the address', () => {
    describe('WHEN the canvas content is assembled', () => {
      test('THEN it refuses to load the foreign canvas under this workspace', async () => {
        const { client } = primeSupabase([
          { data: null, error: { code: 'PGRST116', message: 'no rows' } },
          { data: [canvasNodeRow()] },
          { data: [] },
        ]);

        await expect(getCanvasContent('ws-1', 'th-foreign')).rejects.toMatchObject({ code: 'PGRST116' });
        expect(client.from).not.toHaveBeenCalledWith('node_comments');
      });
    });
  });
});

describe('searchReferenceTargets', () => {
  describe('GIVEN matching canvas nodes in the workspace', () => {
    describe('WHEN reference targets are searched', () => {
      test('THEN the rows map to node references', async () => {
        primeSupabase([{ data: [canvasNodeWithThreadRow()] }]);

        await expect(searchReferenceTargets('ws-1', 'th-exclude')).resolves.toEqual([
          {
            id: 'n1',
            label: 'Origin node',
            threadId: 'th-1',
            threadName: 'Thread',
            workspaceId: 'ws-1',
            workspaceName: 'Workspace',
          },
        ]);
      });
    });
  });

  describe('GIVEN no matching nodes', () => {
    describe('WHEN reference targets are searched', () => {
      test('THEN an empty list is returned', async () => {
        primeSupabase([{ data: null }]);

        await expect(searchReferenceTargets('ws-1')).resolves.toEqual([]);
      });
    });
  });

  describe('GIVEN an excluded thread', () => {
    describe('WHEN reference targets are searched', () => {
      test('THEN the exclusion filter is applied', async () => {
        const { queries } = primeSupabase([{ data: [canvasNodeWithThreadRow()] }]);
        const neq = vi.spyOn(queries[0]!, 'neq');

        await searchReferenceTargets('ws-1', 'th-exclude');

        expect(neq).toHaveBeenCalledExactlyOnceWith('thread_id', 'th-exclude');
      });
    });
  });

  describe('GIVEN no excluded thread', () => {
    describe('WHEN reference targets are searched', () => {
      test('THEN the exclusion filter is skipped', async () => {
        const { queries } = primeSupabase([{ data: [canvasNodeWithThreadRow()] }]);
        const neq = vi.spyOn(queries[0]!, 'neq');

        await searchReferenceTargets('ws-1');

        expect(neq).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN a failing search query', () => {
    describe('WHEN reference targets are searched', () => {
      test('THEN the error is rethrown', async () => {
        primeSupabase([{ error: new Error('db down') }]);

        await expect(searchReferenceTargets('ws-1')).rejects.toThrow('db down');
      });
    });
  });
});

describe('countReferenceTargets', () => {
  describe('GIVEN canvas nodes on other canvases of the workspace', () => {
    describe('WHEN they are counted', () => {
      test('THEN only the count is requested and returned', async () => {
        const { queries } = primeSupabase([{ count: 3 }]);
        const select = vi.spyOn(queries[0]!, 'select');

        await expect(countReferenceTargets('ws-1', 'th-exclude')).resolves.toBe(3);
        expect(select).toHaveBeenCalledExactlyOnceWith(expect.any(String), { count: 'exact', head: true });
      });
    });
  });

  describe('GIVEN an excluded thread', () => {
    describe('WHEN reference targets are counted', () => {
      test('THEN the exclusion filter is applied', async () => {
        const { queries } = primeSupabase([{ count: 0 }]);
        const neq = vi.spyOn(queries[0]!, 'neq');

        await countReferenceTargets('ws-1', 'th-exclude');

        expect(neq).toHaveBeenCalledExactlyOnceWith('thread_id', 'th-exclude');
      });
    });
  });

  describe('GIVEN no excluded thread', () => {
    describe('WHEN reference targets are counted', () => {
      test('THEN the exclusion filter is skipped', async () => {
        const { queries } = primeSupabase([{ count: 2 }]);
        const neq = vi.spyOn(queries[0]!, 'neq');

        await countReferenceTargets('ws-1');

        expect(neq).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN a count that comes back empty', () => {
    describe('WHEN reference targets are counted', () => {
      test('THEN zero is returned', async () => {
        primeSupabase([{ data: null }]);

        await expect(countReferenceTargets('ws-1')).resolves.toBe(0);
      });
    });
  });

  describe('GIVEN a failing count query', () => {
    describe('WHEN reference targets are counted', () => {
      test('THEN the error is rethrown', async () => {
        primeSupabase([{ error: new Error('db down') }]);

        await expect(countReferenceTargets('ws-1')).rejects.toThrow('db down');
      });
    });
  });
});
