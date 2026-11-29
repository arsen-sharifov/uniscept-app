import { type Edge, type XYPosition, getBezierPath } from '@xyflow/react';

import type { ICanvasEdgeCurve, ICanvasEdgeGeometry, TEdgeEnding, TEdgeKind, THandleId } from '@interfaces';

import {
  ARROW_LENGTH,
  DEFAULT_EDGE_KIND,
  EDGE_CURVATURE,
  EDGE_ENDING_INSETS,
  EDGE_KIND_RULES,
  PARALLEL_EDGE_OFFSET,
  POSITION_BY_HANDLE,
  SIDE_NORMALS,
} from '../consts';

export const offsetAlongSide = (point: XYPosition, side: THandleId, amount: number): XYPosition => ({
  x: point.x + SIDE_NORMALS[side].x * amount,
  y: point.y + SIDE_NORMALS[side].y * amount,
});

const offsetAcrossLine = (point: XYPosition, side: THandleId, lineNormal: XYPosition, amount: number): XYPosition => {
  const tangent = { x: SIDE_NORMALS[side].y, y: SIDE_NORMALS[side].x };
  const signedAmount = tangent.x * lineNormal.x + tangent.y * lineNormal.y < 0 ? -amount : amount;

  return { x: point.x + tangent.x * signedAmount, y: point.y + tangent.y * signedAmount };
};

export const getCanvasEdgeCurve = ({
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourceSide,
  targetSide,
  bidirectional,
  ending = EDGE_KIND_RULES[DEFAULT_EDGE_KIND].ending,
  isParallel,
}: ICanvasEdgeGeometry): ICanvasEdgeCurve => {
  const shift = isParallel ? PARALLEL_EDGE_OFFSET : 0;
  const lineNormal = { x: sourceY - targetY, y: targetX - sourceX };
  const source = offsetAcrossLine({ x: sourceX, y: sourceY }, sourceSide, lineNormal, shift);
  const target = offsetAlongSide(
    offsetAcrossLine({ x: targetX, y: targetY }, targetSide, lineNormal, shift),
    targetSide,
    EDGE_ENDING_INSETS[ending],
  );
  const start = bidirectional ? offsetAlongSide(source, sourceSide, ARROW_LENGTH) : source;

  const [path, labelX, labelY] = getBezierPath({
    sourceX: start.x,
    sourceY: start.y,
    targetX: target.x,
    targetY: target.y,
    sourcePosition: POSITION_BY_HANDLE[sourceSide],
    targetPosition: POSITION_BY_HANDLE[targetSide],
    curvature: EDGE_CURVATURE,
  });

  return { path, labelX, labelY };
};

const linkedIdsByEdges = new WeakMap<readonly Edge[], ReadonlySet<string>>();

export const findLinkedNodeIds = (edges: readonly Edge[]): ReadonlySet<string> => {
  const cached = linkedIdsByEdges.get(edges);
  if (cached) return cached;

  const linked = new Set(edges.flatMap((edge) => [edge.source, edge.target]));
  linkedIdsByEdges.set(edges, linked);

  return linked;
};

export const isEdgeKind = (value: unknown): value is TEdgeKind =>
  typeof value === 'string' && Object.hasOwn(EDGE_KIND_RULES, value);

export const edgeKindOf = (edge: Edge): TEdgeKind => {
  const kind = edge.data?.kind;

  return isEdgeKind(kind) ? kind : DEFAULT_EDGE_KIND;
};

export const pairKeyOf = ({ source, target }: Edge): string =>
  source < target ? `${source}|${target}` : `${target}|${source}`;

export const directionKeyOf = ({ source, target }: Pick<Edge, 'source' | 'target'>): string => `${source}->${target}`;

export const isEdgeEnding = (value: string | undefined): value is TEdgeEnding =>
  value !== undefined && Object.hasOwn(EDGE_ENDING_INSETS, value);

export const withReverseEdgeIds = (edges: readonly Edge[], ids: readonly string[]): string[] => {
  const picked = edges.filter((edge) => ids.includes(edge.id) && EDGE_KIND_RULES[edgeKindOf(edge)].canJoinReverse);
  const reverseIds = edges
    .filter((edge) => !ids.includes(edge.id) && EDGE_KIND_RULES[edgeKindOf(edge)].canJoinReverse)
    .filter((edge) => picked.some((pick) => pick.source === edge.target && pick.target === edge.source))
    .map((edge) => edge.id);

  return [...ids, ...reverseIds];
};
