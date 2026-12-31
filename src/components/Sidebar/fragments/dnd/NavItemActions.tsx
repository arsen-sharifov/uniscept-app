'use client';

import { FolderInput, FolderPlus, Pencil, Plus, Trash2 } from 'lucide-react';

import type { IFlattenedItem, IItemAction, TNavItemType } from '@interfaces';

import { useTranslations } from '@/i18n';

import { ItemActions } from './ItemActions';
import { MAX_DEPTH } from '../../consts';

interface INavItemActionsProps {
  item: IFlattenedItem;
  isActive: boolean;
  isSelected: boolean;
  startEditing: (id: string, name: string) => void;
  onRequestMove?: (id: string) => void;
  onRequestDelete?: (id: string, name: string, type: TNavItemType) => void;
  onCreateThread?: (folderId?: string) => void;
  onCreateFolder?: (parentFolderId?: string) => void;
}

export const NavItemActions = ({
  item,
  isActive,
  isSelected,
  startEditing,
  onRequestMove,
  onRequestDelete,
  onCreateThread,
  onCreateFolder,
}: INavItemActionsProps) => {
  const t = useTranslations();
  const isFolder = item.type === 'folder';
  const canHoldFolder = isFolder && item.level + 2 <= MAX_DEPTH;

  const createThreadAction: IItemAction = {
    key: 'create-thread',
    icon: Plus,
    tone: 'accent',
    title: t.platform.sidebar.newThread,
    onClick: () => onCreateThread?.(item.id),
  };
  const createFolderAction: IItemAction = {
    key: 'create-folder',
    icon: FolderPlus,
    tone: 'accent',
    title: t.platform.sidebar.newFolder,
    onClick: () => onCreateFolder?.(item.id),
  };
  const moveAction: IItemAction = {
    key: 'move',
    icon: FolderInput,
    tone: 'neutral',
    title: t.platform.sidebar.moveToFolder,
    tour: 'sidebarRowMove',
    onClick: () => onRequestMove?.(item.id),
    isMenuOnly: true,
  };
  const actions: IItemAction[] = [
    ...(isFolder ? [createThreadAction] : []),
    ...(canHoldFolder ? [createFolderAction] : []),
    {
      key: 'rename',
      icon: Pencil,
      tone: 'neutral',
      title: t.platform.sidebar.rename,
      onClick: () => startEditing(item.id, item.name),
    },
    ...(onRequestMove ? [moveAction] : []),
    {
      key: 'delete',
      icon: Trash2,
      tone: 'danger',
      title: t.platform.sidebar.delete,
      onClick: () => onRequestDelete?.(item.id, item.name, item.type),
    },
  ];

  return <ItemActions itemName={item.name} actions={actions} isActive={isActive} isSelected={isSelected} />;
};
