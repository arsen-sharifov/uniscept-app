'use client';

import type { MouseEvent } from 'react';

import type { IExportMenuModel, TCanvasExportFormat } from '@interfaces';

import { useCanvasExport } from './useCanvasExport';
import { useToolbarMenu } from './useToolbarMenu';

export const useExportMenu = (threadId: string, threadName: string): IExportMenuModel => {
  const { clearHint, exportFormat, ...model } = useCanvasExport(threadId, threadName);
  const { close, toggle, ...menu } = useToolbarMenu({ isBusy: model.loading });

  return {
    ...menu,
    ...model,
    toggle: (click: MouseEvent<HTMLButtonElement>) => {
      clearHint();
      toggle(click);
    },
    exportFormat: async (format: TCanvasExportFormat) => {
      const isDownloaded = await exportFormat(format);
      if (isDownloaded && menu.menuRef.current) close(true);
    },
  };
};
