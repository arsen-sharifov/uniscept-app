'use client';

import { type EdgeMouseHandler, type NodeMouseHandler, useReactFlow } from '@xyflow/react';
import { type MouseEvent as ReactMouseEvent, useCallback } from 'react';

import type { IUseCanvasContextMenuResult } from '@interfaces';

import { useCanvasStore, usePermissionsStore } from '@/lib/stores';

import { canOpenMenu } from '../utils';

export const useCanvasContextMenu = (): IUseCanvasContextMenuResult => {
  const { screenToFlowPosition } = useReactFlow();

  const contextMenu = useCanvasStore((state) => state.contextMenu);
  const setContextMenu = useCanvasStore((state) => state.setContextMenu);
  const closeAllOverlays = useCanvasStore((state) => state.closeAllOverlays);

  const closeContextMenu = useCallback(() => setContextMenu(null), [setContextMenu]);

  const onPaneContextMenu = useCallback(
    (event: ReactMouseEvent | MouseEvent) => {
      event.preventDefault();
      closeAllOverlays();
      if (!canOpenMenu(usePermissionsStore.getState())) return;

      const flow = screenToFlowPosition({ x: event.clientX, y: event.clientY });

      setContextMenu({ type: 'pane', x: event.clientX, y: event.clientY, flowX: flow.x, flowY: flow.y });
    },
    [closeAllOverlays, screenToFlowPosition, setContextMenu],
  );

  const onNodeContextMenu: NodeMouseHandler = useCallback(
    (event, node) => {
      event.preventDefault();
      closeAllOverlays();
      if (!canOpenMenu(usePermissionsStore.getState(), node)) return;

      setContextMenu({ type: 'node', x: event.clientX, y: event.clientY, nodeId: node.id });
    },
    [closeAllOverlays, setContextMenu],
  );

  const onEdgeContextMenu: EdgeMouseHandler = useCallback(
    (event, edge) => {
      event.preventDefault();
      closeAllOverlays();
      if (!canOpenMenu(usePermissionsStore.getState())) return;

      setContextMenu({ type: 'edge', x: event.clientX, y: event.clientY, edgeId: edge.id });
    },
    [closeAllOverlays, setContextMenu],
  );

  return { contextMenu, closeContextMenu, onPaneContextMenu, onNodeContextMenu, onEdgeContextMenu };
};
