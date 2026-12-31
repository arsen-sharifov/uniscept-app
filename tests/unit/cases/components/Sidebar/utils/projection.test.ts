import { describe, expect, test } from 'vitest';

import type { IFlattenedItem } from '@interfaces';

import { ROW_HEIGHT } from '@mocks/dnd';
import { folderItem, threadItem, BRANCHING_ROWS, BRANCHING_TREE, DETACHED_ROWS } from '@mocks/sidebar';
import {
  flattenTree,
  getDropPosition,
  getProjection,
  removeChildrenOf,
  resolveDropZone,
  resolveKeyboardDropZone,
} from '@/components/Sidebar/utils';

describe('flattenTree', () => {
  describe('GIVEN a fully expanded nested tree', () => {
    describe('WHEN it is flattened', () => {
      test('THEN every item carries its depth, parent and subtree count', () => {
        expect(BRANCHING_ROWS).toEqual([
          {
            id: 'f1',
            name: 'Folder f1',
            type: 'folder',
            parentId: null,
            depth: 0,
            level: 0,
            index: 0,
            collapsed: false,
            childCount: 3,
            resolved: undefined,
          },
          {
            id: 'f2',
            name: 'Folder f2',
            type: 'folder',
            parentId: 'f1',
            depth: 1,
            level: 1,
            index: 0,
            collapsed: false,
            childCount: 1,
            resolved: undefined,
          },
          {
            id: 't1',
            name: 'Thread t1',
            type: 'thread',
            parentId: 'f2',
            depth: 2,
            level: 2,
            index: 0,
            collapsed: false,
            childCount: 0,
            resolved: false,
          },
          {
            id: 't2',
            name: 'Thread t2',
            type: 'thread',
            parentId: 'f1',
            depth: 1,
            level: 1,
            index: 1,
            collapsed: false,
            childCount: 0,
            resolved: false,
          },
          {
            id: 't3',
            name: 'Thread t3',
            type: 'thread',
            parentId: null,
            depth: 0,
            level: 0,
            index: 1,
            collapsed: false,
            childCount: 0,
            resolved: false,
          },
        ]);
      });
    });
  });

  describe('GIVEN a collapsed root folder', () => {
    describe('WHEN the tree is flattened', () => {
      test('THEN its children are hidden but fully counted', () => {
        expect(flattenTree(BRANCHING_TREE, new Set(['f1']))).toEqual([
          expect.objectContaining({ id: 'f1', collapsed: true, childCount: 3 }),
          expect.objectContaining({ id: 't3' }),
        ]);
      });
    });
  });

  describe('GIVEN a folder shown at the root because its parent is hidden', () => {
    describe('WHEN the tree is flattened', () => {
      test('THEN it draws at the root while its real level leaves room only for threads', () => {
        expect(DETACHED_ROWS.map(({ id, depth, level }) => ({ id, depth, level }))).toEqual([
          { id: 'fX', depth: 0, level: 1 },
          { id: 'tX', depth: 1, level: 2 },
          { id: 'fY', depth: 0, level: 0 },
        ]);
      });
    });
  });

  describe('GIVEN a collapsed nested folder', () => {
    describe('WHEN the tree is flattened', () => {
      test('THEN only that branch is hidden', () => {
        expect(flattenTree(BRANCHING_TREE, new Set(['f2'])).map((item) => item.id)).toEqual(['f1', 'f2', 't2', 't3']);
      });
    });
  });
});

describe('getProjection', () => {
  describe('GIVEN a drag over the item itself or unknown items', () => {
    describe('WHEN the projection is computed', () => {
      test('THEN there is no projection', () => {
        expect(getProjection(BRANCHING_ROWS, 't3', 't3', 'after', 0)).toBeNull();
        expect(getProjection(BRANCHING_ROWS, 'ghost', 't3', 'after', 0)).toBeNull();
        expect(getProjection(BRANCHING_ROWS, 't3', 'ghost', 'after', 0)).toBeNull();
      });
    });
  });

  describe('GIVEN a thread dragged inside a nested folder', () => {
    describe('WHEN the projection is computed', () => {
      test('THEN it lands inside the folder one level deeper', () => {
        expect(getProjection(BRANCHING_ROWS, 't3', 'f2', 'inside', 0)).toEqual({
          depth: 2,
          parentId: 'f2',
          zone: 'inside',
        });
      });
    });
  });

  describe('GIVEN an empty folder dragged inside a folder at the depth limit', () => {
    describe('WHEN the projection is computed', () => {
      test('THEN it degrades to the slot before the target', () => {
        const flat = flattenTree([...BRANCHING_TREE, folderItem('fX')], new Set());

        expect(getProjection(flat, 'fX', 'f2', 'inside', 1)).toEqual({ depth: 1, parentId: 'f1', zone: 'before' });
      });
    });
  });

  describe('GIVEN items dragged inside a folder whose parent is hidden', () => {
    describe('WHEN the projection is computed', () => {
      test('THEN a thread lands inside it and a folder does not', () => {
        expect(getProjection(DETACHED_ROWS, 'tX', 'fX', 'inside', 0)).toEqual({
          depth: 1,
          parentId: 'fX',
          zone: 'inside',
        });
        expect(getProjection(DETACHED_ROWS, 'fY', 'fX', 'inside', 1)).toMatchObject({ parentId: null, zone: 'before' });
      });
    });
  });

  describe('GIVEN an empty folder dragged next to a thread at the deepest level', () => {
    describe('WHEN the projection is computed', () => {
      test('THEN the drop is rejected instead of nesting the folder too deep', () => {
        const flat = flattenTree([...BRANCHING_TREE, folderItem('fX')], new Set());

        expect(getProjection(flat, 'fX', 't1', 'after', 1)).toBeNull();
      });
    });
  });

  describe('GIVEN a folder holding a subfolder dragged over a nested folder', () => {
    const flat = flattenTree([...BRANCHING_TREE, folderItem('fX', [folderItem('fY')])], new Set());

    describe('WHEN it targets the inside of a root folder', () => {
      test('THEN it stays a root sibling placed before that folder', () => {
        expect(getProjection(flat, 'fX', 'f1', 'inside', 2)).toEqual({ depth: 0, parentId: null, zone: 'before' });
      });
    });

    describe('WHEN it targets a slot beside the nested folder', () => {
      test('THEN the drop is rejected because its subtree would exceed the limit', () => {
        expect(getProjection(flat, 'fX', 'f2', 'before', 2)).toBeNull();
      });
    });
  });

  describe('GIVEN a folder dragged onto its own descendant', () => {
    describe('WHEN the projection is computed', () => {
      test('THEN the cycle is rejected', () => {
        const flat = flattenTree([folderItem('fA', [threadItem('tA')])], new Set());

        expect(getProjection(flat, 'fA', 'tA', 'after', 1)).toBeNull();
      });
    });
  });

  describe('GIVEN a thread dragged before a root item', () => {
    describe('WHEN the projection is computed', () => {
      test('THEN it stays at the root level', () => {
        expect(getProjection(BRANCHING_ROWS, 't1', 't3', 'before', 0)).toEqual({
          depth: 0,
          parentId: null,
          zone: 'before',
        });
      });
    });
  });
});

describe('removeChildrenOf', () => {
  describe('GIVEN a flattened tree', () => {
    describe('WHEN the children of a folder are removed', () => {
      test('THEN the whole subtree disappears transitively', () => {
        const remaining = removeChildrenOf(BRANCHING_ROWS, new Set(['f1'])).map((item: IFlattenedItem) => item.id);

        expect(remaining).toEqual(['f1', 't3']);
      });
    });

    describe('WHEN no ids are excluded', () => {
      test('THEN everything survives', () => {
        expect(removeChildrenOf(BRANCHING_ROWS, new Set())).toEqual(BRANCHING_ROWS);
      });
    });
  });
});

describe('getDropPosition', () => {
  describe('GIVEN a projection inside a folder', () => {
    describe('WHEN the drop position is computed', () => {
      test('THEN the item lands in the first slot', () => {
        expect(getDropPosition(BRANCHING_ROWS, 't3', 'f2', { depth: 2, parentId: 'f2', zone: 'inside' })).toBe(0);
      });
    });
  });

  describe('GIVEN a projection after a root row', () => {
    describe('WHEN the drop position is computed', () => {
      test('THEN the slot follows that row among the siblings without the dragged item', () => {
        expect(getDropPosition(BRANCHING_ROWS, 't1', 't3', { depth: 0, parentId: null, zone: 'after' })).toBe(2);
      });
    });
  });

  describe('GIVEN a projection before a deeply nested row', () => {
    describe('WHEN the drop position is computed', () => {
      test('THEN the ancestor at the target level anchors the slot', () => {
        expect(getDropPosition(BRANCHING_ROWS, 't3', 't1', { depth: 1, parentId: 'f1', zone: 'before' })).toBe(0);
      });
    });
  });

  describe('GIVEN a hovered row outside the target level', () => {
    describe('WHEN the drop position is computed', () => {
      test('THEN the item lands at the end of that level', () => {
        expect(getDropPosition(BRANCHING_ROWS, 't1', 't3', { depth: 1, parentId: 'f1', zone: 'after' })).toBe(2);
      });
    });
  });
});

describe('resolveDropZone', () => {
  describe('GIVEN a folder row entered fresh', () => {
    describe('WHEN the pointer is placed on it', () => {
      test('THEN the top edge drops before and the body drops inside', () => {
        expect(resolveDropZone(true, 0.2, 'after', false, ROW_HEIGHT)).toBe('before');
        expect(resolveDropZone(true, 0.5, 'after', false, ROW_HEIGHT)).toBe('inside');
      });
    });
  });

  describe('GIVEN a folder row already targeted', () => {
    describe('WHEN the pointer drifts within the hysteresis buffer', () => {
      test('THEN the previous zone holds', () => {
        expect(resolveDropZone(true, 0.3, 'before', true, ROW_HEIGHT)).toBe('before');
        expect(resolveDropZone(true, 0.2, 'inside', true, ROW_HEIGHT)).toBe('inside');
      });
    });

    describe('WHEN the pointer clears the buffer', () => {
      test('THEN the zone flips', () => {
        expect(resolveDropZone(true, 0.5, 'before', true, ROW_HEIGHT)).toBe('inside');
        expect(resolveDropZone(true, 0.05, 'inside', true, ROW_HEIGHT)).toBe('before');
      });
    });

    describe('WHEN the previous zone came from a leaf row', () => {
      test('THEN the plain folder threshold decides', () => {
        expect(resolveDropZone(true, 0.2, 'after', true, ROW_HEIGHT)).toBe('before');
        expect(resolveDropZone(true, 0.3, 'after', true, ROW_HEIGHT)).toBe('inside');
      });
    });
  });

  describe('GIVEN a leaf row entered fresh', () => {
    describe('WHEN the pointer is placed on it', () => {
      test('THEN the halves split the row without a buffer', () => {
        expect(resolveDropZone(false, 0.45, 'after', false, ROW_HEIGHT)).toBe('before');
        expect(resolveDropZone(false, 0.55, 'before', false, ROW_HEIGHT)).toBe('after');
      });
    });
  });

  describe('GIVEN a leaf row already targeted', () => {
    describe('WHEN the pointer drifts within the hysteresis buffer', () => {
      test('THEN the previous zone holds', () => {
        expect(resolveDropZone(false, 0.6, 'before', true, ROW_HEIGHT)).toBe('before');
        expect(resolveDropZone(false, 0.4, 'after', true, ROW_HEIGHT)).toBe('after');
      });
    });

    describe('WHEN the pointer clears the buffer', () => {
      test('THEN the zone flips', () => {
        expect(resolveDropZone(false, 0.75, 'before', true, ROW_HEIGHT)).toBe('after');
        expect(resolveDropZone(false, 0.25, 'after', true, ROW_HEIGHT)).toBe('before');
      });
    });
  });
});

describe('resolveKeyboardDropZone', () => {
  describe('GIVEN three rows in order', () => {
    const rows = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];

    describe('WHEN the dragged row steps onto a row below it', () => {
      test('THEN it drops after that row', () => {
        expect(resolveKeyboardDropZone(rows, 'a', 'b')).toBe('after');
      });
    });

    describe('WHEN the dragged row steps onto a row above it', () => {
      test('THEN it drops before that row', () => {
        expect(resolveKeyboardDropZone(rows, 'c', 'b')).toBe('before');
      });
    });
  });
});
