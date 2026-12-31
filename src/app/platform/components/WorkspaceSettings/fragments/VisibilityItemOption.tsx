'use client';

import { clsx } from 'clsx';
import { Eye, EyeOff, type LucideIcon } from 'lucide-react';

import { SmartTooltip } from '@/components';
import { useTranslations } from '@/i18n';

import { VISIBILITY_INDENT_PX } from '../consts';

interface IVisibilityItemOptionProps {
  nameId: string;
  folderNameId?: string;
  icon: LucideIcon;
  name: string;
  depth: number;
  isCoveredByFolder: boolean;
  isVisible: boolean;
  onToggle: () => void;
}

export const VisibilityItemOption = ({
  nameId,
  folderNameId,
  icon: Icon,
  name,
  depth,
  isCoveredByFolder,
  isVisible,
  onToggle,
}: IVisibilityItemOptionProps) => {
  const t = useTranslations();
  const StateIcon = isVisible ? Eye : EyeOff;

  const handleClick = () => {
    if (!isCoveredByFolder) onToggle();
  };

  return (
    <button
      type="button"
      aria-disabled={isCoveredByFolder}
      aria-describedby={folderNameId}
      onClick={handleClick}
      style={{ paddingLeft: depth * VISIBILITY_INDENT_PX + 12 }}
      className={clsx(
        'relative flex w-full items-center gap-2.5 rounded-lg py-2 pr-3 text-left font-grotesk text-sm transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[color:var(--ring-focus)] focus-visible:outline-none focus-visible:ring-inset motion-reduce:transition-none pointer-coarse:min-h-11',
        isCoveredByFolder ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-[color:var(--surface-overlay)]',
        isVisible ? 'text-[color:var(--text-strong)]' : 'text-[color:var(--text-muted)]',
      )}
    >
      <Icon aria-hidden className="h-4 w-4 shrink-0 text-[color:var(--text-muted)]" />
      <SmartTooltip content={name} className="min-w-0 flex-1 truncate" onlyIfTruncated>
        <span id={nameId}>{name}</span>
      </SmartTooltip>
      <StateIcon
        aria-hidden
        className={clsx(
          'h-4 w-4 shrink-0',
          isVisible ? 'text-[color:var(--accent-text)]' : 'text-[color:var(--text-muted)]',
          isCoveredByFolder && 'opacity-40',
        )}
      />
      <span className="sr-only">
        {isVisible ? t.platform.workspaceSettings.visibility.visible : t.platform.workspaceSettings.visibility.hidden}
      </span>
    </button>
  );
};
