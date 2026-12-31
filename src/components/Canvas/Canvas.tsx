'use client';

import { Background, ConnectionMode, type Edge, type Node, ReactFlow } from '@xyflow/react';
import { type MouseEvent as ReactMouseEvent, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { ECanvasNodeType, type IAlignmentGuide, type TDefaultZoom, type TEdgeKind } from '@interfaces';
import { COMPACT_SCREEN_QUERY, DEFAULT_PREFERENCES, TOUCH_LAYOUT_QUERY } from '@constants';
import { useEscapeKey, useMediaQuery } from '@hooks';
import { preloadRichTextEditor } from '@/components/RichTextEditor';
import { ECanvasTool } from '@/components/tools';
import {
  DEFAULT_EDGE_KIND,
  EDGE_KIND_RULES,
  PARALLEL_EDGE_INTERACTION_WIDTH,
  directionKeyOf,
  edgeKindOf,
  pairKeyOf,
} from '@/lib/canvas';
import { event } from '@/lib/events';
import { useCanvasStore, usePermissionsStore } from '@/lib/stores';
import { leaveActiveField } from '@/lib/utils';

import {
  BACKGROUND_DOT_GAP,
  BACKGROUND_SIZE_BY_PATTERN,
  BACKGROUND_VARIANT_BY_PATTERN,
  CONNECTION_RADIUS,
  DEFAULT_EDGE_OPTIONS,
  EDGE_KIND_BY_TOOL,
  EDGE_KIND_STYLES,
  NODE_DRAG_THRESHOLD,
  PAN_BUTTONS_ALL,
  PAN_BUTTONS_MIDDLE,
  PRO_OPTIONS,
  RAISED_NODE_Z_INDEX,
  SNAP_GRID,
  TOUCH_MOVE_TOLERANCE_PX,
  ZOOM_MAX,
  ZOOM_MIN,
} from './consts';
import {
  AlignmentGuides,
  AnswerChangeDialog,
  ArrivalGlow,
  CanvasEdge,
  CanvasLoadError,
  CanvasNode,
  CanvasSkeleton,
  ContextMenu,
  EdgeMarkers,
  QuestionNode,
  ReferenceNode,
  ReferenceSearchPanel,
  ResolutionBar,
  RubberLine,
  SaveStatus,
} from './fragments';
import {
  useCanvasContextMenu,
  useCanvasPattern,
  useCanvasPointer,
  useCanvasSync,
  useCanvasTools,
  useCanvasViewport,
  useDoubleClickGuard,
  useLongPressMenu,
  useMiddlePan,
  useNodeReveal,
  useReferenceSearch,
  useSelectionReveal,
  useTouchScale,
} from './hooks';
import { computeAlignmentGuides } from './utils';

const NODE_TYPES = {
  [ECanvasNodeType.Canvas]: CanvasNode,
  [ECanvasNodeType.Reference]: ReferenceNode,
  [ECanvasNodeType.Question]: QuestionNode,
};

const EDGE_TYPES = {
  default: CanvasEdge,
};

const NO_GUIDES: readonly IAlignmentGuide[] = [];

const NO_NODES: Node[] = [];

const NO_EDGES: Edge[] = [];

interface ICanvasProps {
  workspaceId: string;
  threadId: string;
  snapToGrid?: boolean;
  smartGuides?: boolean;
  defaultZoom?: TDefaultZoom;
}

export const Canvas = ({
  workspaceId,
  threadId,
  snapToGrid = DEFAULT_PREFERENCES.snapToGrid,
  smartGuides = DEFAULT_PREFERENCES.smartGuides,
  defaultZoom = DEFAULT_PREFERENCES.defaultZoom,
}: ICanvasProps) => {
  const surfaceRef = useRef<HTMLDivElement>(null);
  const isCompact = useMediaQuery(COMPACT_SCREEN_QUERY);
  const isTouchLayout = useMediaQuery(TOUCH_LAYOUT_QUERY);

  const { saveState, loadFailed, retryLoad } = useCanvasSync(workspaceId, threadId);
  const referenceSearch = useReferenceSearch({ workspaceId, threadId });
  const { defaultViewport, arriving, onMoveEnd } = useCanvasViewport({ threadId, defaultZoom, isCompact });
  const { contextMenu, closeContextMenu, onPaneContextMenu, onNodeContextMenu, onEdgeContextMenu } =
    useCanvasContextMenu();
  const { isTouch, trackPress, trackMove, wasBusyOnPress } = useCanvasPointer();
  const { trackClick, guardDoubleClick } = useDoubleClickGuard();
  const { onPaneClick, onNodeClick, onNodeDoubleClick, onEdgeClick, onConnect, isValidConnection } = useCanvasTools({
    shouldEditNewNode: isTouch,
    shouldReleaseTool: isCompact,
  });
  const middlePan = useMiddlePan();
  const canvasPattern = useCanvasPattern();

  useLongPressMenu(surfaceRef);
  useNodeReveal(surfaceRef, { threadId, shouldEnlarge: isTouchLayout });
  useSelectionReveal(surfaceRef);
  useTouchScale(surfaceRef);

  const canEditCanvas = usePermissionsStore((state) => state.canEditCanvas);
  const canComment = usePermissionsStore((state) => state.canComment);
  const hydrated = useCanvasStore((state) => state.threadId === threadId);
  const activeTool = useCanvasStore((state) => state.activeTool);
  const nodes = useCanvasStore((state) => (state.threadId === threadId ? state.nodes : NO_NODES));
  const edges = useCanvasStore((state) => (state.threadId === threadId ? state.edges : NO_EDGES));
  const pendingConnection = useCanvasStore((state) => state.pendingConnection);
  const raisedNodeId = useCanvasStore((state) => state.openCommentsNodeId ?? (isTouch ? state.editingNodeId : null));
  const closeAllOverlays = useCanvasStore((state) => state.closeAllOverlays);
  const onNodesChange = useCanvasStore((state) => state.onNodesChange);
  const onEdgesChange = useCanvasStore((state) => state.onEdgesChange);

  const [alignmentGuides, setAlignmentGuides] = useState<readonly IAlignmentGuide[]>(NO_GUIDES);

  useEscapeKey(() => useCanvasStore.getState().setPendingConnection(null), pendingConnection !== null);

  useEffect(() => {
    if (!hydrated || (!canEditCanvas && !canComment)) return;

    preloadRichTextEditor().catch((error: unknown) =>
      event.error(error, { toast: false, context: 'richText.preload' }),
    );
  }, [hydrated, canEditCanvas, canComment]);

  const displayNodes = useMemo(
    () =>
      raisedNodeId
        ? nodes.map((node) => (node.id === raisedNodeId ? { ...node, zIndex: RAISED_NODE_Z_INDEX } : node))
        : nodes,
    [nodes, raisedNodeId],
  );

  const styledEdges = useMemo(() => {
    const kindsByPair = edges.reduce((map, edge) => {
      const pairKey = pairKeyOf(edge);

      return map.set(pairKey, new Set([...(map.get(pairKey) ?? []), edgeKindOf(edge)]));
    }, new Map<string, Set<TEdgeKind>>());
    const directions = new Set(edges.map((edge) => `${edgeKindOf(edge)}:${directionKeyOf(edge)}`));
    const joined = new Set<string>();

    return edges.flatMap<Edge>((edge) => {
      const kind = edgeKindOf(edge);
      const { canJoinReverse } = EDGE_KIND_RULES[kind];
      const pairKey = pairKeyOf(edge);
      const joinKey = `${kind}:${pairKey}`;
      if (canJoinReverse && joined.has(joinKey)) return [];
      joined.add(joinKey);

      const hasReverse = directions.has(`${kind}:${directionKeyOf({ source: edge.target, target: edge.source })}`);
      const isMixedPair = (kindsByPair.get(pairKey)?.size ?? 0) > 1;
      const bidirectional = canJoinReverse && hasReverse;
      const isParallel = !canJoinReverse && (isMixedPair || hasReverse);

      return [
        {
          ...edge,
          type: 'default',
          ...((isParallel || isMixedPair) && { interactionWidth: PARALLEL_EDGE_INTERACTION_WIDTH }),
          style: {
            ...edge.style,
            stroke: EDGE_KIND_STYLES[kind].stroke,
          },
          data: { ...edge.data, kind, bidirectional, isParallel },
        },
      ];
    });
  }, [edges]);

  const handlePaneClick = useCallback(
    (event: ReactMouseEvent) => {
      leaveActiveField();
      closeAllOverlays();
      if (isTouch && wasBusyOnPress()) return;

      onPaneClick(event);
    },
    [closeAllOverlays, onPaneClick, isTouch, wasBusyOnPress],
  );

  const handleNodeDrag = useCallback(
    (_event: MouseEvent | TouchEvent, node: Node) => {
      if (!smartGuides) return;

      setAlignmentGuides(computeAlignmentGuides(node, nodes));
    },
    [smartGuides, nodes],
  );

  const handleNodeDragStop = useCallback(() => {
    setAlignmentGuides(NO_GUIDES);
  }, []);

  return (
    <div
      ref={surfaceRef}
      onPointerDownCapture={trackPress}
      onPointerMoveCapture={trackMove}
      onClickCapture={trackClick}
      onDoubleClickCapture={guardDoubleClick}
      data-tour="canvas"
      data-canvas-thread={threadId}
      data-canvas-tool={activeTool}
      data-canvas-save={saveState.status}
      className="relative h-full w-full"
    >
      <EdgeMarkers />

      <ReactFlow
        nodes={displayNodes}
        edges={styledEdges}
        nodeTypes={NODE_TYPES}
        edgeTypes={EDGE_TYPES}
        defaultEdgeOptions={DEFAULT_EDGE_OPTIONS}
        defaultViewport={defaultViewport}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onMoveEnd={onMoveEnd}
        onPaneClick={handlePaneClick}
        onPaneContextMenu={onPaneContextMenu}
        onNodeContextMenu={onNodeContextMenu}
        onEdgeContextMenu={onEdgeContextMenu}
        onNodeClick={onNodeClick}
        onNodeDoubleClick={onNodeDoubleClick}
        onNodeDrag={handleNodeDrag}
        onNodeDragStop={handleNodeDragStop}
        onEdgeClick={onEdgeClick}
        onConnect={onConnect}
        isValidConnection={isValidConnection}
        connectionLineStyle={EDGE_KIND_STYLES[EDGE_KIND_BY_TOOL[activeTool] ?? DEFAULT_EDGE_KIND].connectionLineStyle}
        connectionMode={ConnectionMode.Loose}
        connectionRadius={CONNECTION_RADIUS}
        minZoom={ZOOM_MIN}
        maxZoom={ZOOM_MAX}
        snapToGrid={snapToGrid}
        snapGrid={SNAP_GRID}
        panOnDrag={activeTool === ECanvasTool.Pan || middlePan ? PAN_BUTTONS_ALL : PAN_BUTTONS_MIDDLE}
        selectionOnDrag={activeTool === ECanvasTool.Select && !isTouch}
        elementsSelectable={activeTool === ECanvasTool.Select}
        nodesDraggable={!middlePan && canEditCanvas}
        nodesConnectable={canEditCanvas}
        connectOnClick={!isTouch}
        nodeDragThreshold={isTouch ? TOUCH_MOVE_TOLERANCE_PX : NODE_DRAG_THRESHOLD}
        deleteKeyCode={null}
        proOptions={PRO_OPTIONS}
      >
        {canvasPattern !== 'none' && (
          <Background
            variant={BACKGROUND_VARIANT_BY_PATTERN[canvasPattern]}
            gap={BACKGROUND_DOT_GAP}
            size={BACKGROUND_SIZE_BY_PATTERN[canvasPattern]}
            color="var(--app-bg-grid)"
          />
        )}
        <ReferenceSearchPanel nodes={referenceSearch.nodes} loading={referenceSearch.loading} />
      </ReactFlow>

      {smartGuides && <AlignmentGuides guides={alignmentGuides} />}

      <RubberLine />

      {contextMenu && <ContextMenu menu={contextMenu} shouldEditNewNode={isTouch} onClose={closeContextMenu} />}

      <AnswerChangeDialog />

      {arriving && <ArrivalGlow />}

      {!hydrated && !loadFailed && <CanvasSkeleton />}

      {loadFailed && !hydrated && <CanvasLoadError onRetry={retryLoad} />}

      {hydrated && !isTouchLayout && <ResolutionBar />}

      {hydrated && <SaveStatus state={saveState} />}
    </div>
  );
};
