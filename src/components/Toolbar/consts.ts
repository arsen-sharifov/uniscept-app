import { Compass, Keyboard } from 'lucide-react';

import type {
  IHelpMenuItem,
  IToolToneColors,
  TCanvasActionId,
  TCanvasExportFormat,
  TToolbarTone,
  TToolTone,
  TTourAnchor,
} from '@interfaces';
import { APP_OVERLAY_SELECTOR } from '@constants';
import { ECanvasTool } from '@/components/tools';

export const EDIT_GROUP_IDS: ReadonlySet<string> = new Set(['build', 'decide', 'link']);

export const HELP_MENU_ITEMS: readonly IHelpMenuItem[] = [
  { id: 'shortcuts', icon: Keyboard, labelKey: 'menuShortcuts', tour: 'helpMenuShortcuts' },
  { id: 'guides', icon: Compass, labelKey: 'menuGuides' },
];

export const TOOL_TONES: Record<TToolTone, IToolToneColors> = {
  success: { ink: 'var(--status-success)', fill: 'var(--status-success-bg)' },
  error: { ink: 'var(--status-error)', fill: 'var(--status-error-bg)' },
  decision: { ink: 'var(--decision)', fill: 'var(--decision-soft)' },
};

export const TOOL_ANCHORS: Partial<Record<string, TTourAnchor>> = {
  [ECanvasTool.Select]: 'toolbarSelect',
  [ECanvasTool.Pan]: 'toolbarPan',
  [ECanvasTool.ZoomIn]: 'toolbarZoomIn',
  [ECanvasTool.Undo]: 'toolbarUndo',
  [ECanvasTool.AddNode]: 'toolbarAddNode',
  [ECanvasTool.Connect]: 'toolbarConnect',
  [ECanvasTool.ConnectObjection]: 'toolbarConnectObjection',
  [ECanvasTool.Delete]: 'toolbarDelete',
  [ECanvasTool.ValidPath]: 'toolbarValidPath',
  [ECanvasTool.InvalidPath]: 'toolbarInvalidPath',
  [ECanvasTool.Answer]: 'toolbarAnswer',
  [ECanvasTool.CrossReference]: 'toolbarCrossReference',
};

export const TOOL_SHEET_ANCHORS = [
  ...Object.values(TOOL_ANCHORS),
  'toolbarExport',
  'exportMenu',
  'helpMenuShortcuts',
].join(' ');

export const BAR_TOOL_IDS: readonly ECanvasTool[] = [
  ECanvasTool.Undo,
  ECanvasTool.Redo,
  ECanvasTool.AddNode,
  ECanvasTool.Connect,
];

export const SELECTION_ACTION_IDS: readonly TCanvasActionId[] = [
  'open',
  'edit',
  'comment',
  'valid',
  'invalid',
  'answer',
  'objection',
  'duplicate',
  'delete',
];

export const LINK_ACTION_BY_TOOL: Partial<Record<string, TCanvasActionId>> = {
  [ECanvasTool.Connect]: 'connect',
  [ECanvasTool.ConnectObjection]: 'objection',
};

export const BAR_SKELETON_KEYS: readonly string[] = ['first', 'second', 'third', 'fourth', 'fifth'];

export const FILLED_TONES: Record<TToolbarTone, string> = {
  neutral: 'bg-[color:var(--surface-soft)] text-[color:var(--text-muted)]',
  active: 'bg-[color:var(--accent-soft)] text-[color:var(--accent-text)]',
  success: 'bg-[color:var(--status-success-bg)] text-[color:var(--status-success)]',
  error: 'bg-[color:var(--status-error-bg)] text-[color:var(--status-error)]',
  decision: 'bg-[color:var(--decision-soft)] text-[color:var(--decision)]',
};

export const BAR_TONES: Record<TToolbarTone, string> = {
  neutral: 'text-current',
  active: 'text-[color:var(--accent-text)]',
  success: 'text-[color:var(--status-success)]',
  error: 'text-[color:var(--status-error)]',
  decision: 'text-[color:var(--decision)]',
};

export const ACTION_TONES: Partial<Record<TCanvasActionId, TToolbarTone>> = {
  valid: 'success',
  invalid: 'error',
  answer: 'decision',
};

export const SHEET_SPAN_CLASSES: Record<number, string> = {
  2: 'col-span-2',
  3: 'col-span-3',
};

export const TOOLTIP_DELAY_MS = 450;
export const TOOLTIP_PARKED_TOP_PX = -1000;

export const FLASH_DURATION_MS = 220;

export const ICON_STROKE = 1.75;

export const PRIMARY_ICON_STROKE = 2.5;

export const EXPORT_FORMATS: readonly TCanvasExportFormat[] = ['png', 'jpg', 'svg'];

export const TOOL_KEY_MAP: Record<string, ECanvasTool> = {
  v: ECanvasTool.Select,
  h: ECanvasTool.Pan,
  '=': ECanvasTool.ZoomIn,
  '+': ECanvasTool.ZoomIn,
  '-': ECanvasTool.ZoomOut,
  n: ECanvasTool.AddNode,
  c: ECanvasTool.Connect,
  o: ECanvasTool.ConnectObjection,
  d: ECanvasTool.Delete,
  y: ECanvasTool.ValidPath,
  x: ECanvasTool.InvalidPath,
  a: ECanvasTool.Answer,
  r: ECanvasTool.CrossReference,
};

export const SELECT_DELETE_KEYS: readonly string[] = ['Backspace', 'Delete'];

export const SHORTCUT_MUTED_SELECTOR = `${APP_OVERLAY_SELECTOR}, .nokey`;

export const LETTER_PATTERN = /^\p{L}$/u;

export const LATIN_LETTER_PATTERN = /^[a-z]$/i;

export const LETTER_KEY_CODE_PATTERN = /^Key([A-Z])$/;

export const SHORTCUT_MODIFIER_TOKENS: ReadonlySet<string> = new Set(['⌘', '⇧', '⌥', '⌃']);

export const ARIA_KEY_NAMES: Record<string, string> = {
  '⌘': 'Meta',
  '⌃': 'Control',
  '⌥': 'Alt',
  '⇧': 'Shift',
  '+': 'Plus',
};
