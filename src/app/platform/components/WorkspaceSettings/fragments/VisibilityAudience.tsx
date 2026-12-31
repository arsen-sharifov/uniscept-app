'use client';

import { useId, useMemo } from 'react';

import type { IWorkspaceMember, TNavItem } from '@interfaces';

import { flattenTree, getNavItemIcon } from '@/components/Sidebar';
import { useTranslations } from '@/i18n';

import { VisibilityAudienceItem } from './VisibilityAudienceItem';

interface IVisibilityAudienceProps {
  items: TNavItem[];
  audienceByItem: ReadonlyMap<string, IWorkspaceMember[]>;
  memberCount: number;
}

export const VisibilityAudience = ({ items, audienceByItem, memberCount }: IVisibilityAudienceProps) => {
  const t = useTranslations();
  const listId = useId();
  const rows = useMemo(() => flattenTree(items, new Set()), [items]);

  if (rows.length === 0) {
    return (
      <p className="px-4 py-3 font-grotesk text-xs leading-snug text-[color:var(--text-muted)]">
        {t.platform.workspaceSettings.visibility.noItems}
      </p>
    );
  }

  return (
    <ul className="p-1.5">
      {rows.map((row) => (
        <VisibilityAudienceItem
          key={row.id}
          nameId={`${listId}-${row.id}`}
          folderNameId={row.parentId ? `${listId}-${row.parentId}` : undefined}
          icon={getNavItemIcon(row)}
          name={row.name}
          depth={row.depth}
          audience={audienceByItem.get(row.id) ?? []}
          memberCount={memberCount}
        />
      ))}
    </ul>
  );
};
