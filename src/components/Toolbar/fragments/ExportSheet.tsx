'use client';

import { ChevronLeft } from 'lucide-react';
import type { RefObject } from 'react';

import type { ICanvasExportState, TCanvasExportFormat } from '@interfaces';

import { useTranslations } from '@/i18n';

import { ICON_STROKE } from '../consts';
import { ExportFormats } from './ExportFormats';

interface IExportSheetProps extends ICanvasExportState {
  ref: RefObject<HTMLDivElement | null>;
  onBack: () => void;
  onExport: (format: TCanvasExportFormat) => void;
}

export const ExportSheet = ({ ref, disabled, loading, hint, onBack, onExport }: IExportSheetProps) => {
  const t = useTranslations();

  return (
    <div ref={ref} data-tour="exportMenu" aria-busy={loading} className="w-80 narrow:w-auto">
      <button
        type="button"
        role="menuitem"
        onClick={onBack}
        className="flex min-h-11 w-full cursor-pointer items-center gap-1.5 rounded-lg px-1 text-left font-grotesk text-[14px] font-semibold outline-none hover:bg-[color:var(--surface-overlay)] focus-visible:ring-2 focus-visible:ring-[color:var(--ring-focus)]"
      >
        <ChevronLeft className="h-4 w-4 shrink-0 text-[color:var(--text-muted)]" strokeWidth={ICON_STROKE} />
        <span className="sr-only">{t.platform.canvas.bar.back}</span>
        {t.platform.canvas.export.label}
      </button>
      <p className="px-2 pb-2 text-xs leading-relaxed text-[color:var(--text-muted)]">
        {t.platform.canvas.export.description}
      </p>

      <ExportFormats isBlocked={disabled || loading} onExport={onExport} />

      {(loading || hint) && (
        <output className="block px-2 pt-2 text-xs leading-relaxed text-[color:var(--text-muted)]">
          {loading ? t.platform.canvas.export.loading : hint}
        </output>
      )}
    </div>
  );
};
