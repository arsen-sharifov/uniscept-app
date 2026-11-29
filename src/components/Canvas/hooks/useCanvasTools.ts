'use client';

import {
  type EdgeMouseHandler,
  type IsValidConnection,
  type NodeMouseHandler,
  type OnConnect,
  useReactFlow,
} from '@xyflow/react';
import { useRouter } from 'next/navigation';
import { type MouseEvent, useCallback } from 'react';

import { ECanvasNodeType, type IUseCanvasToolsResult, type TEdgeKind } from '@interfaces';

import { ECanvasTool } from '@/components/tools';
import { DEFAULT_EDGE_KIND, EDGE_KIND_RULES, findNearestHandlePair } from '@/lib/canvas';
import { useCanvasStore, usePermissionsStore } from '@/lib/stores';
import { canEditNode } from '@/lib/utils';

import { EDGE_KIND_BY_TOOL, ZOOM_DURATION_MS, ZOOM_MAX, ZOOM_MIN, ZOOM_STEP_FACTOR } from '../consts';
import { buildReferenceTargetUrl } from '../utils';

const edgeKindFor = (tool: ECanvasTool): TEdgeKind => EDGE_KIND_BY_TOOL[tool] ?? DEFAULT_EDGE_KIND;

const isQuestionNode = (id: string): boolean =>
  useCanvasStore.getState().nodes.some((node) => node.id === id && node.type === ECanvasNodeType.Question);

const isValidConnection: IsValidConnection = ({ source, target }) =>
  source !== target &&
  (EDGE_KIND_RULES[edgeKindFor(useCanvasStore.getState().activeTool)].canTouchQuestion ||
    (!isQuestionNode(source) && !isQuestionNode(target)));

const clampZoom = (zoom: number): number => Math.min(Math.max(zoom, ZOOM_MIN), ZOOM_MAX);

export const useCanvasTools = (): IUseCanvasToolsResult => {
  const router = useRouter();
  const { screenToFlowPosition, getViewport, setViewport } = useReactFlow();

  const activeTool = useCanvasStore((state) => state.activeTool);
  const connectNodes = useCanvasStore((state) => state.connectNodes);

  const zoomToCursor = useCallback(
    (event: MouseEvent, baseFactor: number) => {
      const factor = event.shiftKey ? 1 / baseFactor : baseFactor;
      const { x: viewportX, y: viewportY, zoom } = getViewport();
      const targetZoom = clampZoom(zoom * factor);
      if (targetZoom === zoom) return;

      const flow = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      setViewport(
        {
          x: viewportX + flow.x * (zoom - targetZoom),
          y: viewportY + flow.y * (zoom - targetZoom),
          zoom: targetZoom,
        },
        { duration: ZOOM_DURATION_MS },
      );
    },
    [getViewport, screenToFlowPosition, setViewport],
  );

  const handleZoomTool = useCallback(
    (event: MouseEvent): boolean => {
      if (activeTool === ECanvasTool.ZoomIn) {
        zoomToCursor(event, ZOOM_STEP_FACTOR);

        return true;
      }
      if (activeTool === ECanvasTool.ZoomOut) {
        zoomToCursor(event, 1 / ZOOM_STEP_FACTOR);

        return true;
      }

      return false;
    },
    [activeTool, zoomToCursor],
  );

  const onPaneClick = useCallback(
    (event: MouseEvent) => {
      if (handleZoomTool(event)) return;

      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });
      const store = useCanvasStore.getState();

      if (activeTool === ECanvasTool.AddNode) {
        store.addNode(position);
      } else if (activeTool === ECanvasTool.CrossReference) {
        store.setReferenceSearchPosition(position);
      }
    },
    [activeTool, handleZoomTool, screenToFlowPosition],
  );

  const onNodeClick: NodeMouseHandler = useCallback(
    (event, node) => {
      if (handleZoomTool(event)) return;

      const store = useCanvasStore.getState();

      switch (activeTool) {
        case ECanvasTool.Delete:
          store.deleteNode(node.id);
          break;

        case ECanvasTool.ValidPath:
          store.markNodeStatus(node.id, 'valid');
          break;

        case ECanvasTool.InvalidPath:
          store.markNodeStatus(node.id, 'invalid');
          break;

        case ECanvasTool.Answer:
          if (node.type === ECanvasNodeType.Canvas) store.markNodeAnswer(node.id);
          break;

        default: {
          const kind = EDGE_KIND_BY_TOOL[activeTool];
          if (!kind) break;

          const { pendingConnection, nodes } = store;

          if (!pendingConnection) {
            if (!EDGE_KIND_RULES[kind].canTouchQuestion && node.type === ECanvasNodeType.Question) break;
            store.setPendingConnection(node.id);
            break;
          }

          const sourceNode = nodes.find((candidate) => candidate.id === pendingConnection);
          if (!sourceNode) break;

          const { sourceHandle, targetHandle } = findNearestHandlePair(sourceNode, node);
          store.connectNodes(
            {
              source: pendingConnection,
              target: node.id,
              sourceHandle,
              targetHandle,
            },
            kind,
          );
          break;
        }
      }
    },
    [activeTool, handleZoomTool],
  );

  const onNodeDoubleClick: NodeMouseHandler = useCallback(
    (_event, node) => {
      if (node.type === ECanvasNodeType.Reference) {
        const targetUrl = buildReferenceTargetUrl(node.data);
        if (targetUrl) router.push(targetUrl);

        return;
      }
      if (activeTool !== ECanvasTool.Select) return;
      if (!canEditNode(node.data.createdBy, usePermissionsStore.getState())) return;
      if (node.type === ECanvasNodeType.Canvas || node.type === ECanvasNodeType.Question) {
        useCanvasStore.getState().setEditingNodeId(node.id);
      }
    },
    [activeTool, router],
  );

  const onConnect: OnConnect = useCallback(
    (connection) => connectNodes(connection, edgeKindFor(activeTool)),
    [activeTool, connectNodes],
  );

  const onEdgeClick: EdgeMouseHandler = useCallback(
    (event, edge) => {
      if (handleZoomTool(event)) return;
      if (activeTool !== ECanvasTool.Delete) return;

      useCanvasStore.getState().deleteEdge(edge.id);
    },
    [activeTool, handleZoomTool],
  );

  return {
    onPaneClick,
    onNodeClick,
    onNodeDoubleClick,
    onEdgeClick,
    onConnect,
    isValidConnection,
  };
};
