'use client';

import { LayoutGrid } from 'lucide-react';
import { useRef, useState } from 'react';

import type { IToolItem, TCanvasExportFormat } from '@interfaces';
import { TOUR_SURFACE_SELECTOR } from '@constants';
import { ECanvasTool } from '@/components/tools';
import { useTranslations } from '@/i18n';
import { isCanvasPanelOpen } from '@/lib/canvas';
import { useCanvasStore } from '@/lib/stores';

import { LINK_ACTION_BY_TOOL, TOOL_SHEET_ANCHORS } from '../consts';
import { useCanvasExport, useHelpActions, useSelectionActions, useToolbarMenu } from '../hooks';
import { splitToolsForBar } from '../utils';
import { ActiveToolHint } from './ActiveToolHint';
import { BarButton } from './BarButton';
import { BarSheet } from './BarSheet';
import { BarSkeleton } from './BarSkeleton';
import { BarStrip } from './BarStrip';
import { BarTools } from './BarTools';
import { ExportSheet } from './ExportSheet';
import { SelectionActions } from './SelectionActions';
import { ToolbarFrame } from './ToolbarFrame';
import type { IToolbarLayoutProps } from './ToolRail';
import { ToolSheet } from './ToolSheet';

export const CompactToolbar = ({
  threadId = '',
  threadName = '',
  groups,
  pendingGroups,
  activeTool = ECanvasTool.Select,
  onToolClick,
  onShortcuts,
}: IToolbarLayoutProps) => {
  const t = useTranslations();
  const isPanelOpen = useCanvasStore(isCanvasPanelOpen);
  const { actions, linkActions, clearSelection } = useSelectionActions();
  const { clearHint, exportFormat, ...exportModel } = useCanvasExport(threadId, threadName);
  const exportSheetRef = useRef<HTMLDivElement>(null);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const { open, menuId, rootRef, buttonRef, menuRef, toggle, handleKeyDown, close } = useToolbarMenu({
    view: isExportOpen ? 'export' : 'tools',
    keepOpenSelector: TOUR_SURFACE_SELECTOR,
  });
  const helpActions = useHelpActions(open, onShortcuts);

  if (!open && isExportOpen) setIsExportOpen(false);

  const { barTools, sheetGroups } = splitToolsForBar(groups);
  const pickedTool = groups
    .flatMap((group) => group.tools)
    .find((tool) => tool.id === activeTool && tool.id !== ECanvasTool.Select);
  const isPickedInBar = barTools.some((tool) => tool.id === pickedTool?.id);

  const pickTool = ({ id }: IToolItem) => {
    close(false);
    if (id === activeTool) {
      onToolClick(ECanvasTool.Select);

      return;
    }

    onToolClick(id);
    linkActions.find((action) => action.id === LINK_ACTION_BY_TOOL[id])?.run();
  };

  const handleExport = async (format: TCanvasExportFormat) => {
    const isDownloaded = await exportFormat(format);
    if (isDownloaded && exportSheetRef.current) close(true);
  };

  const renderStrip = () => {
    if (open || isPanelOpen) return null;
    if (pickedTool) {
      return (
        <BarStrip
          label={pickedTool.label ?? pickedTool.id}
          closeLabel={t.platform.canvas.bar.leaveTool}
          closeAnchor="toolbarSelect"
          onClose={() => onToolClick(ECanvasTool.Select)}
        >
          <ActiveToolHint tool={pickedTool} isInBar={isPickedInBar} />
        </BarStrip>
      );
    }
    if (actions.length === 0) return null;

    return (
      <BarStrip
        label={t.platform.canvas.context.ariaLabel}
        closeLabel={t.platform.canvas.bar.clearSelection}
        onClose={clearSelection}
      >
        <SelectionActions actions={actions} />
      </BarStrip>
    );
  };

  const renderSheet = () =>
    isExportOpen ? (
      <ExportSheet
        {...exportModel}
        ref={exportSheetRef}
        onBack={() => setIsExportOpen(false)}
        onExport={handleExport}
      />
    ) : (
      <ToolSheet
        groups={sheetGroups}
        activeTool={activeTool}
        canExport={threadId !== '' && threadName !== ''}
        isExportDisabled={exportModel.disabled}
        onPickTool={pickTool}
        onOpenExport={() => {
          clearHint();
          setIsExportOpen(true);
        }}
        onHelp={(action) => {
          close(true);
          helpActions[action]();
        }}
      />
    );

  return (
    <ToolbarFrame>
      {pendingGroups.length > 0 ? (
        <BarSkeleton />
      ) : (
        <div
          ref={rootRef}
          className="flex h-full w-full flex-col items-stretch gap-0.5 py-1 narrow:flex-row narrow:px-1"
        >
          <BarTools tools={barTools} activeTool={activeTool} onPickTool={pickTool} />

          <BarButton
            ref={buttonRef}
            icon={LayoutGrid}
            label={t.platform.canvas.bar.tools}
            isActive={open || (pickedTool !== undefined && !isPickedInBar)}
            aria-haspopup="menu"
            aria-expanded={open}
            aria-controls={open ? menuId : undefined}
            data-tour="toolbarHelp"
            data-tour-opens={TOOL_SHEET_ANCHORS}
            className="flex-auto"
            onClick={toggle}
            onKeyDown={handleKeyDown}
          />

          {renderStrip()}

          {open && (
            <BarSheet menuId={menuId} menuRef={menuRef} label={t.platform.canvas.bar.tools} onKeyDown={handleKeyDown}>
              {renderSheet()}
            </BarSheet>
          )}
        </div>
      )}
    </ToolbarFrame>
  );
};
