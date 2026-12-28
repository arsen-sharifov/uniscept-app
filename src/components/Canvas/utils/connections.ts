import type { Node } from '@xyflow/react';

import { ECanvasNodeType, type TEdgeKind } from '@interfaces';

import { EDGE_KIND_RULES, findNearestHandlePair } from '@/lib/canvas';
import { useCanvasStore } from '@/lib/stores';

export const pickConnectionEnd = (node: Node, kind: TEdgeKind): boolean => {
  const { pendingConnection, nodes, edges, setPendingConnection, connectNodes } = useCanvasStore.getState();

  if (!pendingConnection) {
    const canStartHere = EDGE_KIND_RULES[kind].canTouchQuestion || node.type !== ECanvasNodeType.Question;
    if (canStartHere) setPendingConnection(node.id);

    return false;
  }

  const sourceNode = nodes.find((candidate) => candidate.id === pendingConnection);
  if (!sourceNode) return false;

  connectNodes({ source: sourceNode.id, target: node.id, ...findNearestHandlePair(sourceNode, node) }, kind);

  return useCanvasStore.getState().edges !== edges;
};
