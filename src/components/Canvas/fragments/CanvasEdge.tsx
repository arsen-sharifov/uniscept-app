import { BaseEdge, EdgeLabelRenderer, type EdgeProps, Position } from '@xyflow/react';

import type { TCanvasEdge } from '@interfaces';

import { DEFAULT_EDGE_KIND, EDGE_KIND_RULES, getCanvasEdgeCurve } from '@/lib/canvas';

import { EDGE_KIND_STYLES } from '../consts';
import { EdgeLabel } from './EdgeLabel';

export const CanvasEdge = ({
  id,
  source: sourceId,
  target: targetId,
  sourceHandleId,
  targetHandleId,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style,
  data,
  interactionWidth,
}: EdgeProps<TCanvasEdge>) => {
  const kind = data?.kind ?? DEFAULT_EDGE_KIND;
  const bidirectional = data?.bidirectional === true;
  const isParallel = data?.isParallel === true;
  const { ending } = EDGE_KIND_RULES[kind];
  const { markerId, label } = EDGE_KIND_STYLES[kind];

  const { path, labelX, labelY } = getCanvasEdgeCurve({
    sourceX,
    sourceY,
    targetX,
    targetY,
    sourceSide: sourcePosition ?? Position.Bottom,
    targetSide: targetPosition ?? Position.Top,
    bidirectional,
    ending,
    isParallel,
  });

  return (
    <g
      data-export-edge={id}
      data-source={sourceId}
      data-target={targetId}
      data-source-handle={sourceHandleId ?? sourcePosition}
      data-target-handle={targetHandleId ?? targetPosition}
      data-kind={kind}
      data-ending={ending}
      data-bidirectional={bidirectional || undefined}
      data-parallel={isParallel || undefined}
      data-crowded={interactionWidth !== undefined || undefined}
    >
      <BaseEdge
        id={id}
        path={path}
        markerStart={bidirectional ? `url(#${markerId})` : undefined}
        markerEnd={`url(#${markerId})`}
        style={style}
        interactionWidth={interactionWidth}
      />
      {label && (
        <EdgeLabelRenderer>
          <EdgeLabel edgeId={id} x={labelX} y={labelY} label={label} />
        </EdgeLabelRenderer>
      )}
    </g>
  );
};
