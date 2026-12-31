'use client';

import { clsx } from 'clsx';
import { ChevronRight, type LucideIcon } from 'lucide-react';
import { useState } from 'react';

import type { IWorkspaceMember } from '@interfaces';

import { Avatar, SmartTooltip } from '@/components';
import { useTranslations } from '@/i18n';

import { VISIBILITY_INDENT_PX } from '../consts';

interface IVisibilityAudienceItemProps {
  nameId: string;
  folderNameId?: string;
  icon: LucideIcon;
  name: string;
  depth: number;
  audience: IWorkspaceMember[];
  memberCount: number;
}

export const VisibilityAudienceItem = ({
  nameId,
  folderNameId,
  icon: Icon,
  name,
  depth,
  audience,
  memberCount,
}: IVisibilityAudienceItemProps) => {
  const t = useTranslations();
  const [isOpen, setIsOpen] = useState(false);

  return (
    <li style={{ paddingLeft: depth * VISIBILITY_INDENT_PX }}>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-describedby={folderNameId}
        onClick={() => setIsOpen((previous) => !previous)}
        className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-3 py-2 text-left font-grotesk text-sm text-[color:var(--text)] transition-colors duration-150 hover:bg-[color:var(--surface-overlay)] hover:text-[color:var(--text-strong)] focus-visible:ring-2 focus-visible:ring-[color:var(--ring-focus)] focus-visible:outline-none focus-visible:ring-inset motion-reduce:transition-none pointer-coarse:min-h-11"
      >
        <Icon aria-hidden className="h-4 w-4 shrink-0 text-[color:var(--text-muted)]" />
        <SmartTooltip content={name} className="min-w-0 flex-1 truncate" onlyIfTruncated>
          <span id={nameId}>{name}</span>
        </SmartTooltip>
        <span className="shrink-0 font-mono-ui text-[11px] text-[color:var(--text-muted)] tabular-nums">
          {audience.length === memberCount
            ? t.platform.workspaceSettings.visibility.audienceEveryone
            : t('platform.workspaceSettings.visibility.audienceCount', { count: audience.length, total: memberCount })}
        </span>
        <ChevronRight
          aria-hidden
          className={clsx(
            'h-3.5 w-3.5 shrink-0 text-[color:var(--text-subtle)] transition-transform duration-150 motion-reduce:transition-none',
            isOpen && 'rotate-90',
          )}
        />
      </button>

      {isOpen && (
        <ul className="flex flex-wrap gap-1.5 px-3 pt-1 pb-3">
          {audience.map((member) => (
            <li
              key={member.userId}
              title={member.email}
              className="flex max-w-full min-w-0 items-center gap-1.5 rounded-full border border-[color:var(--border)] bg-[color:var(--surface-elevated)] py-0.5 pr-2.5 pl-0.5 font-grotesk text-xs text-[color:var(--text)]"
            >
              <Avatar name={member.name || member.email} icon={member.avatarIcon} size="xs" />
              <span className="truncate">{member.name || member.email}</span>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
};
