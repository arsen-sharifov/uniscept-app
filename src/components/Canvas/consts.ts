import { BackgroundVariant, type DefaultEdgeOptions, Position } from '@xyflow/react';
import { AlertTriangle, CheckCircle2, CircleDashed, Flag, HelpCircle, Link2, XCircle } from 'lucide-react';
import type { DateTimeFormatOptions } from 'next-intl';

import type {
  ICanvasSkeletonNode,
  IEdgeKindStyle,
  IHandlePosition,
  INodeBandStyle,
  TCanvasPattern,
  TEdgeKind,
  TFitPadding,
  TNodeBandTone,
  TVisibleSaveStatus,
} from '@interfaces';
import { FLOW_NODE_SELECTOR } from '@constants';
import { ECanvasTool, LineToBar } from '@/components/tools';

export const HANDLE_POSITIONS: IHandlePosition[] = [
  { id: 'top', position: Position.Top },
  { id: 'left', position: Position.Left },
  { id: 'right', position: Position.Right },
  { id: 'bottom', position: Position.Bottom },
];

export const ARRIVAL_FIT_DURATION_MS = 700;
export const ARRIVAL_FIT_PADDING = 0.25;
export const ARRIVAL_CLEANUP_MS = 1600;

export const BACKGROUND_DOT_GAP = 26;

export const BACKGROUND_SIZE_BY_PATTERN: Record<Exclude<TCanvasPattern, 'none'>, number> = {
  dots: 1.5,
  lines: 1.1,
  cross: 6,
};

export const BACKGROUND_VARIANT_BY_PATTERN: Record<Exclude<TCanvasPattern, 'none'>, BackgroundVariant> = {
  dots: BackgroundVariant.Dots,
  lines: BackgroundVariant.Lines,
  cross: BackgroundVariant.Cross,
};

export const RUBBER_LINE_STROKE_WIDTH = 2;
export const RUBBER_LINE_DASH_ARRAY = '6 4';
export const RUBBER_LINE_DOT_RADIUS = 3.5;
export const RUBBER_LINE_DOT_STROKE_WIDTH = 1.5;

export const CONNECTION_RADIUS = 32;
export const NODE_DRAG_THRESHOLD = 3;
export const TOUCH_MOVE_TOLERANCE_PX = 10;
export const RAISED_NODE_Z_INDEX = 2000;
export const OVERLAY_VIEWPORT_MARGIN = 8;

export const DRAGGABLE_NODE_SELECTOR = `${FLOW_NODE_SELECTOR}.draggable`;

export const LONG_PRESS_MS = 500;
export const FLOW_SURFACE_SELECTOR = '.react-flow';
export const LONG_PRESS_IGNORED_SELECTOR = '.react-flow__handle, .nokey, [contenteditable="true"], input, textarea';

export const FLOW_VIEWPORT_SELECTOR = '.react-flow__viewport';
export const NODE_CARD_SELECTOR = `.nokey, ${FLOW_NODE_SELECTOR}`;
export const NODE_REVEAL_MARGIN_PX = 12;
export const NODE_READING_ZOOM = 1;
export const NODE_ENLARGE_BELOW_ZOOM = 0.85;
export const NODE_ENLARGE_DURATION_MS = 200;
export const TOOLBAR_SELECTOR = '[data-toolbar]';
export const COMMENTS_SHEET_SELECTOR = '[data-comments-sheet]';
export const BAR_STRIP_SELECTOR = '[data-bar-strip]';
export const SELECTION_REVEAL_DELAY_MS = 320;
export const SELECTION_REVEAL_DURATION_MS = 220;

export const TOUCH_SCALE_PROPERTY = '--canvas-touch-scale';
export const TOUCH_SCALE_MIN = 0.5;
export const TOUCH_SCALE_MAX = 2;
export const TOUCH_SCALE_STEP = 0.25;

export const ZOOM_STEP_FACTOR = 1.25;
export const ZOOM_MIN = 0.2;
export const ZOOM_MAX = 4;
export const ZOOM_DURATION_MS = 200;

const SNAP_GRID_PX = 16;
export const SNAP_GRID: [number, number] = [SNAP_GRID_PX, SNAP_GRID_PX];

export const ALIGN_GUIDE_THRESHOLD_PX = 4;
export const ALIGN_GUIDE_STROKE_WIDTH = 1;
export const ALIGN_GUIDE_DASH_ARRAY = '4 4';

export const MIDDLE_MOUSE_BUTTON = 1;
export const PAN_BUTTONS_ALL: number[] = [0, MIDDLE_MOUSE_BUTTON];
export const PAN_BUTTONS_MIDDLE: number[] = [MIDDLE_MOUSE_BUTTON];

export const PRO_OPTIONS = { hideAttribution: true } as const;

export const EDGE_STROKE = 'var(--text-subtle)';

export const EDGE_OBJECTION_STROKE = 'var(--objection)';

export const EDGE_ARROW_MARKER_ID = 'canvas-arrow';

export const EDGE_BAR_MARKER_ID = 'canvas-bar';

export const EDGE_KIND_BY_TOOL: Partial<Record<ECanvasTool, TEdgeKind>> = {
  [ECanvasTool.Connect]: 'ordinary',
  [ECanvasTool.ConnectObjection]: 'objection',
};

export const EDGE_KIND_STYLES: Record<TEdgeKind, IEdgeKindStyle> = {
  ordinary: { stroke: EDGE_STROKE, markerId: EDGE_ARROW_MARKER_ID, rubberStroke: 'var(--accent)' },
  objection: {
    stroke: EDGE_OBJECTION_STROKE,
    markerId: EDGE_BAR_MARKER_ID,
    rubberStroke: EDGE_OBJECTION_STROKE,
    connectionLineStyle: { stroke: EDGE_OBJECTION_STROKE },
    label: {
      copyKey: 'objection',
      icon: LineToBar,
      className: 'border-[color:var(--objection)]/35 text-[color:var(--objection)]',
    },
  },
};

export const DEFAULT_EDGE_OPTIONS: DefaultEdgeOptions = {
  type: 'default',
};

export const ARIA_LABEL_KEY_BY_STATUS: Record<TVisibleSaveStatus, 'errorTitle' | 'offline' | 'retrying'> = {
  error: 'errorTitle',
  offline: 'offline',
  retrying: 'retrying',
};

export const HISTORY_ACCESS_KEYS = ['userId', 'isOwner', 'canEditCanvas', 'canComment'] as const;

export const LOAD_TIMEOUT_MS = 15000;
export const LOAD_TIMEOUT_MESSAGE = 'Request timed out';

export const FRESH_FIT_PADDING = 0.22;
export const COMPACT_FIT_PADDING: TFitPadding = { top: '20px', right: '16px', bottom: '20px', left: '16px' };
export const FIT_REQUEST_DURATION_MS = 240;

export const NODE_BAND_TONES: Record<TNodeBandTone, INodeBandStyle> = {
  question: { icon: HelpCircle, color: 'var(--question)' },
  reference: { icon: Link2, color: 'var(--ref)' },
  answer: { icon: Flag, color: 'var(--decision)' },
  valid: { icon: CheckCircle2, color: 'var(--status-success)' },
  invalid: { icon: XCircle, color: 'var(--status-error)' },
  affected: { icon: AlertTriangle, color: 'var(--status-warning)' },
  open: { icon: CircleDashed, color: 'var(--text-muted)' },
};

export const NODE_ALARM_WASHES: Partial<Record<TNodeBandTone, string>> = {
  invalid: 'color-mix(in srgb, var(--status-error) var(--node-wash), transparent)',
  affected: 'color-mix(in srgb, var(--status-warning) var(--node-wash), transparent)',
};

export const CANVAS_SKELETON_NODES: readonly ICanvasSkeletonNode[] = [
  { id: 'question', x: 50, y: 24, width: 236, lines: 2 },
  { id: 'left', x: 31, y: 50, width: 208, lines: 2 },
  { id: 'right', x: 66, y: 48, width: 196, lines: 1 },
  { id: 'answer', x: 49, y: 72, width: 224, lines: 2 },
];

export const REFERENCE_SKELETON_ROWS: readonly string[] = ['w-40', 'w-28', 'w-36', 'w-24'];

export const CLOCK_TICK_MS = 60 * 1000;
export const JUST_NOW_MS = 60 * 1000;
export const RELATIVE_TIME_LIMIT_MS = 7 * 24 * 60 * 60 * 1000;

export const SHORT_DATE_FORMAT: DateTimeFormatOptions = { day: 'numeric', month: 'short' };
export const SHORT_DATE_WITH_YEAR_FORMAT: DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' };
export const EXACT_TIMESTAMP_FORMAT: DateTimeFormatOptions = { dateStyle: 'medium', timeStyle: 'short' };

export const MAX_REPLIER_AVATARS = 3;
