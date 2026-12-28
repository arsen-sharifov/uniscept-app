'use client';

import { Download } from 'lucide-react';

import type { IToolGroup, IToolItem, THelpMenuAction } from '@interfaces';

import { useTranslations } from '@/i18n';

import { HELP_MENU_ITEMS, TOOL_ANCHORS } from '../consts';
import { SheetSection } from './SheetSection';
import { SheetTile } from './SheetTile';

interface IToolSheetProps {
  groups: IToolGroup[];
  activeTool?: string;
  canExport: boolean;
  isExportDisabled: boolean;
  onPickTool: (tool: IToolItem) => void;
  onOpenExport: () => void;
  onHelp: (action: THelpMenuAction) => void;
}

export const ToolSheet = ({
  groups,
  activeTool,
  canExport,
  isExportDisabled,
  onPickTool,
  onOpenExport,
  onHelp,
}: IToolSheetProps) => {
  const t = useTranslations();
  const moreTools = groups.filter(({ tools }) => tools.length === 1).flatMap(({ tools }) => tools);

  const renderTool = (tool: IToolItem) => (
    <SheetTile
      key={tool.id}
      icon={tool.icon}
      label={tool.label ?? tool.id}
      tone={tool.tone}
      isSelected={tool.id === activeTool}
      disabled={tool.disabled}
      data-tour={TOOL_ANCHORS[tool.id]}
      onClick={() => onPickTool(tool)}
    />
  );

  return (
    <div className="grid w-[min(33rem,calc(100vw-var(--toolbar-width)-3.25rem-var(--safe-left)-var(--safe-right)))] grid-cols-8 gap-x-1 gap-y-3.5 narrow:w-auto narrow:grid-cols-4">
      {groups
        .filter(({ tools }) => tools.length > 1)
        .map(({ id, label, tools }) => (
          <SheetSection key={id} label={label} count={tools.length}>
            {tools.map(renderTool)}
          </SheetSection>
        ))}

      <SheetSection
        label={t.platform.canvas.bar.more}
        count={moreTools.length + HELP_MENU_ITEMS.length + Number(canExport)}
      >
        {moreTools.map(renderTool)}
        {canExport && (
          <SheetTile
            icon={Download}
            label={t.platform.canvas.bar.export}
            aria-label={t.platform.canvas.export.label}
            disabled={isExportDisabled}
            data-tour="toolbarExport"
            onClick={onOpenExport}
          />
        )}
        {HELP_MENU_ITEMS.map(({ id, icon, labelKey, tour }) => (
          <SheetTile
            key={id}
            icon={icon}
            label={t.platform.onboarding[labelKey]}
            data-tour={tour}
            onClick={() => onHelp(id)}
          />
        ))}
      </SheetSection>
    </div>
  );
};
