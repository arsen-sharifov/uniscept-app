import type { Node } from '@xyflow/react';

import { ECanvasNodeType, type ICanvasNodeData, type IReferenceNodeData } from '@interfaces';

export const isCanvasNodeData = (data: Record<string, unknown>): data is ICanvasNodeData =>
  typeof data.label === 'string' &&
  (data.status === null || data.status === 'valid' || data.status === 'invalid') &&
  Array.isArray(data.comments);

export const isReferenceNodeData = (data: Record<string, unknown>): data is IReferenceNodeData =>
  typeof data.label === 'string' &&
  typeof data.sourceNodeId === 'string' &&
  typeof data.sourceNodeLabel === 'string' &&
  typeof data.sourceThreadId === 'string' &&
  typeof data.sourceThreadName === 'string' &&
  typeof data.sourceWorkspaceId === 'string' &&
  typeof data.sourceWorkspaceName === 'string';

export const isThreadResolved = (nodes: Node[]): boolean =>
  nodes.some(
    (node) =>
      node.type === ECanvasNodeType.Canvas &&
      isCanvasNodeData(node.data) &&
      node.data.isAnswer &&
      node.data.status !== 'invalid',
  );
