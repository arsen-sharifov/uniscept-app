'use client';

import type { XYPosition } from '@xyflow/react';

import { useCanvasStore } from '@/lib/stores';

export const addNodeAt = (position: XYPosition, shouldEdit: boolean): void => {
  const { addNode, setEditingNodeId } = useCanvasStore.getState();
  const id = crypto.randomUUID();

  addNode(position, id);
  if (shouldEdit) setEditingNodeId(id);
};
