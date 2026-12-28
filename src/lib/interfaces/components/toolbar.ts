import type { LucideIcon } from 'lucide-react';
import type { KeyboardEvent, MouseEvent, RefObject } from 'react';

import type { ICanvasAction, TCanvasExportFormat, TTourAnchor, TTranslations } from '@interfaces';

export type TToolKind = 'mode' | 'action';

export type TToolTone = 'success' | 'error' | 'decision';

export interface IToolItem {
  id: string;
  icon: LucideIcon;
  label?: string;
  description?: string;
  touchHint?: string;
  shortcut?: string;
  kind?: TToolKind;
  tone?: TToolTone;
  disabled?: boolean;
}

export interface IToolToneColors {
  ink: string;
  fill: string;
}

export interface IToolHoverState {
  tool: IToolItem;
  top: number;
}

export interface IToolGroup {
  id: string;
  label?: string;
  tools: IToolItem[];
}

export interface IToolbarModel {
  groups: IToolGroup[];
  pendingGroups: IToolGroup[];
  shortcutGroups: IToolGroup[];
  activeTool: string;
  handleToolClick: (id: string) => void;
}

export interface IBarLayout {
  barTools: IToolItem[];
  sheetGroups: IToolGroup[];
}

export type TToolbarTone = TToolTone | 'neutral' | 'active';

export interface ISelectionActions {
  actions: ICanvasAction[];
  linkActions: ICanvasAction[];
  clearSelection: () => void;
}

export interface IToolAvailability {
  canUndo: boolean;
  canRedo: boolean;
  canEditCanvas: boolean;
}

export type TCanvasToolsTranslations = TTranslations['platform']['canvas']['tools'];

export type TTextFormattingTranslations = TTranslations['platform']['canvas']['formatting'];

export type TMenuOpener = 'pointer' | 'keyboard';

export interface IUseToolbarMenuOptions {
  isBusy?: boolean;
  view?: string;
  keepOpenSelector?: string;
}

interface IToolbarMenuModel {
  open: boolean;
  menuId: string;
  rootRef: RefObject<HTMLDivElement | null>;
  buttonRef: RefObject<HTMLButtonElement | null>;
  menuRef: RefObject<HTMLDivElement | null>;
  toggle: (event: MouseEvent<HTMLButtonElement>) => void;
  handleKeyDown: (event: KeyboardEvent<HTMLElement>) => void;
}

export interface IToolbarMenu extends IToolbarMenuModel {
  close: (restoreFocus: boolean) => void;
}

export interface ICanvasExportState {
  disabled: boolean;
  loading: boolean;
  hint: string | null;
}

export interface ICanvasExportModel extends ICanvasExportState {
  clearHint: () => void;
  exportFormat: (format: TCanvasExportFormat) => Promise<boolean>;
}

export interface IExportMenuModel extends IToolbarMenuModel, ICanvasExportState {
  exportFormat: (format: TCanvasExportFormat) => void;
}

export type THelpMenuAction = 'shortcuts' | 'guides';

export type THelpMenuLabelKey = 'menuShortcuts' | 'menuGuides';

export interface IHelpMenuItem {
  id: THelpMenuAction;
  icon: LucideIcon;
  labelKey: THelpMenuLabelKey;
  tour?: TTourAnchor;
}
