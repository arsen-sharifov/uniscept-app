'use client';

import { useState } from 'react';

import type { ICanvasExportModel, TCanvasExportFormat, TCanvasExportOutcome } from '@interfaces';

import { useTranslations } from '@/i18n';
import { awardBadge } from '@/lib/badges';
import { event } from '@/lib/events';
import { useOnboardingStore } from '@/lib/onboarding';
import { useCanvasStore } from '@/lib/stores';

const runExport = async (
  threadId: string,
  threadName: string,
  format: TCanvasExportFormat,
): Promise<TCanvasExportOutcome> => {
  const root = document.querySelector<HTMLElement>(`[data-canvas-thread="${CSS.escape(threadId)}"]`);
  if (!root) throw new Error('The active canvas is unavailable');

  const { exportCanvas } = await import('@/lib/canvas/export');

  return exportCanvas(root, threadName, format);
};

export const useCanvasExport = (threadId: string, threadName: string): ICanvasExportModel => {
  const t = useTranslations();
  const hydrated = useCanvasStore((state) => state.hydrated);
  const activeThreadId = useCanvasStore((state) => state.threadId);
  const hasNodes = useCanvasStore((state) => state.nodes.length > 0);

  const [loading, setLoading] = useState(false);
  const [hint, setHint] = useState<string | null>(null);

  const disabled = !hydrated || activeThreadId !== threadId || !hasNodes;

  const exportFormat = async (format: TCanvasExportFormat): Promise<boolean> => {
    if (disabled || loading) return false;

    setLoading(true);
    setHint(null);

    const outcome = await runExport(threadId, threadName, format).catch((error: unknown) => {
      event.error(error, { title: t.common.errorTitles.exportFailed, context: 'canvas.export' });

      return null;
    });

    setLoading(false);
    if (outcome === 'too-large') setHint(t.platform.canvas.export.tooLarge);
    if (outcome !== 'downloaded') return false;

    useOnboardingStore.getState().markSignal('canvasExported');
    awardBadge('cartographer');

    return true;
  };

  return { disabled, loading, hint, clearHint: () => setHint(null), exportFormat };
};
