'use client';

import { clsx } from 'clsx';
import { useCallback, useEffect, useRef, useState } from 'react';

import type { IToolGroup, IToolHoverState, IToolItem } from '@interfaces';

import { Skeleton } from '@/components/Skeleton';

import { TOOLTIP_DELAY_MS, TOOLTIP_PARKED_TOP_PX } from '../consts';
import { ExportMenu } from './ExportMenu';
import { HelpMenu } from './HelpMenu';
import { ToolbarFrame } from './ToolbarFrame';
import { ToolbarSkeleton } from './ToolbarSkeleton';
import { ToolButton } from './ToolButton';
import { ToolTooltip } from './ToolTooltip';

export interface IToolbarLayoutProps {
  threadId?: string;
  threadName?: string;
  groups: IToolGroup[];
  pendingGroups: IToolGroup[];
  activeTool?: string;
  onToolClick: (id: string) => void;
  onShortcuts: () => void;
}

export const ToolRail = ({
  threadId,
  threadName,
  groups,
  pendingGroups,
  activeTool,
  onToolClick,
  onShortcuts,
}: IToolbarLayoutProps) => {
  const pending = pendingGroups.length > 0;
  const hasToolsAbove = pending || groups.length > 0;
  const showsExport = !pending && Boolean(threadId && threadName);
  const [hover, setHover] = useState<IToolHoverState | null>(null);

  const showTimerRef = useRef<number | null>(null);
  const visibleRef = useRef(false);

  const clearShowTimer = useCallback(() => {
    if (showTimerRef.current === null) return;
    window.clearTimeout(showTimerRef.current);
    showTimerRef.current = null;
  }, []);

  useEffect(() => clearShowTimer, [clearShowTimer]);

  const hideHover = useCallback(() => {
    clearShowTimer();
    visibleRef.current = false;
    setHover(null);
  }, [clearShowTimer]);

  const handleToolEnter = useCallback(
    (rect: DOMRect, tool: IToolItem) => {
      const next = { tool, top: rect.top + rect.height / 2 };
      clearShowTimer();

      if (visibleRef.current) {
        setHover(next);

        return;
      }

      showTimerRef.current = window.setTimeout(() => {
        visibleRef.current = true;
        setHover(next);
      }, TOOLTIP_DELAY_MS);
    },
    [clearShowTimer],
  );

  return (
    <>
      <ToolbarFrame onMouseLeave={hideHover}>
        {pending && <ToolbarSkeleton groups={pendingGroups} />}

        <div
          hidden={pending}
          onScroll={hideHover}
          className="scrollbar-hidden flex min-h-0 flex-1 flex-col items-stretch overflow-y-auto overscroll-contain px-2 pt-1 pointer-coarse:px-1"
        >
          {groups.map((group, index) => (
            <fieldset
              key={group.id}
              aria-label={group.label}
              className={clsx(
                'flex min-w-0 flex-col items-stretch gap-1 py-2',
                index > 0 && 'border-t border-[color:var(--border)]',
              )}
            >
              {group.tools.map((tool) => (
                <ToolButton
                  key={tool.id}
                  tool={tool}
                  active={tool.id === activeTool}
                  onClick={onToolClick}
                  onPointerEnter={handleToolEnter}
                  onPointerLeave={hideHover}
                />
              ))}
            </fieldset>
          ))}
        </div>

        {!pending && threadId && threadName && (
          <div
            className={clsx('mx-2 py-2 pointer-coarse:mx-1', hasToolsAbove && 'border-t border-[color:var(--border)]')}
            onPointerEnter={hideHover}
          >
            <ExportMenu key={threadId} threadId={threadId} threadName={threadName} />
          </div>
        )}

        <div
          onPointerEnter={hideHover}
          className={clsx(
            'mx-2 flex justify-center py-2 pointer-coarse:mx-1',
            (hasToolsAbove || showsExport) && 'border-t border-[color:var(--border)]',
          )}
        >
          {pending ? (
            <span
              aria-hidden
              className="flex h-9 w-9 items-center justify-center pointer-coarse:h-11 pointer-coarse:w-11"
            >
              <Skeleton className="h-[17px] w-[17px]" />
            </span>
          ) : (
            <HelpMenu onShortcuts={onShortcuts} />
          )}
        </div>
      </ToolbarFrame>

      <ToolTooltip tool={hover?.tool ?? null} top={hover?.top ?? TOOLTIP_PARKED_TOP_PX} visible={Boolean(hover)} />
    </>
  );
};
