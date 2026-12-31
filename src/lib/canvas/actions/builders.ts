import type { XYPosition } from '@xyflow/react';
import {
  CheckCircle,
  Copy,
  ExternalLink,
  Flag,
  Link2,
  MessageSquare,
  Pencil,
  Plus,
  Trash2,
  XCircle,
} from 'lucide-react';

import {
  ECanvasNodeType,
  type ICanvasAction,
  type ICanvasNodeData,
  type INodeActionsOptions,
  type TActionNode,
  type TCanvasTranslations,
} from '@interfaces';

import { ECanvasTool, LineToBar } from '@/components/tools';
import { isCanvasNodeData } from '@/lib/canvas';
import { useCanvasStore } from '@/lib/stores';
import { canDeleteNode, canEditNode } from '@/lib/utils';

import { addNodeAt } from './nodes';
import { buildReferenceTargetUrl } from './urls';

export const buildPaneActions = (
  t: TCanvasTranslations,
  position: XYPosition,
  shouldEditNewNode: boolean,
): ICanvasAction[] => [
  {
    id: 'addNode',
    icon: Plus,
    label: t.context.addNode,
    shortcut: 'N',
    accent: 'emerald',
    run: () => addNodeAt(position, shouldEditNewNode),
  },
  {
    id: 'addReference',
    icon: Link2,
    label: t.context.addReference,
    shortcut: 'R',
    accent: 'cyan',
    run: () => useCanvasStore.getState().setReferenceSearchPosition(position),
  },
];

export const buildEdgeActions = (t: TCanvasTranslations, edgeId: string): ICanvasAction[] => [
  {
    id: 'delete',
    icon: Trash2,
    label: t.context.deleteEdge,
    accent: 'red',
    run: () => useCanvasStore.getState().deleteEdge(edgeId),
  },
];

const buildVerdictActions = (
  t: TCanvasTranslations,
  nodeId: string,
  { status, isAnswer }: ICanvasNodeData,
): ICanvasAction[] => {
  const verdict = isAnswer ? null : status;

  return [
    {
      id: 'valid',
      icon: CheckCircle,
      label: verdict === 'valid' ? t.context.unmarkValid : t.context.markValid,
      shortcut: 'Y',
      accent: 'emerald',
      isActive: verdict === 'valid',
      run: () => useCanvasStore.getState().markNodeStatus(nodeId, 'valid'),
    },
    {
      id: 'invalid',
      icon: XCircle,
      label: verdict === 'invalid' ? t.context.unmarkInvalid : t.context.markInvalid,
      shortcut: 'X',
      accent: 'red',
      isActive: verdict === 'invalid',
      run: () => useCanvasStore.getState().markNodeStatus(nodeId, 'invalid'),
    },
    {
      id: 'answer',
      icon: Flag,
      label: isAnswer ? t.context.unmarkAnswer : t.context.markAnswer,
      shortcut: 'A',
      isActive: isAnswer,
      run: () => useCanvasStore.getState().markNodeAnswer(nodeId),
    },
  ];
};

const buildEditAction = (label: string, nodeId: string): ICanvasAction => ({
  id: 'edit',
  icon: Pencil,
  label,
  run: () => useCanvasStore.getState().setEditingNodeId(nodeId),
});

const buildCommentAction = (label: string, nodeId: string): ICanvasAction => ({
  id: 'comment',
  icon: MessageSquare,
  label,
  run: () => useCanvasStore.getState().setOpenCommentsNodeId(nodeId),
});

const buildDeleteAction = (
  t: TCanvasTranslations,
  nodeId: string,
  label: string,
  canDelete: boolean,
): ICanvasAction => ({
  id: 'delete',
  icon: Trash2,
  label,
  accent: 'red',
  isDisabled: !canDelete,
  hint: t.context.deleteNotAllowed,
  run: () => useCanvasStore.getState().deleteNode(nodeId),
});

const buildReferenceActions = (
  t: TCanvasTranslations,
  node: TActionNode,
  { access, onOpen }: INodeActionsOptions,
): ICanvasAction[][] => {
  const targetUrl = buildReferenceTargetUrl(node.data);

  return [
    [
      {
        id: 'open',
        icon: ExternalLink,
        label: t.context.openReferenced,
        accent: 'cyan',
        isDisabled: !targetUrl,
        hint: t.reference.noAccess,
        run: () => {
          if (targetUrl) onOpen(targetUrl);
        },
      },
    ],
    access.canEditCanvas ? [buildDeleteAction(t, node.id, t.context.deleteReference, canDeleteNode(node, access))] : [],
  ];
};

const buildCommentActions = (
  t: TCanvasTranslations,
  node: TActionNode,
  { access, canReadComments = false }: INodeActionsOptions,
): ICanvasAction[] => {
  if (access.canComment) return [buildCommentAction(t.context.comment, node.id)];

  const hasCommentsToRead = canReadComments && isCanvasNodeData(node.data) && node.data.comments.length > 0;

  return hasCommentsToRead ? [buildCommentAction(t.node.commentsHeader, node.id)] : [];
};

export const buildNodeActions = (
  t: TCanvasTranslations,
  node: TActionNode,
  options: INodeActionsOptions,
): ICanvasAction[][] => {
  if (node.type === ECanvasNodeType.Reference) return buildReferenceActions(t, node, options);

  const { access } = options;
  const { canEditCanvas } = access;
  const canEdit = canEditNode(node.data.createdBy, access);
  const comment = buildCommentActions(t, node, options);

  if (node.type === ECanvasNodeType.Question) {
    return [[...(canEdit ? [buildEditAction(t.question.editLabel, node.id)] : []), ...comment]];
  }

  if (!isCanvasNodeData(node.data)) return [];

  return [
    canEdit ? [buildEditAction(t.context.edit, node.id)] : [],
    [...(canEditCanvas ? buildVerdictActions(t, node.id, node.data) : []), ...comment],
    canEditCanvas
      ? [
          {
            id: 'duplicate',
            icon: Copy,
            label: t.context.duplicate,
            run: () => useCanvasStore.getState().duplicateNode(node.id),
          },
        ]
      : [],
    canEditCanvas
      ? [{ ...buildDeleteAction(t, node.id, t.context.delete, canDeleteNode(node, access)), shortcut: '⌫' }]
      : [],
  ];
};

const startConnection = (tool: ECanvasTool, nodeId: string): void => {
  const { setActiveTool, setPendingConnection } = useCanvasStore.getState();

  setActiveTool(tool);
  setPendingConnection(nodeId);
};

export const buildLinkActions = (t: TCanvasTranslations, node: TActionNode): ICanvasAction[] => [
  {
    id: 'connect',
    icon: Link2,
    label: t.tools.items.connect.label,
    run: () => startConnection(ECanvasTool.Connect, node.id),
  },
  ...(node.type === ECanvasNodeType.Question
    ? []
    : [
        {
          id: 'objection',
          icon: LineToBar,
          label: t.tools.items.connectObjection.label,
          run: () => startConnection(ECanvasTool.ConnectObjection, node.id),
        } as const,
      ]),
];
