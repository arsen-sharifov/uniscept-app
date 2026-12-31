'use client';

import { clsx } from 'clsx';
import { Check, type LucideIcon } from 'lucide-react';
import type { Ref } from 'react';

interface IOptionCardProps {
  ref?: Ref<HTMLButtonElement>;
  icon: LucideIcon;
  label: string;
  description: string;
  isActive: boolean;
  onSelect: () => void;
}

export const OptionCard = ({ ref, icon: Icon, label, description, isActive, onSelect }: IOptionCardProps) => (
  <button
    ref={ref}
    type="button"
    role="radio"
    aria-checked={isActive}
    onClick={onSelect}
    className={clsx(
      'relative flex w-full cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition-[border-color,background-color] duration-200 ease-out focus-visible:ring-2 focus-visible:ring-[color:var(--ring-focus)] focus-visible:outline-none motion-reduce:transition-none pointer-coarse:min-h-11',
      isActive
        ? 'border-[color:var(--border-active)] bg-[color:var(--accent-soft)]'
        : 'border-[color:var(--border)] bg-[color:var(--surface-elevated)] hover:border-[color:var(--border-strong)] hover:bg-[color:var(--surface-overlay)]',
    )}
  >
    <span
      aria-hidden
      className={clsx(
        'flex h-7 w-7 shrink-0 items-center justify-center rounded-lg transition-colors duration-200 ease-out motion-reduce:transition-none @max-xs:hidden',
        isActive
          ? 'bg-[color:var(--accent-soft)] text-[color:var(--accent-text)]'
          : 'bg-[color:var(--surface-overlay)] text-[color:var(--text-muted)]',
      )}
    >
      <Icon className="h-3.5 w-3.5" />
    </span>
    <span className="min-w-0 flex-1">
      <span className="flex items-center gap-2">
        <span
          className={clsx(
            'flex-1 font-grotesk text-[13px] leading-tight font-semibold tracking-tight transition-colors duration-200 ease-out motion-reduce:transition-none',
            isActive ? 'text-[color:var(--accent-text)]' : 'text-[color:var(--text-strong)]',
          )}
        >
          {label}
        </span>
        <Check
          aria-hidden
          className={clsx(
            'h-3.5 w-3.5 min-w-0 text-[color:var(--accent-text)] transition-[opacity,scale] duration-200 ease-out motion-reduce:transition-none',
            isActive ? 'scale-100 opacity-100' : 'scale-50 opacity-0',
          )}
          strokeWidth={2.5}
        />
      </span>
      <span className="mt-0.5 block font-grotesk text-xs leading-snug text-balance text-[color:var(--text-muted)] @max-lg:sr-only">
        {description}
      </span>
    </span>
  </button>
);
