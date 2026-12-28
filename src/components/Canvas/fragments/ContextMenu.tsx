'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

import type { ICanvasAction, TCanvasContextMenu } from '@interfaces';
import { useClickOutside, useEscapeKey, useMenuKeyboardNavigation } from '@hooks';
import { useTranslations } from '@/i18n';
import { buildEdgeActions, buildNodeActions, buildPaneActions } from '@/lib/canvas/actions';
import { useCanvasStore, usePermissionsStore } from '@/lib/stores';

import { useViewportClamp } from '../hooks';
import { MenuDivider } from './MenuDivider';
import { MenuItem } from './MenuItem';

interface IContextMenuProps {
  menu: TCanvasContextMenu;
  shouldEditNewNode?: boolean;
  onClose: () => void;
}

export const ContextMenu = ({ menu, shouldEditNewNode = false, onClose }: IContextMenuProps) => {
  const t = useTranslations();
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);

  const targetExists = useCanvasStore((state) => {
    if (menu.type === 'node') return state.nodes.some((node) => node.id === menu.nodeId);
    if (menu.type === 'edge') return state.edges.some((edge) => edge.id === menu.edgeId);

    return true;
  });

  useEscapeKey(onClose);
  useClickOutside(containerRef, onClose);

  const { focusItem, handleKeyDown } = useMenuKeyboardNavigation(containerRef, { onClose });

  useEffect(() => {
    focusItem(0);
  }, [focusItem]);

  const readSections = (): ICanvasAction[][] => {
    if (menu.type === 'pane') {
      return [buildPaneActions(t.platform.canvas, { x: menu.flowX, y: menu.flowY }, shouldEditNewNode)];
    }
    if (menu.type === 'edge') return [buildEdgeActions(t.platform.canvas, menu.edgeId)];

    const node = useCanvasStore.getState().nodes.find((candidate) => candidate.id === menu.nodeId);
    if (!node) return [];

    return buildNodeActions(t.platform.canvas, node, {
      access: usePermissionsStore.getState(),
      onOpen: (url) => router.push(url),
    });
  };

  const sections = readSections().filter((section) => section.length > 0);
  const isEmpty = sections.length === 0;

  useViewportClamp(containerRef, { x: menu.x, y: menu.y }, !isEmpty);

  useEffect(() => {
    if (!targetExists || isEmpty) onClose();
  }, [targetExists, isEmpty, onClose]);

  if (isEmpty) return null;

  return createPortal(
    <div
      ref={containerRef}
      role="menu"
      data-canvas-menu
      tabIndex={-1}
      aria-label={t.platform.canvas.context.ariaLabel}
      onKeyDown={handleKeyDown}
      className="fixed z-50 flex max-h-[calc(var(--usable-height)-1rem)] w-max max-w-[min(20rem,calc(100vw-1rem))] min-w-56 animate-rise-down flex-col overflow-y-auto rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)] p-1 font-grotesk text-[color:var(--text)] shadow-[var(--shadow-modal)] outline-none select-none motion-reduce:animate-none"
    >
      {sections.flatMap((section, index) => [
        ...(index > 0 ? [<MenuDivider key={`divider-${section[0]?.id}`} />] : []),
        ...section.map(({ id, icon, label, shortcut, accent, isDisabled, hint, run }) => (
          <MenuItem
            key={id}
            icon={icon}
            label={label}
            shortcut={shortcut}
            accent={accent}
            disabled={isDisabled}
            hint={hint}
            onClick={() => {
              run();
              onClose();
            }}
          />
        )),
      ])}
    </div>,
    document.body,
  );
};
