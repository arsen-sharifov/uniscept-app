'use client';

import { Plus } from 'lucide-react';

import type { IToolItem } from '@interfaces';

import { ECanvasTool } from '@/components/tools';
import { useTranslations } from '@/i18n';

import { TOOL_ANCHORS } from '../consts';
import { BarButton } from './BarButton';

interface IBarToolsProps {
  tools: IToolItem[];
  activeTool: string;
  onPickTool: (tool: IToolItem) => void;
}

export const BarTools = ({ tools, activeTool, onPickTool }: IBarToolsProps) => {
  const t = useTranslations();

  return tools.map((tool) => {
    const isAdd = tool.id === ECanvasTool.AddNode;
    const isActive = tool.kind !== 'action' && tool.id === activeTool;

    return (
      <BarButton
        key={tool.id}
        icon={isAdd ? Plus : tool.icon}
        label={isAdd ? t.platform.canvas.bar.add : (tool.label ?? tool.id)}
        isPrimary={isAdd}
        isActive={isActive}
        disabled={tool.disabled}
        aria-label={tool.label}
        aria-pressed={tool.kind === 'action' ? undefined : isActive}
        data-tour={TOOL_ANCHORS[tool.id]}
        className="flex-auto"
        onClick={() => onPickTool(tool)}
      />
    );
  });
};
