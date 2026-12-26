'use client';

import { clsx } from 'clsx';
import { CheckCircle2 } from 'lucide-react';

import { useTranslations } from '@/i18n';
import { isThreadResolved } from '@/lib/canvas';
import { useCanvasStore } from '@/lib/stores';

interface IResolutionBarProps {
  isInline?: boolean;
}

export const ResolutionBar = ({ isInline = false }: IResolutionBarProps) => {
  const t = useTranslations();
  const resolved = useCanvasStore((state) => isThreadResolved(state.nodes));

  if (!resolved) return null;

  return (
    <div
      className={clsx(
        'pointer-events-none flex items-center gap-1.5 rounded-full border border-[color:var(--decision-border)] bg-[color:var(--decision-soft)] py-1 whitespace-nowrap select-none',
        isInline
          ? 'ml-auto shrink-0 px-2.5'
          : 'absolute top-3 left-1/2 z-30 -translate-x-1/2 px-3.5 shadow-[var(--shadow-card-hover)] backdrop-blur-xl',
      )}
    >
      <span
        className={clsx(
          'flex items-center gap-1.5 font-mono-ui text-[10px] font-bold text-[color:var(--decision-text)] uppercase',
          isInline ? 'tracking-[0.08em]' : 'tracking-[0.16em]',
        )}
      >
        <CheckCircle2 className="h-3 w-3 text-[color:var(--decision)]" strokeWidth={2.5} />
        {t.platform.canvas.resolution.resolved}
      </span>
    </div>
  );
};
