'use client';

import { useRouter } from 'next/navigation';
import { useCallback } from 'react';

import { useTranslations } from '@/i18n';
import { buildReferenceTargetUrl } from '@/lib/canvas/actions';
import { event } from '@/lib/events';

export const useOpenReference = (): ((data: Record<string, unknown>) => void) => {
  const t = useTranslations();
  const router = useRouter();

  return useCallback(
    (data) => {
      const targetUrl = buildReferenceTargetUrl(data);

      if (!targetUrl) {
        event.info(t.platform.canvas.reference.noAccess);

        return;
      }

      router.push(targetUrl);
    },
    [router, t],
  );
};
