'use client';

import { clsx } from 'clsx';

import type { TCanvasExportFormat } from '@interfaces';

import { useTranslations } from '@/i18n';

import { EXPORT_FORMATS } from '../consts';

interface IExportFormatsProps {
  isBlocked: boolean;
  onExport: (format: TCanvasExportFormat) => void;
}

export const ExportFormats = ({ isBlocked, onExport }: IExportFormatsProps) => {
  const t = useTranslations();

  return EXPORT_FORMATS.map((format) => (
    <button
      key={format}
      type="button"
      role="menuitem"
      aria-disabled={isBlocked}
      onClick={() => onExport(format)}
      className={clsx(
        'flex w-full items-center justify-between gap-3 rounded-lg px-2 py-2.5 text-left text-[13px] transition-colors hover:bg-[color:var(--surface-overlay)] focus-visible:bg-[color:var(--surface-overlay)] focus-visible:ring-2 focus-visible:ring-[color:var(--ring-focus)] focus-visible:outline-none motion-reduce:transition-none pointer-coarse:min-h-11',
        isBlocked ? 'cursor-wait opacity-50' : 'cursor-pointer',
      )}
    >
      <span className="font-semibold">{format.toUpperCase()}</span>
      <span className="text-xs text-[color:var(--text-muted)]">{t.platform.canvas.export.formats[format]}</span>
    </button>
  ));
};
