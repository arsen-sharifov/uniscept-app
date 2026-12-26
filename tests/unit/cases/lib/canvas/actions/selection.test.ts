import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import { THREAD_ID, canvasEdge, canvasNode, selected } from '@mocks/canvas';
import { pickOnlySelected, selectOnlyNode } from '@/lib/canvas/actions';
import { useCanvasStore } from '@/lib/stores';

const readSelectedIds = () => {
  const { nodes, edges } = useCanvasStore.getState();

  return [...nodes, ...edges].filter((element) => element.selected).map(({ id }) => id);
};

describe('pickOnlySelected', () => {
  describe('GIVEN one selected node', () => {
    const node = selected(canvasNode('n1'));

    describe('WHEN nothing else is selected', () => {
      test('THEN the node is picked', () => {
        expect(pickOnlySelected([node, canvasNode('n2')], [canvasEdge('e1', 'n1', 'n2')])).toBe(node);
      });
    });

    describe('WHEN another node or an edge is selected too', () => {
      test('THEN nothing is picked', () => {
        expect(pickOnlySelected([node, selected(canvasNode('n2'))], [])).toBeUndefined();
        expect(pickOnlySelected([node], [selected(canvasEdge('e1', 'n1', 'n2'))])).toBeUndefined();
      });
    });
  });

  describe('GIVEN no selection', () => {
    describe('WHEN it is read', () => {
      test('THEN nothing is picked', () => {
        expect(pickOnlySelected([canvasNode('n1')], [])).toBeUndefined();
      });
    });
  });
});

describe('selectOnlyNode', () => {
  describe('GIVEN a selected node and a selected edge', () => {
    beforeEach(() => {
      useCanvasStore.setState({
        threadId: THREAD_ID,
        hydrated: true,
        nodes: [selected(canvasNode('n1')), canvasNode('n2')],
        edges: [selected(canvasEdge('e1', 'n1', 'n2'))],
      });
    });

    afterEach(() => {
      useCanvasStore.getState().clearCanvas();
    });

    describe('WHEN another node is selected', () => {
      beforeEach(() => {
        selectOnlyNode('n2');
      });

      test('THEN it is the only selected element', () => {
        expect(readSelectedIds()).toEqual(['n2']);
      });
    });

    describe('WHEN no node is given', () => {
      beforeEach(() => {
        selectOnlyNode(null);
      });

      test('THEN nothing stays selected', () => {
        expect(readSelectedIds()).toEqual([]);
      });
    });
  });
});
