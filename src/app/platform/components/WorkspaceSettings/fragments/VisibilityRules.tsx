'use client';

import { Eye, Shield, Users } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';

import type {
  IVisibilityRule,
  IWorkspaceMember,
  IWorkspaceRole,
  TNavItem,
  TVisibilityBlock,
  TVisibilitySubject,
} from '@interfaces';

import { useTranslations } from '@/i18n';

import { VisibilityAudience } from './VisibilityAudience';
import { VisibilityBlock } from './VisibilityBlock';
import { VisibilityRow } from './VisibilityRow';
import { findAudience, findManagingRoleIds, findOwnVisibility, isRestrictedRole } from '../utils';

interface IVisibilityRulesProps {
  items: TNavItem[];
  roles: IWorkspaceRole[];
  members: IWorkspaceMember[];
  rules: IVisibilityRule[];
  onEdit: (subject: TVisibilitySubject) => void;
  onFollowRole: (member: IWorkspaceMember) => Promise<boolean>;
}

export const VisibilityRules = ({ items, roles, members, rules, onEdit, onFollowRole }: IVisibilityRulesProps) => {
  const t = useTranslations();
  const blocksRef = useRef<HTMLDivElement>(null);
  const [openBlock, setOpenBlock] = useState<TVisibilityBlock | null>('roles');

  const managingRoleIds = useMemo(() => findManagingRoleIds(roles), [roles]);
  const audienceByItem = useMemo(() => findAudience(items, members, roles, rules), [items, members, roles, rules]);
  const [ownMembers, otherMembers] = useMemo(() => {
    const hasOwn = ({ userId }: IWorkspaceMember) => findOwnVisibility(rules, userId) !== undefined;

    return [members.filter(hasOwn), members.filter((member) => !hasOwn(member))];
  }, [members, rules]);

  const restrictedRoleCount = roles.filter((role) => isRestrictedRole(rules, role)).length;
  const limitedItemCount = [...audienceByItem.values()].filter(({ length }) => length < members.length).length;

  const handleToggle = (block: TVisibilityBlock) => {
    blocksRef.current?.scrollIntoView({ block: 'start' });
    setOpenBlock((previous) => (previous === block ? null : block));
  };

  return (
    <div
      ref={blocksRef}
      className="[container-type:size] flex min-h-0 flex-1 scroll-mt-5 flex-col gap-2 [--block-header:clamp(2.25rem,6dvh,3rem)] [--block-room:calc(100cqh-3*(var(--block-header)+2px)-1rem)] pointer-coarse:[--block-header:2.75rem] low:[container-type:normal] low:[--block-room:none]"
    >
      <VisibilityBlock
        icon={Shield}
        title={t.platform.workspaceSettings.sections.roles}
        summary={t('platform.workspaceSettings.visibility.rolesSummary', { count: restrictedRoleCount })}
        isOpen={openBlock === 'roles'}
        onToggle={() => handleToggle('roles')}
      >
        <div className="divide-y divide-[color:var(--border)]">
          {roles.map((role) => (
            <VisibilityRow
              key={role.id}
              subject={{ type: 'role', role }}
              rules={rules}
              isManaging={role.canManageWorkspace}
              onEdit={onEdit}
              onFollowRole={onFollowRole}
            />
          ))}
        </div>
      </VisibilityBlock>

      <VisibilityBlock
        icon={Users}
        title={t.platform.workspaceSettings.sections.members}
        summary={t('platform.workspaceSettings.visibility.membersSummary', { count: ownMembers.length })}
        isOpen={openBlock === 'members'}
        onToggle={() => handleToggle('members')}
      >
        <div className="divide-y divide-[color:var(--border)]">
          {[...ownMembers, ...otherMembers].map((member) => (
            <VisibilityRow
              key={member.userId}
              subject={{ type: 'member', member }}
              rules={rules}
              isManaging={managingRoleIds.has(member.roleId)}
              onEdit={onEdit}
              onFollowRole={onFollowRole}
            />
          ))}
        </div>
      </VisibilityBlock>

      <VisibilityBlock
        icon={Eye}
        title={t.platform.workspaceSettings.visibility.audienceTitle}
        summary={t('platform.workspaceSettings.visibility.audienceSummary', { count: limitedItemCount })}
        isOpen={openBlock === 'audience'}
        onToggle={() => handleToggle('audience')}
      >
        <VisibilityAudience items={items} audienceByItem={audienceByItem} memberCount={members.length} />
      </VisibilityBlock>
    </div>
  );
};
