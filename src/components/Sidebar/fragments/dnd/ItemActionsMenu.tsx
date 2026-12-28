'use client';

import { clsx } from 'clsx';
import { EllipsisVertical } from 'lucide-react';
import { useRef, useState } from 'react';

import type { IItemAction } from '@interfaces';

import { Popover } from '@/components/Popover';
import { useTranslations } from '@/i18n';

import { ITEM_ACTION_TONES } from '../../consts';

interface IItemActionsMenuProps {
  itemName: string;
  actions: IItemAction[];
}

export const ItemActionsMenu = ({ itemName, actions }: IItemActionsMenuProps) => {
  const t = useTranslations();
  const [isOpen, setIsOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const handleAction = (action: IItemAction) => {
    triggerRef.current?.focus();
    setIsOpen(false);
    action.onClick();
  };

  return (
    <Popover
      open={isOpen}
      onOpenChange={setIsOpen}
      placement="bottom-end"
      offset={2}
      panelClassName="w-max max-w-[calc(100vw-1rem)] p-1"
      renderTrigger={(trigger) => (
        <button
          type="button"
          {...trigger}
          ref={(element) => {
            trigger.ref(element);
            triggerRef.current = element;
          }}
          aria-label={t('platform.sidebar.rowActions', { name: itemName })}
          className={clsx(
            'absolute inset-y-0 right-0 z-10 flex w-11 cursor-pointer items-center justify-center rounded-lg transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[color:var(--ring-focus)] focus-visible:outline-none focus-visible:ring-inset active:bg-[color:var(--accent-soft)] active:text-[color:var(--accent-text)] motion-reduce:transition-none',
            isOpen ? 'text-[color:var(--text-strong)]' : 'text-[color:var(--text-muted)]',
          )}
        >
          <EllipsisVertical aria-hidden className="h-4 w-4" />
        </button>
      )}
    >
      {actions.map((action) => (
        <button
          key={action.key}
          type="button"
          data-tour={action.tour}
          onClick={() => handleAction(action)}
          className={clsx(
            'flex min-h-11 w-full items-center gap-2.5 rounded-lg px-3 text-left font-grotesk text-sm text-[color:var(--text)] transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[color:var(--ring-focus)] focus-visible:outline-none focus-visible:ring-inset motion-reduce:transition-none',
            ITEM_ACTION_TONES[action.tone],
          )}
        >
          <action.icon aria-hidden className="h-4 w-4 shrink-0" />
          {action.title}
        </button>
      ))}
    </Popover>
  );
};
