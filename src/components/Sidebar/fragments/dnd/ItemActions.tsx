'use client';

import type { IItemAction } from '@interfaces';
import { COARSE_POINTER_QUERY } from '@constants';
import { useMediaQuery } from '@hooks';

import { ItemActionButton } from './ItemActionButton';
import { ItemActionsMenu } from './ItemActionsMenu';
import { ItemActionsToolbar } from './ItemActionsToolbar';

interface IItemActionsProps {
  itemName: string;
  actions: IItemAction[];
  isActive: boolean;
  isSelected: boolean;
}

export const ItemActions = ({ itemName, actions, isActive, isSelected }: IItemActionsProps) => {
  const isCoarsePointer = useMediaQuery(COARSE_POINTER_QUERY);

  if (isCoarsePointer) return <ItemActionsMenu itemName={itemName} actions={actions} />;

  return (
    <ItemActionsToolbar isActive={isActive} isSelected={isSelected}>
      {actions
        .filter(({ isMenuOnly }) => !isMenuOnly)
        .map(({ key, icon, tone, title, tour, onClick }) => (
          <ItemActionButton key={key} icon={icon} tone={tone} title={title} tour={tour} onClick={onClick} />
        ))}
    </ItemActionsToolbar>
  );
};
