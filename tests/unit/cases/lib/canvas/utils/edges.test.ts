import { describe, expect, test } from 'vitest';

import { canvasEdge, objectionEdge } from '@mocks/canvas';
import {
  directionKeyOf,
  edgeKindOf,
  findLinkedNodeIds,
  getCanvasEdgeCurve,
  isEdgeEnding,
  isEdgeKind,
  offsetAlongSide,
  pairKeyOf,
  withReverseEdgeIds,
} from '@/lib/canvas';

describe('offsetAlongSide', () => {
  describe('GIVEN a point on each side of a node', () => {
    describe('WHEN it is pushed outwards by ten pixels', () => {
      test('THEN it moves along that side normal only', () => {
        expect(offsetAlongSide({ x: 100, y: 200 }, 'top', 10)).toEqual({ x: 100, y: 190 });
        expect(offsetAlongSide({ x: 100, y: 200 }, 'bottom', 10)).toEqual({ x: 100, y: 210 });
        expect(offsetAlongSide({ x: 100, y: 200 }, 'left', 10)).toEqual({ x: 90, y: 200 });
        expect(offsetAlongSide({ x: 100, y: 200 }, 'right', 10)).toEqual({ x: 110, y: 200 });
      });
    });
  });
});

describe('getCanvasEdgeCurve', () => {
  describe('GIVEN an edge leaving the bottom of one node for the top of another', () => {
    describe('WHEN the path is built', () => {
      test('THEN it starts at the source handle and stops one arrow length short of the target', () => {
        const path = getCanvasEdgeCurve({
          sourceX: 100,
          sourceY: 200,
          targetX: 300,
          targetY: 400,
          sourceSide: 'bottom',
          targetSide: 'top',
        }).path;

        expect(path.startsWith('M100,200 ')).toBe(true);
        expect(path.endsWith(' 300,390')).toBe(true);
      });
    });
  });

  describe('GIVEN an edge between side handles', () => {
    describe('WHEN the path is built', () => {
      test('THEN the gap is left along the target handle axis', () => {
        const path = getCanvasEdgeCurve({
          sourceX: 100,
          sourceY: 200,
          targetX: 300,
          targetY: 400,
          sourceSide: 'right',
          targetSide: 'left',
        }).path;

        expect(path.startsWith('M100,200 ')).toBe(true);
        expect(path.endsWith(' 290,400')).toBe(true);
      });
    });
  });

  describe('GIVEN a bidirectional edge that carries an arrowhead on both ends', () => {
    describe('WHEN the path is built', () => {
      test('THEN both ends leave room for their arrowhead', () => {
        const path = getCanvasEdgeCurve({
          sourceX: 100,
          sourceY: 200,
          targetX: 300,
          targetY: 400,
          sourceSide: 'bottom',
          targetSide: 'top',
          bidirectional: true,
        }).path;

        expect(path.startsWith('M100,210 ')).toBe(true);
        expect(path.endsWith(' 300,390')).toBe(true);
      });
    });
  });

  describe('GIVEN an objection that ends with a bar beside an ordinary line', () => {
    describe('WHEN the path is built', () => {
      test('THEN the line shifts beside the ordinary one and leaves room for the bar', () => {
        const path = getCanvasEdgeCurve({
          sourceX: 100,
          sourceY: 200,
          targetX: 300,
          targetY: 400,
          sourceSide: 'right',
          targetSide: 'left',
          ending: 'bar',
          isParallel: true,
        }).path;

        expect(path.startsWith('M100,209 ')).toBe(true);
        expect(path.endsWith(' 297,409')).toBe(true);
      });
    });
  });

  describe('GIVEN an objection beside a line whose sides meet at a right angle', () => {
    describe('WHEN the path is built', () => {
      test('THEN each end slides along its own side and the bar sits just off the target', () => {
        const path = getCanvasEdgeCurve({
          sourceX: 180,
          sourceY: 200,
          targetX: 160,
          targetY: 20,
          sourceSide: 'top',
          targetSide: 'right',
          ending: 'bar',
          isParallel: true,
        }).path;

        expect(path.startsWith('M189,200 ')).toBe(true);
        expect(path.endsWith(' 163,11')).toBe(true);
      });
    });
  });

  describe('GIVEN two objections between the same nodes in opposite directions', () => {
    describe('WHEN both paths are built', () => {
      test('THEN they run on opposite sides of the pair', () => {
        const forward = getCanvasEdgeCurve({
          sourceX: 100,
          sourceY: 200,
          targetX: 300,
          targetY: 400,
          sourceSide: 'right',
          targetSide: 'left',
          ending: 'bar',
          isParallel: true,
        }).path;
        const reverse = getCanvasEdgeCurve({
          sourceX: 300,
          sourceY: 400,
          targetX: 100,
          targetY: 200,
          sourceSide: 'left',
          targetSide: 'right',
          ending: 'bar',
          isParallel: true,
        }).path;

        expect(forward.startsWith('M100,209 ')).toBe(true);
        expect(reverse.startsWith('M300,391 ')).toBe(true);
        expect(reverse.endsWith(' 103,191')).toBe(true);
      });
    });
  });

  describe('GIVEN the same endpoints with and without the reverse arrowhead', () => {
    describe('WHEN both paths are built', () => {
      test('THEN the curve is recomputed rather than reused', () => {
        const geometry = {
          sourceX: 100,
          sourceY: 200,
          targetX: 300,
          targetY: 400,
          sourceSide: 'bottom',
          targetSide: 'top',
        } as const;

        expect(getCanvasEdgeCurve(geometry).path).not.toBe(
          getCanvasEdgeCurve({ ...geometry, bidirectional: true }).path,
        );
      });
    });
  });

  describe('GIVEN an objection between side handles', () => {
    describe('WHEN its curve is built', () => {
      test('THEN it carries a label point between the two ends', () => {
        const geometry = {
          sourceX: 100,
          sourceY: 200,
          targetX: 300,
          targetY: 400,
          sourceSide: 'right',
          targetSide: 'left',
          ending: 'bar',
          isParallel: true,
        } as const;
        const curve = getCanvasEdgeCurve(geometry);

        expect(curve.labelX).toBeGreaterThan(100);
        expect(curve.labelX).toBeLessThan(300);
        expect(curve.labelY).toBeGreaterThan(200);
        expect(curve.labelY).toBeLessThan(410);
      });
    });
  });
});

describe('findLinkedNodeIds', () => {
  describe('GIVEN edges between a question and two claims', () => {
    describe('WHEN the linked nodes are collected', () => {
      test('THEN both ends of every edge are included once', () => {
        const edges = [canvasEdge('e1', 'question', 'claim-a'), canvasEdge('e2', 'claim-a', 'claim-b')];

        expect(findLinkedNodeIds(edges)).toEqual(new Set(['question', 'claim-a', 'claim-b']));
      });
    });
  });

  describe('GIVEN the same edges array read twice', () => {
    describe('WHEN the linked nodes are collected again', () => {
      test('THEN the cached set is returned instead of a new one', () => {
        const edges = [canvasEdge('e1', 'question', 'claim-a')];

        expect(findLinkedNodeIds(edges)).toBe(findLinkedNodeIds(edges));
      });
    });
  });
});

describe('withReverseEdgeIds', () => {
  describe('GIVEN a bidirectional pair and an unrelated edge', () => {
    const edges = [canvasEdge('ab', 'a', 'b'), canvasEdge('ba', 'b', 'a'), canvasEdge('bc', 'b', 'c')];

    describe('WHEN one direction of the pair is picked', () => {
      test('THEN its reverse twin joins the ids', () => {
        expect(withReverseEdgeIds(edges, ['ab'])).toEqual(['ab', 'ba']);
      });
    });

    describe('WHEN both directions of the pair are picked', () => {
      test('THEN each id is listed once', () => {
        expect(withReverseEdgeIds(edges, ['ab', 'ba'])).toEqual(['ab', 'ba']);
      });
    });

    describe('WHEN the one-way edge is picked', () => {
      test('THEN only that edge is returned', () => {
        expect(withReverseEdgeIds(edges, ['bc'])).toEqual(['bc']);
      });
    });
  });

  describe('GIVEN an id that no longer matches an edge', () => {
    describe('WHEN it is picked', () => {
      test('THEN it is passed through without twins', () => {
        expect(withReverseEdgeIds([canvasEdge('ab', 'a', 'b')], ['gone'])).toEqual(['gone']);
      });
    });
  });

  describe('GIVEN an ordinary line and an objection that runs the other way', () => {
    const edges = [canvasEdge('ab', 'a', 'b'), objectionEdge('ba', 'b', 'a')];

    describe('WHEN the objection is picked', () => {
      test('THEN only the objection is returned', () => {
        expect(withReverseEdgeIds(edges, ['ba'])).toEqual(['ba']);
      });
    });

    describe('WHEN the ordinary line is picked', () => {
      test('THEN the objection is not deleted with it', () => {
        expect(withReverseEdgeIds(edges, ['ab'])).toEqual(['ab']);
      });
    });
  });
});

describe('edgeKindOf', () => {
  describe('GIVEN an ordinary line without a stored kind, an objection and a line with an unknown kind', () => {
    describe('WHEN their kinds are read', () => {
      test('THEN the objection keeps its kind and the others are ordinary', () => {
        expect(edgeKindOf(canvasEdge('e1', 'a', 'b'))).toBe('ordinary');
        expect(edgeKindOf(objectionEdge('o1', 'a', 'b'))).toBe('objection');
        expect(edgeKindOf({ ...canvasEdge('e2', 'a', 'b'), data: { kind: 'support' } })).toBe('ordinary');
      });
    });
  });
});

describe('isEdgeKind', () => {
  describe('GIVEN the known kinds and other values', () => {
    describe('WHEN they are checked', () => {
      test('THEN only an ordinary line and an objection are kinds', () => {
        expect(isEdgeKind('ordinary')).toBe(true);
        expect(isEdgeKind('objection')).toBe(true);
        expect(isEdgeKind('support')).toBe(false);
        expect(isEdgeKind('toString')).toBe(false);
        expect(isEdgeKind(undefined)).toBe(false);
      });
    });
  });
});

describe('pairKeyOf', () => {
  describe('GIVEN two lines between the same nodes in opposite directions', () => {
    describe('WHEN their pair keys are read', () => {
      test('THEN both share one key', () => {
        expect(pairKeyOf(canvasEdge('ab', 'a', 'b'))).toBe(pairKeyOf(objectionEdge('ba', 'b', 'a')));
      });
    });
  });
});

describe('directionKeyOf', () => {
  describe('GIVEN two lines between the same nodes in opposite directions', () => {
    describe('WHEN their direction keys are read', () => {
      test('THEN each direction has its own key', () => {
        expect(directionKeyOf(canvasEdge('ab', 'a', 'b'))).toBe('a->b');
        expect(directionKeyOf(canvasEdge('ba', 'b', 'a'))).toBe('b->a');
      });
    });
  });
});

describe('isEdgeEnding', () => {
  describe('GIVEN the stored endings and other values', () => {
    describe('WHEN they are checked', () => {
      test('THEN only an arrow and a bar are endings', () => {
        expect(isEdgeEnding('arrow')).toBe(true);
        expect(isEdgeEnding('bar')).toBe(true);
        expect(isEdgeEnding('dot')).toBe(false);
        expect(isEdgeEnding(undefined)).toBe(false);
      });
    });
  });
});
