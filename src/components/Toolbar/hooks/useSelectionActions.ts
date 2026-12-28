'use client';

import { useRouter } from 'next/navigation';

import type { ICanvasAction, ISelectionActions, TActionNode } from '@interfaces';

import { useTranslations } from '@/i18n';
import {
  buildEdgeActions,
  buildLinkActions,
  buildNodeActions,
  pickOnlySelected,
  selectOnlyNode,
} from '@/lib/canvas/actions';
import { useCanvasStore, usePermissionsStore } from '@/lib/stores';

import { SELECTION_ACTION_IDS } from '../consts';

export const useSelectionActions = (): ISelectionActions => {
  const t = useTranslations();
  const router = useRouter();

  const nodeId = useCanvasStore((state) => pickOnlySelected(state.nodes, state.edges)?.id);
  const nodeType = useCanvasStore((state) => pickOnlySelected(state.nodes, state.edges)?.type);
  const nodeData = useCanvasStore((state) => pickOnlySelected(state.nodes, state.edges)?.data);
  const edgeId = useCanvasStore((state) => pickOnlySelected(state.edges, state.nodes)?.id);
  const userId = usePermissionsStore((state) => state.userId);
  const isOwner = usePermissionsStore((state) => state.isOwner);
  const canEditCanvas = usePermissionsStore((state) => state.canEditCanvas);
  const canComment = usePermissionsStore((state) => state.canComment);

  const node: TActionNode | null = nodeId && nodeData ? { id: nodeId, type: nodeType, data: nodeData } : null;
  const linkActions = node && canEditCanvas ? buildLinkActions(t.platform.canvas, node) : [];

  const readActions = (): ICanvasAction[] => {
    if (edgeId) return canEditCanvas ? buildEdgeActions(t.platform.canvas, edgeId) : [];
    if (!node) return [];

    return [
      ...buildNodeActions(t.platform.canvas, node, {
        access: { userId, isOwner, canEditCanvas, canComment },
        canReadComments: true,
        onOpen: (url) => router.push(url),
      }).flat(),
      ...linkActions,
    ];
  };

  const available = readActions();

  return {
    actions: SELECTION_ACTION_IDS.flatMap((id) => available.filter((action) => action.id === id)),
    linkActions,
    clearSelection: () => selectOnlyNode(null),
  };
};
