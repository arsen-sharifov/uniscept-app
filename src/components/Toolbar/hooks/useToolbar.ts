'use client';

import { useCallback, useMemo } from 'react';
import { useStore } from 'zustand';

import type { IToolbarModel } from '@interfaces';

import { ECanvasTool, buildCanvasToolGroups, buildTextFormattingGroup, isCanvasTool } from '@/components/tools';
import { useTranslations } from '@/i18n';
import { useCanvasStore, usePermissionsStore } from '@/lib/stores';
import { leaveActiveField } from '@/lib/utils';

import { EDIT_GROUP_IDS } from '../consts';
import { isToolDisabled } from '../utils';

export const useToolbar = (workspaceLoading = false): IToolbarModel => {
  const t = useTranslations();
  const storedActiveTool = useCanvasStore((state) => state.activeTool);
  const middlePan = useCanvasStore((state) => state.middlePan);
  const canEditCanvas = usePermissionsStore((state) => state.canEditCanvas);
  const canComment = usePermissionsStore((state) => state.canComment);
  const grantsPending = usePermissionsStore((state) => state.workspaceId !== null && !state.resolved);

  const activeTool = middlePan ? ECanvasTool.Pan : storedActiveTool;

  const canUndo = useStore(useCanvasStore.temporal, (state) => state.pastStates.length > 0);
  const canRedo = useStore(useCanvasStore.temporal, (state) => state.futureStates.length > 0);

  const baseGroups = useMemo(() => buildCanvasToolGroups(t.platform.canvas.tools), [t.platform.canvas.tools]);

  const groups = useMemo(
    () =>
      baseGroups
        .filter((group) => canEditCanvas || !EDIT_GROUP_IDS.has(group.id))
        .map((group) => ({
          ...group,
          tools: group.tools.map((tool) => ({
            ...tool,
            disabled: isToolDisabled(tool.id, { canUndo, canRedo, canEditCanvas }),
          })),
        })),
    [baseGroups, canUndo, canRedo, canEditCanvas],
  );

  const shortcutGroups = useMemo(
    () => (canEditCanvas || canComment ? [...groups, buildTextFormattingGroup(t.platform.canvas.formatting)] : groups),
    [groups, t.platform.canvas.formatting, canEditCanvas, canComment],
  );

  const pendingGroups = useMemo(
    () => (workspaceLoading || grantsPending ? baseGroups : []),
    [baseGroups, workspaceLoading, grantsPending],
  );

  const handleToolClick = useCallback((id: string) => {
    leaveActiveField();
    const store = useCanvasStore.getState();

    if (id === ECanvasTool.Undo) {
      store.undo();

      return;
    }
    if (id === ECanvasTool.Redo) {
      store.redo();

      return;
    }
    if (!isCanvasTool(id)) return;

    store.setActiveTool(id);
  }, []);

  return { groups, pendingGroups, shortcutGroups, activeTool, handleToolClick };
};
