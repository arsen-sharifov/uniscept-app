'use client';

import { X } from 'lucide-react';
import type { ReactNode } from 'react';

import type { TTourAnchor } from '@interfaces';

import { BarIconButton } from './BarIconButton';

interface IBarStripProps {
  label: string;
  closeLabel: string;
  closeAnchor?: TTourAnchor;
  onClose: () => void;
  children: ReactNode;
}

export const BarStrip = ({ label, closeLabel, closeAnchor, onClose, children }: IBarStripProps) => (
  <fieldset
    aria-label={label}
    data-bar-strip
    className="absolute right-full bottom-[calc(var(--safe-bottom)+0.5rem)] z-50 mr-2 flex h-14 w-max max-w-[calc(100vw-var(--toolbar-width)-1rem-var(--safe-left)-var(--safe-right))] min-w-0 animate-rise-up items-center overflow-hidden rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] pr-1 text-[color:var(--text)] shadow-[var(--shadow-card-hover)] motion-reduce:animate-none narrow:inset-x-2 narrow:bottom-full narrow:mx-auto narrow:mb-2 narrow:max-w-[calc(100%-1rem-var(--safe-left)-var(--safe-right))]"
  >
    {children}
    <BarIconButton icon={X} label={closeLabel} onClick={onClose} data-tour={closeAnchor} />
  </fieldset>
);
