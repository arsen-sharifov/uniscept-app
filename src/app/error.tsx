'use client';

import { useEffect } from 'react';

import type { IRouteError } from '@interfaces';

import { ErrorFallback } from '@/components';
import { event } from '@/lib/events';

const RootError = ({ error, reset }: IRouteError) => {
  useEffect(() => {
    event.error(error, { toast: false, context: 'route.error' });
  }, [error]);

  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-[color:var(--app-bg)] px-6 pt-[max(1.5rem,var(--safe-top))] pb-[max(1.5rem,var(--safe-bottom))]">
      <ErrorFallback onReset={reset} />
    </div>
  );
};

export default RootError;
