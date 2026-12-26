import {
  CheckCircle,
  ExternalLink,
  Flag,
  Hand,
  Link2,
  MousePointer2,
  PlusCircle,
  Redo2,
  Trash2,
  Undo2,
  XCircle,
  ZoomIn,
  ZoomOut,
  createLucideIcon,
} from 'lucide-react';

import type { TCanvasToolsTranslations, IToolGroup, IToolItem, TTextFormattingTranslations } from '@interfaces';

import { RICH_TEXT_LINK, RICH_TEXT_LISTS, RICH_TEXT_STYLES } from '@/lib/richText';

export enum ECanvasTool {
  Select = 'select',
  Pan = 'pan',
  ZoomIn = 'zoom-in',
  ZoomOut = 'zoom-out',
  AddNode = 'add-node',
  Connect = 'connect',
  ConnectObjection = 'connect-objection',
  Delete = 'delete',
  ValidPath = 'valid-path',
  InvalidPath = 'invalid-path',
  Answer = 'answer',
  CrossReference = 'cross-reference',
  Undo = 'undo',
  Redo = 'redo',
}

const CANVAS_TOOL_VALUES = new Set<string>(Object.values(ECanvasTool));

export const LineToBar = createLucideIcon('LineToBar', [
  ['path', { d: 'M3 12h14', key: 'line' }],
  ['path', { d: 'M19 6v12', key: 'bar' }],
]);

export const isCanvasTool = (value: string): value is ECanvasTool => CANVAS_TOOL_VALUES.has(value);

export const buildCanvasTools = (t: TCanvasToolsTranslations): Record<ECanvasTool, IToolItem> => ({
  [ECanvasTool.Select]: {
    id: ECanvasTool.Select,
    icon: MousePointer2,
    label: t.items.select.label,
    description: t.items.select.description,
    shortcut: 'V',
  },
  [ECanvasTool.Pan]: {
    id: ECanvasTool.Pan,
    icon: Hand,
    label: t.items.pan.label,
    description: t.items.pan.description,
    touchHint: t.items.pan.touchHint,
    shortcut: 'H',
  },
  [ECanvasTool.ZoomIn]: {
    id: ECanvasTool.ZoomIn,
    icon: ZoomIn,
    label: t.items.zoomIn.label,
    description: t.items.zoomIn.description,
    touchHint: t.items.zoomIn.touchHint,
    shortcut: '+',
  },
  [ECanvasTool.ZoomOut]: {
    id: ECanvasTool.ZoomOut,
    icon: ZoomOut,
    label: t.items.zoomOut.label,
    description: t.items.zoomOut.description,
    touchHint: t.items.zoomOut.touchHint,
    shortcut: '-',
  },
  [ECanvasTool.AddNode]: {
    id: ECanvasTool.AddNode,
    icon: PlusCircle,
    label: t.items.addNode.label,
    description: t.items.addNode.description,
    touchHint: t.items.addNode.touchHint,
    shortcut: 'N',
  },
  [ECanvasTool.Connect]: {
    id: ECanvasTool.Connect,
    icon: Link2,
    label: t.items.connect.label,
    description: t.items.connect.description,
    touchHint: t.items.connect.touchHint,
    shortcut: 'C',
  },
  [ECanvasTool.ConnectObjection]: {
    id: ECanvasTool.ConnectObjection,
    icon: LineToBar,
    label: t.items.connectObjection.label,
    description: t.items.connectObjection.description,
    touchHint: t.items.connectObjection.touchHint,
    shortcut: 'O',
  },
  [ECanvasTool.Delete]: {
    id: ECanvasTool.Delete,
    icon: Trash2,
    label: t.items.delete.label,
    description: t.items.delete.description,
    touchHint: t.items.delete.touchHint,
    shortcut: 'D',
  },
  [ECanvasTool.ValidPath]: {
    id: ECanvasTool.ValidPath,
    icon: CheckCircle,
    label: t.items.validPath.label,
    description: t.items.validPath.description,
    touchHint: t.items.validPath.touchHint,
    shortcut: 'Y',
    tone: 'success',
  },
  [ECanvasTool.InvalidPath]: {
    id: ECanvasTool.InvalidPath,
    icon: XCircle,
    label: t.items.invalidPath.label,
    description: t.items.invalidPath.description,
    touchHint: t.items.invalidPath.touchHint,
    shortcut: 'X',
    tone: 'error',
  },
  [ECanvasTool.Answer]: {
    id: ECanvasTool.Answer,
    icon: Flag,
    label: t.items.answer.label,
    description: t.items.answer.description,
    touchHint: t.items.answer.touchHint,
    shortcut: 'A',
    tone: 'decision',
  },
  [ECanvasTool.CrossReference]: {
    id: ECanvasTool.CrossReference,
    icon: ExternalLink,
    label: t.items.crossReference.label,
    description: t.items.crossReference.description,
    touchHint: t.items.crossReference.touchHint,
    shortcut: 'R',
  },
  [ECanvasTool.Undo]: {
    id: ECanvasTool.Undo,
    icon: Undo2,
    label: t.items.undo.label,
    description: t.items.undo.description,
    shortcut: '⌘Z',
    kind: 'action',
  },
  [ECanvasTool.Redo]: {
    id: ECanvasTool.Redo,
    icon: Redo2,
    label: t.items.redo.label,
    description: t.items.redo.description,
    shortcut: '⌘⇧Z',
    kind: 'action',
  },
});

export const buildCanvasToolGroups = (t: TCanvasToolsTranslations): IToolGroup[] => {
  const tools = buildCanvasTools(t);

  return [
    {
      id: 'navigate',
      label: t.groups.navigate,
      tools: [tools[ECanvasTool.Select], tools[ECanvasTool.Pan], tools[ECanvasTool.ZoomIn], tools[ECanvasTool.ZoomOut]],
    },
    {
      id: 'history',
      label: t.groups.history,
      tools: [tools[ECanvasTool.Undo], tools[ECanvasTool.Redo]],
    },
    {
      id: 'build',
      label: t.groups.build,
      tools: [
        tools[ECanvasTool.AddNode],
        tools[ECanvasTool.Connect],
        tools[ECanvasTool.ConnectObjection],
        tools[ECanvasTool.Delete],
      ],
    },
    {
      id: 'decide',
      label: t.groups.decide,
      tools: [tools[ECanvasTool.ValidPath], tools[ECanvasTool.InvalidPath], tools[ECanvasTool.Answer]],
    },
    {
      id: 'link',
      label: t.groups.link,
      tools: [tools[ECanvasTool.CrossReference]],
    },
  ];
};

export const buildTextFormattingGroup = (t: TTextFormattingTranslations): IToolGroup => ({
  id: 'text',
  label: t.shortcutsGroup,
  tools: [...RICH_TEXT_STYLES, RICH_TEXT_LINK, ...RICH_TEXT_LISTS].map(({ id, icon, shortcut }) => ({
    id,
    icon,
    label: t[id],
    shortcut,
  })),
});
