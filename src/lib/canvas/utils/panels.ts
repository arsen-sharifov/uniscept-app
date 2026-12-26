import type { ICanvasPanels } from '@interfaces';

export const isCanvasPanelOpen = ({
  editingNodeId,
  openCommentsNodeId,
  referenceSearchPosition,
  contextMenu,
}: ICanvasPanels): boolean =>
  editingNodeId !== null || openCommentsNodeId !== null || referenceSearchPosition !== null || contextMenu !== null;
