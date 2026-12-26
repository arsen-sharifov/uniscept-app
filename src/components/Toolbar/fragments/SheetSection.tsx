import { clsx } from 'clsx';
import type { ReactNode } from 'react';

import { SHEET_SPAN_CLASSES } from '../consts';

interface ISheetSectionProps {
  label?: string;
  count: number;
  children: ReactNode;
}

export const SheetSection = ({ label, count, children }: ISheetSectionProps) => (
  <fieldset aria-label={label} className="contents">
    <div
      className={clsx(
        'grid min-w-0 grid-cols-subgrid content-start gap-y-1.5',
        SHEET_SPAN_CLASSES[count] ?? 'col-span-4',
      )}
    >
      {label && (
        <span
          aria-hidden
          className="col-span-full truncate px-1 font-mono-ui text-[10px] font-bold tracking-[0.1em] text-[color:var(--text-label)] uppercase"
        >
          {label}
        </span>
      )}
      {children}
    </div>
  </fieldset>
);
