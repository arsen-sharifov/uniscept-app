'use client';

import type { ReactNode } from 'react';

import type { IToolbarMenu } from '@interfaces';

interface IBarSheetProps extends Pick<IToolbarMenu, 'menuId' | 'menuRef'> {
  label: string;
  onKeyDown: IToolbarMenu['handleKeyDown'];
  children: ReactNode;
}

export const BarSheet = ({ menuId, menuRef, label, onKeyDown, children }: IBarSheetProps) => (
  <div
    ref={menuRef}
    id={menuId}
    role="menu"
    tabIndex={-1}
    aria-label={label}
    onKeyDown={onKeyDown}
    className="absolute right-full bottom-[calc(var(--safe-bottom)+0.5rem)] z-50 mr-2 max-h-[calc(100%-var(--safe-top)-var(--safe-bottom)-1rem)] w-max animate-rise-up overflow-y-auto overscroll-contain rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] p-3 text-[color:var(--text)] shadow-[var(--shadow-modal)] outline-none motion-reduce:animate-none narrow:inset-x-2 narrow:bottom-full narrow:mr-0 narrow:mb-2 narrow:max-h-[calc(var(--usable-height)-var(--toolbar-bar-height)-1.5rem)] narrow:w-auto"
  >
    {children}
  </div>
);
