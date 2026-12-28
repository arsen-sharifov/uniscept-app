'use client';

import { clsx } from 'clsx';

import type { IToolItem } from '@interfaces';

import { useTranslations } from '@/i18n';
import { useCanvasStore } from '@/lib/stores';

import { FILLED_TONES, ICON_STROKE, TOOL_ANCHORS } from '../consts';

interface IActiveToolHintProps {
  tool: IToolItem;
  isInBar: boolean;
}

export const ActiveToolHint = ({ tool, isInBar }: IActiveToolHintProps) => {
  const t = useTranslations();
  const isWaitingForSecondNode = useCanvasStore((state) => state.pendingConnection !== null);
  const Icon = tool.icon;

  return (
    <output
      data-tour={isInBar ? undefined : TOOL_ANCHORS[tool.id]}
      className="flex min-w-0 flex-1 items-center gap-3 pr-1 pl-2.5"
    >
      <span
        className={clsx(
          'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl',
          FILLED_TONES[tool.tone ?? 'active'],
        )}
      >
        <Icon className="h-[18px] w-[18px]" strokeWidth={ICON_STROKE} />
      </span>
      <span className="flex min-w-0 flex-col font-grotesk">
        <span className="truncate text-[13px] leading-tight font-semibold tracking-tight text-[color:var(--text-strong)]">
          {tool.label}
        </span>
        <span className="line-clamp-2 text-[12px] leading-[1.2] text-[color:var(--text-muted)]">
          {isWaitingForSecondNode ? t.platform.canvas.bar.secondNode : tool.touchHint}
        </span>
      </span>
    </output>
  );
};
