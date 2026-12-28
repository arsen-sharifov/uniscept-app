import { clsx } from 'clsx';
import { LayoutGrid } from 'lucide-react';

import { getInitials } from '@/components/Avatar';

interface IWorkspaceBadgeProps {
  name?: string;
  className?: string;
}

export const WorkspaceBadge = ({ name, className }: IWorkspaceBadgeProps) => (
  <span
    aria-hidden
    className={clsx(
      'flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-[color:var(--accent-soft)] font-mono-ui text-[11px] font-bold text-[color:var(--accent-text)] uppercase ring-1 ring-[color:var(--border-strong)]',
      className,
    )}
  >
    {name ? getInitials(name) : <LayoutGrid className="h-3.5 w-3.5" strokeWidth={2} />}
  </span>
);
