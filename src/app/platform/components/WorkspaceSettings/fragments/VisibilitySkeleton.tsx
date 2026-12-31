import { clsx } from 'clsx';

import { Skeleton } from '@/components';

import { WORKSPACE_SKELETON_ROLES } from '../consts';

export const VisibilitySkeleton = () => (
  <div aria-hidden className="flex min-h-0 flex-col gap-2 overflow-hidden">
    {WORKSPACE_SKELETON_ROLES.map((width) => (
      <div
        key={width}
        className="flex h-[calc(clamp(2.25rem,6dvh,3rem)+2px)] shrink-0 items-center gap-3 rounded-xl border border-[color:var(--border)] bg-[color:var(--surface-elevated)] px-3 pointer-coarse:h-[calc(2.75rem+2px)]"
      >
        <Skeleton className="mx-1.5 h-4 w-4 shrink-0 rounded-md" />
        <Skeleton className={clsx('h-3', width)} />
        <Skeleton className="ml-auto h-2.5 w-24" />
      </div>
    ))}
  </div>
);
