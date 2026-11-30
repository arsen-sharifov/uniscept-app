'use client';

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
import { useRouter } from 'next/navigation';
import { type ReactNode, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

import { ECanvasNodeType, type ICanvasNodeData, type TCanvasContextMenu } from '@interfaces';
import { useClickOutside, useEscapeKey, useMenuKeyboardNavigation } from '@hooks';
import { useTranslations } from '@/i18n';
import { isCanvasNodeData } from '@/lib/canvas';
import { useCanvasStore, usePermissionsStore } from '@/lib/stores';
import { canDeleteNode, canEditNode } from '@/lib/utils';

import { useViewportClamp } from '../hooks';
import { buildReferenceTargetUrl } from '../utils';
import { MenuDivider } from './MenuDivider';
import { MenuItem } from './MenuItem';

interface IContextMenuProps {
  menu: TCanvasContextMenu;
  onClose: () => void;
}

const joinSections = (sections: Record<string, ReactNode[]>): ReactNode[] =>
  Object.entries(sections)
    .filter(([, section]) => section.length > 0)
    .flatMap(([name, section], index) =>
      index === 0 ? section : [<MenuDivider key={`divider-${name}`} />, ...section],
    );

export const ContextMenu = ({ menu, onClose }: IContextMenuProps) => {
  const t = useTranslations();
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  const addNode = useCanvasStore((state) => state.addNode);
  const setReferenceSearchPosition = useCanvasStore((state) => state.setReferenceSearchPosition);
  const markNodeStatus = useCanvasStore((state) => state.markNodeStatus);
  const duplicateNode = useCanvasStore((state) => state.duplicateNode);
  const deleteNode = useCanvasStore((state) => state.deleteNode);
  const deleteEdge = useCanvasStore((state) => state.deleteEdge);
  const setOpenCommentsNodeId = useCanvasStore((state) => state.setOpenCommentsNodeId);
  const setEditingNodeId = useCanvasStore((state) => state.setEditingNodeId);
  const markNodeAnswer = useCanvasStore((state) => state.markNodeAnswer);

  const targetExists = useCanvasStore((state) => {
    if (menu.type === 'node') return state.nodes.some((node) => node.id === menu.nodeId);
    if (menu.type === 'edge') return state.edges.some((edge) => edge.id === menu.edgeId);

    return true;
  });

  useEscapeKey(onClose);
  useClickOutside(containerRef, onClose);

  const close = (action: () => void) => () => {
    action();
    onClose();
  };

  const { focusItem, handleKeyDown } = useMenuKeyboardNavigation(containerRef, { onClose });

  useEffect(() => {
    focusItem(0);
  }, [focusItem]);

  const renderPaneItems = (flowX: number, flowY: number): ReactNode[] => [
    <MenuItem
      key="add-node"
      icon={Plus}
      label={t.platform.canvas.context.addNode}
      shortcut="N"
      onClick={close(() => addNode({ x: flowX, y: flowY }))}
      accent="emerald"
    />,
    <MenuItem
      key="add-reference"
      icon={Link2}
      label={t.platform.canvas.context.addReference}
      shortcut="R"
      onClick={close(() => setReferenceSearchPosition({ x: flowX, y: flowY }))}
      accent="cyan"
    />,
  ];

  const renderEdgeItems = (edgeId: string): ReactNode[] => [
    <MenuItem
      key="delete-edge"
      icon={Trash2}
      label={t.platform.canvas.context.deleteEdge}
      onClick={close(() => deleteEdge(edgeId))}
      accent="red"
    />,
  ];

  const renderReferenceItems = (nodeId: string, targetUrl: string | null, canDelete: boolean): ReactNode[] => {
    const { canEditCanvas } = usePermissionsStore.getState();

    return joinSections({
      navigate: targetUrl
        ? [
            <MenuItem
              key="open-referenced"
              icon={ExternalLink}
              label={t.platform.canvas.context.openReferenced}
              onClick={close(() => router.push(targetUrl))}
              accent="cyan"
            />,
          ]
        : [],
      remove: canEditCanvas
        ? [
            <MenuItem
              key="delete-reference"
              icon={Trash2}
              label={t.platform.canvas.context.deleteReference}
              onClick={close(() => deleteNode(nodeId))}
              accent="red"
              disabled={!canDelete}
              hint={t.platform.canvas.context.deleteNotAllowed}
            />,
          ]
        : [],
    });
  };

  const renderCommentItems = (nodeId: string): ReactNode[] =>
    usePermissionsStore.getState().canComment
      ? [
          <MenuItem
            key="comment"
            icon={MessageSquare}
            label={t.platform.canvas.context.comment}
            onClick={close(() => setOpenCommentsNodeId(nodeId))}
          />,
        ]
      : [];

  const renderQuestionItems = (nodeId: string, canEdit: boolean): ReactNode[] => [
    ...(canEdit
      ? [
          <MenuItem
            key="edit-question"
            icon={Pencil}
            label={t.platform.canvas.question.editLabel}
            onClick={close(() => setEditingNodeId(nodeId))}
          />,
        ]
      : []),
    ...renderCommentItems(nodeId),
  ];

  const renderVerdictItems = (nodeId: string, { status, isAnswer }: ICanvasNodeData): ReactNode[] => {
    const verdict = isAnswer ? null : status;

    return [
      <MenuItem
        key="mark-valid"
        icon={CheckCircle}
        label={verdict === 'valid' ? t.platform.canvas.context.unmarkValid : t.platform.canvas.context.markValid}
        shortcut="Y"
        onClick={close(() => markNodeStatus(nodeId, 'valid'))}
        accent="emerald"
      />,
      <MenuItem
        key="mark-invalid"
        icon={XCircle}
        label={verdict === 'invalid' ? t.platform.canvas.context.unmarkInvalid : t.platform.canvas.context.markInvalid}
        shortcut="X"
        onClick={close(() => markNodeStatus(nodeId, 'invalid'))}
        accent="red"
      />,
      <MenuItem
        key="mark-answer"
        icon={Flag}
        label={isAnswer ? t.platform.canvas.context.unmarkAnswer : t.platform.canvas.context.markAnswer}
        shortcut="A"
        onClick={close(() => markNodeAnswer(nodeId))}
      />,
    ];
  };

  const renderCanvasNodeItems = (nodeId: string, data: ICanvasNodeData, canDelete: boolean): ReactNode[] => {
    const { canEditCanvas } = usePermissionsStore.getState();

    return joinSections({
      actions: [...(canEditCanvas ? renderVerdictItems(nodeId, data) : []), ...renderCommentItems(nodeId)],
      duplicate: canEditCanvas
        ? [
            <MenuItem
              key="duplicate"
              icon={Copy}
              label={t.platform.canvas.context.duplicate}
              onClick={close(() => duplicateNode(nodeId))}
            />,
          ]
        : [],
      remove: canEditCanvas
        ? [
            <MenuItem
              key="delete"
              icon={Trash2}
              label={t.platform.canvas.context.delete}
              shortcut="⌫"
              onClick={close(() => deleteNode(nodeId))}
              accent="red"
              disabled={!canDelete}
              hint={t.platform.canvas.context.deleteNotAllowed}
            />,
          ]
        : [],
    });
  };

  const renderNodeItems = (nodeId: string): ReactNode[] => {
    const node = useCanvasStore.getState().nodes.find((node) => node.id === nodeId);
    if (!node) return [];

    const access = usePermissionsStore.getState();
    const canDelete = canDeleteNode(node, access);

    if (node.type === ECanvasNodeType.Reference) {
      return renderReferenceItems(nodeId, buildReferenceTargetUrl(node.data), canDelete);
    }

    if (node.type === ECanvasNodeType.Question) {
      return renderQuestionItems(nodeId, canEditNode(node.data.createdBy, access));
    }

    if (!isCanvasNodeData(node.data)) return [];

    return renderCanvasNodeItems(nodeId, node.data, canDelete);
  };

  const renderItems = (): ReactNode[] => {
    if (menu.type === 'pane') return renderPaneItems(menu.flowX, menu.flowY);
    if (menu.type === 'edge') return renderEdgeItems(menu.edgeId);

    return renderNodeItems(menu.nodeId);
  };

  const items = renderItems();
  const isEmpty = items.length === 0;

  useViewportClamp(containerRef, { x: menu.x, y: menu.y }, !isEmpty);

  useEffect(() => {
    if (!targetExists || isEmpty) onClose();
  }, [targetExists, isEmpty, onClose]);

  if (isEmpty) return null;

  return createPortal(
    <div
      ref={containerRef}
      role="menu"
      tabIndex={-1}
      aria-label={t.platform.canvas.context.ariaLabel}
      onKeyDown={handleKeyDown}
      className="fixed z-50 flex max-h-[calc(100dvh-1rem)] w-max max-w-[min(20rem,calc(100vw-1rem))] min-w-56 animate-rise-down flex-col overflow-y-auto rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)] p-1 font-grotesk text-[color:var(--text)] shadow-[var(--shadow-modal)] outline-none select-none motion-reduce:animate-none"
    >
      {items}
    </div>,
    document.body,
  );
};
