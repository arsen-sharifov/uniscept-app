import { vi } from 'vitest';

export const countReferenceTargets = vi.fn();
export const createCanvasEdge = vi.fn();
export const createCanvasNode = vi.fn();
export const createNodeComment = vi.fn();
export const deleteCanvasEdge = vi.fn();
export const deleteCanvasNode = vi.fn();
export const deleteNodeComment = vi.fn();

export const restoreNodeComment = vi.fn();
export const getCanvasContent = vi.fn();
export const getCanvasEdges = vi.fn();
export const getCanvasNodes = vi.fn();
export const getNodeComments = vi.fn();
export const searchReferenceTargets = vi.fn();
export const updateCanvasNodeAnswer = vi.fn();
export const updateCanvasNodeLabel = vi.fn();
export const updateCanvasNodePositions = vi.fn();
export const updateCanvasNodeStatus = vi.fn();
export const updateNodeComment = vi.fn();
