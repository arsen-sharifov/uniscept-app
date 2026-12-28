'use client';

import { clsx } from 'clsx';

interface ICardTabsProps {
  labels: string[];
  activeIndex: number;
  onPick: (index: number) => void;
  className?: string;
}

export const CardTabs = ({ labels, activeIndex, onPick, className }: ICardTabsProps) => (
  <div
    className={clsx(
      'landing-glass flex gap-1 rounded-full border border-[color:var(--hero-hairline-strong)] bg-[color:var(--hero-chip-bg)] p-1',
      className,
    )}
  >
    {labels.map((label, index) => (
      <button
        key={label}
        type="button"
        aria-pressed={index === activeIndex}
        onClick={() => onPick(index)}
        className={clsx(
          'touch-target h-9 min-w-0 flex-1 cursor-pointer rounded-full px-1 font-grotesk text-[13.5px] font-semibold tracking-tight transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-[color:var(--hero-lime-glow)] focus-visible:outline-none motion-reduce:transition-none',
          index === activeIndex
            ? 'bg-[color:var(--hero-lime)] text-[color:var(--hero-lime-ink)]'
            : 'text-[color:var(--hero-ground-muted)]',
        )}
      >
        {label}
      </button>
    ))}
  </div>
);
