'use client';

import { clsx } from 'clsx';
import { ChevronRight, type LucideIcon } from 'lucide-react';
import { type ReactNode, useId } from 'react';

interface IVisibilityBlockProps {
  icon: LucideIcon;
  title: string;
  summary: string;
  isOpen: boolean;
  onToggle: () => void;
  children: ReactNode;
}

export const VisibilityBlock = ({ icon: Icon, title, summary, isOpen, onToggle, children }: IVisibilityBlockProps) => {
  const titleId = useId();

  return (
    <section
      aria-labelledby={titleId}
      className={clsx(
        'shrink-0 overflow-hidden rounded-xl border bg-[color:var(--surface-elevated)] transition-[border-color,box-shadow] duration-200 ease-out motion-reduce:transition-none',
        isOpen
          ? 'border-[color:var(--border-strong)]'
          : 'border-[color:var(--border)] hover:border-[color:var(--border-strong)] hover:shadow-[var(--shadow-card-hover)]',
      )}
    >
      <h3>
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={onToggle}
          className="flex h-[var(--block-header)] w-full cursor-pointer items-center gap-3 rounded-xl px-3 text-left outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring-focus)] focus-visible:ring-inset"
        >
          <span
            aria-hidden
            className={clsx(
              'flex h-7 w-7 shrink-0 items-center justify-center transition-colors duration-200 ease-out motion-reduce:transition-none',
              isOpen ? 'text-[color:var(--accent-text)]' : 'text-[color:var(--text-muted)]',
            )}
          >
            <Icon className="h-4 w-4" />
          </span>
          <span
            id={titleId}
            className="min-w-0 truncate font-grotesk text-sm font-semibold text-[color:var(--text-strong)]"
          >
            {title}
          </span>
          <span className="line-clamp-2 min-w-0 flex-1 text-right font-grotesk text-xs leading-tight text-balance text-[color:var(--text-muted)]">
            {summary}
          </span>
          <ChevronRight
            aria-hidden
            className={clsx(
              'h-3.5 w-3.5 shrink-0 text-[color:var(--text-subtle)] transition-transform duration-200 ease-out motion-reduce:transition-none',
              isOpen && 'rotate-90',
            )}
          />
        </button>
      </h3>
      <div
        className={clsx(
          'grid items-start transition-[grid-template-rows] duration-200 ease-out motion-reduce:transition-none',
          isOpen ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]',
        )}
      >
        <div inert={!isOpen} className="overflow-hidden">
          <div className="max-h-[var(--block-room)] overflow-x-hidden overflow-y-auto border-t border-[color:var(--border)]">
            {children}
          </div>
        </div>
      </div>
    </section>
  );
};
