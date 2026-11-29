import { Position, type XYPosition } from '@xyflow/react';

import type { IEdgeEndingMarker, IEdgeKindRule, TEdgeEnding, TEdgeKind, THandleId } from '@interfaces';

export const HANDLE_IDS: readonly THandleId[] = ['top', 'right', 'bottom', 'left'];

export const DEFAULT_NODE_WIDTH = 160;
export const DEFAULT_NODE_HEIGHT = 40;

export const POSITION_BY_HANDLE: Record<THandleId, Position> = {
  top: Position.Top,
  right: Position.Right,
  bottom: Position.Bottom,
  left: Position.Left,
};

export const SIDE_NORMALS: Record<THandleId, XYPosition> = {
  top: { x: 0, y: -1 },
  bottom: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

export const ARROW_LENGTH = 10;

export const BAR_THICKNESS = 3;

export const EDGE_STROKE_WIDTH = 1.75;

export const EDGE_ENDING_INSETS: Record<TEdgeEnding, number> = {
  arrow: ARROW_LENGTH,
  bar: BAR_THICKNESS,
};

export const PARALLEL_EDGE_OFFSET = 9;
export const PARALLEL_EDGE_INTERACTION_WIDTH = PARALLEL_EDGE_OFFSET;

export const EDGE_CURVATURE = 0.16;

export const ARROW_MARKER_ATTRIBUTES = {
  viewBox: '0 0 12 9',
  markerWidth: 12,
  markerHeight: 9,
  refX: 0,
  refY: 4.5,
  orient: 'auto-start-reverse',
  markerUnits: 'userSpaceOnUse',
} as const;

export const ARROW_PATH_D = 'M 0 0 L 12 4.5 L 0 9 L 2.4 4.5 Z';

export const BAR_MARKER_ATTRIBUTES = {
  viewBox: '0 0 3 14',
  markerWidth: 3,
  markerHeight: 14,
  refX: 0,
  refY: 7,
  orient: 'auto-start-reverse',
  markerUnits: 'userSpaceOnUse',
} as const;

export const BAR_PATH_D = 'M 0 0 H 3 V 14 H 0 Z';

export const EDGE_ENDING_MARKERS: Record<TEdgeEnding, IEdgeEndingMarker> = {
  arrow: { attributes: ARROW_MARKER_ATTRIBUTES, path: ARROW_PATH_D },
  bar: { attributes: BAR_MARKER_ATTRIBUTES, path: BAR_PATH_D },
};

export const DEFAULT_EDGE_KIND: TEdgeKind = 'ordinary';

export const EDGE_KIND_RULES: Record<TEdgeKind, IEdgeKindRule> = {
  ordinary: { ending: 'arrow', canJoinReverse: true, canTouchQuestion: true },
  objection: { ending: 'bar', canJoinReverse: false, canTouchQuestion: false },
};

export const CANVAS_HISTORY_LIMIT = 100;

export const DUPLICATE_NODE_OFFSET = 24;

export const MAX_NODE_LABEL_LENGTH = 5000;

export const MAX_COMMENT_LENGTH = 5000;
