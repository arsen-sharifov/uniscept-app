'use client';

import type { LucideIcon } from 'lucide-react';
import type { ComponentPropsWithRef } from 'react';

import { ICON_STROKE } from '../consts';

interface IBarIconButtonProps extends ComponentPropsWithRef<'button'> {
  icon: LucideIcon;
  label: string;
}

export const BarIconButton = ({ icon: Icon, label, ...rest }: IBarIconButtonProps) => (
  <button
    type="button"
    aria-label={label}
    title={label}
    className="flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center self-center rounded-xl text-[color:var(--text-muted)] transition-[background-color,color,transform] duration-150 outline-none hover:text-[color:var(--text)] focus-visible:ring-2 focus-visible:ring-[color:var(--ring-focus)] active:scale-[0.94] active:bg-[color:var(--surface-overlay)] disabled:cursor-not-allowed disabled:opacity-40 motion-reduce:transition-none"
    {...rest}
  >
    <Icon className="h-[19px] w-[19px]" strokeWidth={ICON_STROKE} />
  </button>
);
