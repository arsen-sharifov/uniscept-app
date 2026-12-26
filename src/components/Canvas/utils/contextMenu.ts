import type { Node } from '@xyflow/react';

import { ECanvasNodeType, type IWorkspaceAccess } from '@interfaces';

export const canOpenMenu = (
  { canEditCanvas, canComment }: Pick<IWorkspaceAccess, 'canEditCanvas' | 'canComment'>,
  node?: Node,
): boolean => canEditCanvas || (node !== undefined && (canComment || node.type === ECanvasNodeType.Reference));
