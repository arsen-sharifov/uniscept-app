import { render } from '@testing-library/react';
import { Position, ReactFlowProvider } from '@xyflow/react';
import { beforeEach, describe, expect, test } from 'vitest';

import { canvasEdge, edgeProps } from '@mocks/canvas';
import { EDGE_GEOMETRY } from '@mocks/geometry';
import { CanvasEdge } from '@/components/Canvas/fragments';
import { PARALLEL_EDGE_INTERACTION_WIDTH, getCanvasEdgeCurve } from '@/lib/canvas';

const edgeGroup = () => document.querySelector('[data-export-edge="e1"]');
const edgePath = () => document.getElementById('e1');
const interactionPath = () => document.querySelector('.react-flow__edge-interaction');

describe('CanvasEdge', () => {
  describe('GIVEN a one-way edge whose stored handles differ from the sides it is drawn between', () => {
    beforeEach(() => {
      render(
        <svg>
          <CanvasEdge
            {...edgeProps({
              ...canvasEdge('e1', 'a', 'b'),
              sourceHandle: 'bottom',
              targetHandle: 'top',
              data: { bidirectional: false },
            })}
          />
        </svg>,
      );
    });

    describe('WHEN it renders', () => {
      test('THEN the path runs between the sides with the neutral arrow at the target only', () => {
        const path = getCanvasEdgeCurve({
          ...EDGE_GEOMETRY,
          sourceSide: 'right',
          targetSide: 'left',
          bidirectional: false,
        }).path;

        expect(edgePath()).toHaveAttribute('d', path);
        expect(edgePath()).toHaveAttribute('marker-end', 'url(#canvas-arrow)');
        expect(edgePath()).not.toHaveAttribute('marker-start');
      });

      test('THEN its group names the endpoints and handles for the export without a tone', () => {
        expect(edgeGroup()).toHaveAttribute('data-source', 'a');
        expect(edgeGroup()).toHaveAttribute('data-target', 'b');
        expect(edgeGroup()).toHaveAttribute('data-source-handle', 'bottom');
        expect(edgeGroup()).toHaveAttribute('data-target-handle', 'top');
        expect(edgeGroup()).not.toHaveAttribute('data-tone');
        expect(edgeGroup()).not.toHaveAttribute('data-bidirectional');
        expect(edgeGroup()).toHaveAttribute('data-kind', 'ordinary');
        expect(edgeGroup()).toHaveAttribute('data-ending', 'arrow');
        expect(edgeGroup()).not.toHaveAttribute('data-parallel');
        expect(edgeGroup()).not.toHaveAttribute('data-crowded');
      });
    });
  });

  describe('GIVEN a bidirectional edge', () => {
    beforeEach(() => {
      render(
        <svg>
          <CanvasEdge {...edgeProps({ ...canvasEdge('e1', 'a', 'b'), data: { bidirectional: true } })} />
        </svg>,
      );
    });

    describe('WHEN it renders', () => {
      test('THEN arrows sit at both ends of the shortened path', () => {
        const path = getCanvasEdgeCurve({
          ...EDGE_GEOMETRY,
          sourceSide: 'right',
          targetSide: 'left',
          bidirectional: true,
        }).path;

        expect(edgePath()).toHaveAttribute('marker-start', 'url(#canvas-arrow)');
        expect(edgePath()).toHaveAttribute('marker-end', 'url(#canvas-arrow)');
        expect(edgePath()).toHaveAttribute('d', path);
        expect(edgeGroup()).toHaveAttribute('data-bidirectional', 'true');
      });
    });
  });

  describe('GIVEN an objection drawn next to an ordinary line', () => {
    beforeEach(() => {
      render(
        <svg>
          <CanvasEdge
            {...edgeProps({
              ...canvasEdge('e1', 'a', 'b'),
              data: { kind: 'objection', bidirectional: false, isParallel: true },
            })}
            interactionWidth={PARALLEL_EDGE_INTERACTION_WIDTH}
          />
        </svg>,
        { wrapper: ReactFlowProvider },
      );
    });

    describe('WHEN it renders', () => {
      test('THEN it runs beside the ordinary line and ends with a bar at its target', () => {
        expect(edgePath()).toHaveAttribute(
          'd',
          getCanvasEdgeCurve({
            ...EDGE_GEOMETRY,
            sourceSide: 'right',
            targetSide: 'left',
            ending: 'bar',
            isParallel: true,
          }).path,
        );
        expect(edgePath()).toHaveAttribute('marker-end', 'url(#canvas-bar)');
        expect(edgePath()).not.toHaveAttribute('marker-start');
      });

      test('THEN it catches clicks only up to the line beside it', () => {
        expect(interactionPath()).toHaveAttribute('stroke-width', String(PARALLEL_EDGE_INTERACTION_WIDTH));
      });

      test('THEN its group tells the export the kind, the ending and the offset', () => {
        expect(edgeGroup()).toHaveAttribute('data-kind', 'objection');
        expect(edgeGroup()).toHaveAttribute('data-ending', 'bar');
        expect(edgeGroup()).toHaveAttribute('data-parallel', 'true');
        expect(edgeGroup()).toHaveAttribute('data-crowded', 'true');
      });
    });
  });

  describe('GIVEN an edge without handle ids', () => {
    beforeEach(() => {
      const { sourceHandle: _sourceHandle, targetHandle: _targetHandle, ...bareEdge } = canvasEdge('e1', 'a', 'b');

      render(
        <svg>
          <CanvasEdge {...edgeProps(bareEdge)} />
        </svg>,
      );
    });

    describe('WHEN it renders', () => {
      test('THEN its group names the sides it is drawn between as the handles', () => {
        expect(edgeGroup()).toHaveAttribute('data-source-handle', Position.Right);
        expect(edgeGroup()).toHaveAttribute('data-target-handle', Position.Left);
      });
    });
  });

  describe('GIVEN an edge without data, handle ids or sides', () => {
    beforeEach(() => {
      const { sourceHandle: _sourceHandle, targetHandle: _targetHandle, ...bareEdge } = canvasEdge('e1', 'a', 'b');

      render(
        <svg>
          <CanvasEdge
            {...edgeProps(bareEdge)}
            sourcePosition={undefined as never}
            targetPosition={undefined as never}
          />
        </svg>,
      );
    });

    describe('WHEN it renders', () => {
      test('THEN it runs from the bottom to the top with the neutral arrow', () => {
        expect(edgePath()).toHaveAttribute(
          'd',
          getCanvasEdgeCurve({
            ...EDGE_GEOMETRY,
            sourceSide: Position.Bottom,
            targetSide: Position.Top,
            bidirectional: false,
          }).path,
        );
        expect(edgePath()).toHaveAttribute('marker-end', 'url(#canvas-arrow)');
        expect(edgeGroup()).not.toHaveAttribute('data-source-handle');
      });
    });
  });
});
