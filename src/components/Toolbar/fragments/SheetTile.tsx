'use client';

import { clsx } from 'clsx';
import type { LucideIcon } from 'lucide-react';
import type { ComponentPropsWithRef } from 'react';

import type { TToolbarTone } from '@interfaces';

import { FILLED_TONES, ICON_STROKE } from '../consts';

interface ISheetTileProps extends ComponentPropsWithRef<'button'> {
  icon: LucideIcon;
  label: string;
  tone?: TToolbarTone;
  isSelected?: boolean;
}

export const SheetTile = ({
  icon: Icon,
  label,
  tone = 'neutral',
  isSelected = false,
  disabled = false,
  onClick,
  ...rest
}: ISheetTileProps) => (
  <button
    type="button"
    role="menuitem"
    tabIndex={-1}
    aria-current={isSelected || undefined}
    aria-disabled={disabled}
    onClick={disabled ? undefined : onClick}
    className="group/tile flex min-w-0 cursor-pointer flex-col items-center gap-1.5 rounded-xl py-1 outline-none aria-disabled:cursor-not-allowed aria-disabled:opacity-40"
    {...rest}
  >
    <span
      className={clsx(
        'flex h-11 w-14 items-center justify-center rounded-xl transition-[background-color,transform] duration-150 group-focus-visible/tile:ring-2 group-focus-visible/tile:ring-[color:var(--ring-focus)] motion-reduce:transition-none',
        !disabled && 'group-active/tile:scale-[0.95]',
        FILLED_TONES[isSelected ? 'active' : tone],
      )}
    >
      <Icon className="h-[19px] w-[19px]" strokeWidth={ICON_STROKE} />
    </span>
    <span
      className={clsx(
        'w-min min-w-full text-center font-grotesk text-[10.5px] leading-[1.2] font-medium tracking-tight text-balance narrow:text-[11px]',
        isSelected ? 'text-[color:var(--accent-text)]' : 'text-[color:var(--text)]',
      )}
    >
      {label}
    </span>
  </button>
);
