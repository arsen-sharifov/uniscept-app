import { Skeleton } from '@/components/Skeleton';

import { BAR_SKELETON_KEYS } from '../consts';

export const BarSkeleton = () =>
  BAR_SKELETON_KEYS.map((key) => (
    <span key={key} aria-hidden className="flex min-w-0 flex-1 flex-col items-center justify-center gap-2.5">
      <Skeleton className="h-[19px] w-[19px]" />
      <Skeleton className="h-2 w-9" />
    </span>
  ));
