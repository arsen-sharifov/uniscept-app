'use client';

import { Download, LoaderCircle } from 'lucide-react';

import { useTranslations } from '@/i18n';

import { ICON_STROKE } from '../consts';
import { useExportMenu } from '../hooks';
import { ExportFormats } from './ExportFormats';

interface IExportMenuProps {
  threadId: string;
  threadName: string;
}

export const ExportMenu = ({ threadId, threadName }: IExportMenuProps) => {
  const t = useTranslations();
  const { open, disabled, loading, hint, menuId, rootRef, buttonRef, menuRef, toggle, handleKeyDown, exportFormat } =
    useExportMenu(threadId, threadName);
  const isBlocked = disabled || loading;

  return (
    <div ref={rootRef} className="relative flex justify-center">
      <button
        ref={buttonRef}
        type="button"
        data-tour="toolbarExport"
        disabled={isBlocked}
        aria-label={loading ? t.platform.canvas.export.loading : t.platform.canvas.export.label}
        title={disabled ? t.platform.canvas.export.unavailable : t.platform.canvas.export.label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={toggle}
        onKeyDown={handleKeyDown}
        className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-[color:var(--text-muted)] transition-colors hover:bg-[color:var(--surface-overlay)] hover:text-[color:var(--text)] focus-visible:ring-2 focus-visible:ring-[color:var(--ring-focus)] focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none pointer-coarse:h-11 pointer-coarse:w-11"
      >
        {loading ? (
          <LoaderCircle
            className="h-[17px] w-[17px] animate-spin motion-reduce:animate-none"
            strokeWidth={ICON_STROKE}
          />
        ) : (
          <Download className="h-[17px] w-[17px]" strokeWidth={ICON_STROKE} />
        )}
      </button>

      {open && (
        <div
          data-tour="exportMenu"
          className="absolute right-full bottom-0 z-50 mr-3 w-64 max-w-[calc(100vw-6rem)] rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)] p-2 text-[color:var(--text)] shadow-[var(--shadow-modal)]"
        >
          <p className="px-2 pt-1 text-[13px] font-semibold">{t.platform.canvas.export.label}</p>
          <p className="px-2 pt-1 pb-2 text-xs leading-relaxed text-[color:var(--text-muted)]">
            {t.platform.canvas.export.description}
          </p>

          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            tabIndex={-1}
            aria-label={t.platform.canvas.export.label}
            aria-busy={loading}
            onKeyDown={handleKeyDown}
            className="outline-none"
          >
            <ExportFormats isBlocked={isBlocked} onExport={exportFormat} />
          </div>

          {(loading || hint) && (
            <output className="block px-2 pt-2 text-xs leading-relaxed text-[color:var(--text-muted)]">
              {loading ? t.platform.canvas.export.loading : hint}
            </output>
          )}
        </div>
      )}
    </div>
  );
};
