import { clsx } from 'clsx';
import type { ReactNode } from 'react';

import { WorkspaceBadge } from '@/components';

import { SidebarMenuButton } from './fragments';

interface ISheetChromeProps {
  workspaceName?: string;
  threadName?: string;
  sidebarId?: string;
  isSidebarOpen?: boolean;
  onOpenSidebar?: () => void;
  status?: ReactNode;
}

export const SheetChrome = ({
  workspaceName,
  threadName,
  sidebarId,
  isSidebarOpen = false,
  onOpenSidebar,
  status,
}: ISheetChromeProps) => (
  <div className="flex h-10 shrink-0 items-center gap-2 border-b border-[color:var(--border)] px-4 font-mono-ui text-[10.5px] tracking-[0.04em] select-none compact:h-12 compact:pl-[calc(1rem+var(--safe-left))] narrow:pr-3 narrow:font-grotesk narrow:text-[15px] narrow:font-semibold narrow:tracking-tight">
    {onOpenSidebar && <SidebarMenuButton sidebarId={sidebarId} isOpen={isSidebarOpen} onOpen={onOpenSidebar} />}
    <span
      aria-hidden
      className={clsx(
        'h-1.5 w-1.5 shrink-0 rounded-full bg-[color:var(--accent)] shadow-[0_0_8px_var(--accent-glow)]',
        workspaceName && 'narrow:hidden',
      )}
    />
    <span className={clsx('shrink-0 text-[color:var(--text-label)] lowercase', workspaceName && 'narrow:hidden')}>
      uniscept
    </span>
    {workspaceName && (
      <>
        <span aria-hidden className="shrink-0 text-[color:var(--text-faint)] narrow:hidden">
          ·
        </span>
        <WorkspaceBadge name={workspaceName} className="hidden narrow:flex" />
        <span
          className={clsx(
            'max-w-[40%] truncate text-[color:var(--text-label)] narrow:max-w-none narrow:text-[color:var(--text-strong)]',
            threadName && 'narrow:sr-only',
          )}
        >
          {workspaceName}
        </span>
      </>
    )}
    {threadName && (
      <>
        <span aria-hidden className="shrink-0 text-[color:var(--text-faint)] narrow:hidden">
          ·
        </span>
        <span title={threadName} className="truncate text-[color:var(--text)] narrow:text-[color:var(--text-strong)]">
          {threadName}
        </span>
      </>
    )}
    {status}
  </div>
);
