'use client';

import type { ComponentPropsWithoutRef } from 'react';

import { useTranslations } from '@/i18n';

export const ToolbarFrame = ({ children, ...rest }: ComponentPropsWithoutRef<'aside'>) => {
  const t = useTranslations();

  return (
    <aside
      data-toolbar
      data-tour="toolbar"
      aria-label={t.platform.canvas.tools.ariaLabel}
      className="app-glass relative z-40 flex h-full w-[var(--toolbar-width)] shrink-0 flex-col items-stretch rounded-2xl border border-[color:var(--border)] transition-[background-color,border-color] duration-200 ease-out select-none motion-reduce:transition-none compact:w-[calc(var(--toolbar-width)+var(--safe-right))] compact:rounded-none compact:border-0 compact:border-l compact:border-[color:var(--border)]! compact:bg-[color:var(--surface)]! compact:bg-none! compact:pt-[var(--safe-top)] compact:pr-[var(--safe-right)] compact:pb-[var(--safe-bottom)] compact:shadow-none! compact:backdrop-filter-none! narrow:h-[var(--toolbar-bar-height)] narrow:w-auto narrow:flex-row narrow:border-t narrow:border-l-0 narrow:pt-0 narrow:pl-[var(--safe-left)]"
      {...rest}
    >
      {children}
    </aside>
  );
};
