'use client';

import { Menu } from 'lucide-react';
import type { MouseEvent } from 'react';

import { useTranslations } from '@/i18n';

interface ISidebarMenuButtonProps {
  sidebarId?: string;
  isOpen: boolean;
  onOpen: () => void;
}

export const SidebarMenuButton = ({ sidebarId, isOpen, onOpen }: ISidebarMenuButtonProps) => {
  const t = useTranslations();

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    event.currentTarget.focus();
    onOpen();
  };

  return (
    <button
      type="button"
      aria-label={t.platform.sidebar.openMenu}
      aria-expanded={isOpen}
      aria-controls={sidebarId}
      onClick={handleClick}
      className="-ml-4 flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center text-[color:var(--text-muted)] transition-colors duration-150 hover:text-[color:var(--text-strong)] focus-visible:ring-2 focus-visible:ring-[color:var(--ring-focus)] focus-visible:outline-none focus-visible:ring-inset active:text-[color:var(--text-strong)] motion-reduce:transition-none"
    >
      <Menu aria-hidden className="h-4 w-4" />
    </button>
  );
};
