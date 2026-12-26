'use client';

import { clsx } from 'clsx';
import type { LucideIcon } from 'lucide-react';
import type { ComponentPropsWithRef } from 'react';

import type { TToolbarTone } from '@interfaces';

import { BAR_TONES, FILLED_TONES, ICON_STROKE, PRIMARY_ICON_STROKE } from '../consts';

interface IBarButtonProps extends ComponentPropsWithRef<'button'> {
  icon: LucideIcon;
  label: string;
  tone?: TToolbarTone;
  isPrimary?: boolean;
  isActive?: boolean;
}

export const BarButton = ({
  icon: Icon,
  label,
  tone = 'neutral',
  isPrimary = false,
  isActive = false,
  className,
  ...rest
}: IBarButtonProps) => {
  const activeTone = tone === 'neutral' ? 'active' : tone;

  return (
    <button
      type="button"
      className={clsx(
        'group/bar flex min-w-0 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl px-0.5 transition-[color,opacity] duration-150 outline-none select-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring-focus)] focus-visible:ring-inset disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none',
        isActive && 'text-[color:var(--accent-text)]',
        !isActive && isPrimary && 'text-[color:var(--text-strong)]',
        !isActive && !isPrimary && 'text-[color:var(--text-muted)] hover:text-[color:var(--text)]',
        className,
      )}
      {...rest}
    >
      <span
        className={clsx(
          'flex h-6.5 w-12 items-center justify-center rounded-full transition-[background-color,transform] duration-150 group-active/bar:scale-[0.94] motion-reduce:transition-none',
          isActive ? FILLED_TONES[activeTone] : BAR_TONES[tone],
        )}
      >
        {isPrimary ? (
          <span className="flex h-5.5 w-5.5 items-center justify-center rounded-full bg-[color:var(--accent)] text-[color:var(--on-accent)]">
            <Icon className="h-4 w-4" strokeWidth={PRIMARY_ICON_STROKE} />
          </span>
        ) : (
          <Icon className="h-[19px] w-[19px]" strokeWidth={ICON_STROKE} />
        )}
      </span>
      <span className="w-full truncate text-center font-grotesk text-[10.5px] leading-tight font-medium tracking-tight">
        {label}
      </span>
    </button>
  );
};
