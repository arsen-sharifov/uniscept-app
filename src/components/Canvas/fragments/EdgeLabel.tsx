'use client';

import { clsx } from 'clsx';

import type { IEdgeKindLabel } from '@interfaces';

import { useTranslations } from '@/i18n';

interface IEdgeLabelProps {
  edgeId: string;
  x: number;
  y: number;
  label: IEdgeKindLabel;
}

export const EdgeLabel = ({ edgeId, x, y, label: { copyKey, icon: Icon, className } }: IEdgeLabelProps) => {
  const t = useTranslations();

  return (
    <div
      data-export-edge-label={edgeId}
      className={clsx(
        'touch-target absolute flex items-center gap-1 rounded-full border bg-[color:var(--surface)] px-2 py-0.5 font-mono-ui text-[9px] font-bold tracking-[0.16em] whitespace-nowrap uppercase select-none pointer-coarse:pointer-events-auto',
        className,
      )}
      style={{ transform: `translate(-50%, -50%) translate(${x}px, ${y}px)` }}
    >
      <Icon aria-hidden className="h-2.5 w-2.5 shrink-0" strokeWidth={2.5} />
      {t.platform.canvas.edge[copyKey]}
    </div>
  );
};
