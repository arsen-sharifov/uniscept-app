'use client';

import { useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import type { IVisibilityRule, IWorkspaceMember, TVisibilitySubject } from '@interfaces';

import { SmartTooltip } from '@/components';
import { useTranslations } from '@/i18n';
import { roleLabel } from '@/lib/utils';

import { InlineConfirm } from './InlineConfirm';
import { RowActionButton } from './RowActionButton';
import { VisibilitySubjectMark } from './VisibilitySubjectMark';
import { VisibilitySummary } from './VisibilitySummary';
import { findOwnVisibility, findRoleVisibility, subjectLabel } from '../utils';

interface IVisibilityRowProps {
  subject: TVisibilitySubject;
  rules: IVisibilityRule[];
  isManaging: boolean;
  onEdit: (subject: TVisibilitySubject) => void;
  onFollowRole: (member: IWorkspaceMember) => Promise<boolean>;
}

export const VisibilityRow = ({ subject, rules, isManaging, onEdit, onFollowRole }: IVisibilityRowProps) => {
  const t = useTranslations();
  const rowRef = useRef<HTMLDivElement>(null);
  const [isConfirming, setIsConfirming] = useState(false);
  const [isResetting, setIsResetting] = useState(false);

  const name = subjectLabel(subject, t);
  const member = subject.type === 'member' ? subject.member : null;
  const ownVisibility = member ? findOwnVisibility(rules, member.userId) : undefined;

  const handleConfirmToggle = (isOpen: boolean) => {
    flushSync(() => setIsConfirming(isOpen));
    rowRef.current?.focus();
    rowRef.current?.scrollIntoView({ block: 'nearest' });
  };

  const handleCancel = () => {
    if (!isResetting) handleConfirmToggle(false);
  };

  const handleFollowRole = async (person: IWorkspaceMember) => {
    if (isResetting) return;

    setIsResetting(true);
    const isReset = await onFollowRole(person);
    setIsResetting(false);
    if (isReset) handleConfirmToggle(false);
  };

  const renderSummary = () => {
    if (isManaging) return t.platform.workspaceSettings.visibility.alwaysSeesAll;
    if (subject.type === 'role') return <VisibilitySummary visibility={findRoleVisibility(rules, subject.role.id)} />;
    if (ownVisibility) return <VisibilitySummary visibility={ownVisibility} />;

    return t('platform.workspaceSettings.visibility.followsRole', {
      role: roleLabel(subject.member.roleKey, subject.member.roleName, t),
    });
  };

  const renderActions = () => {
    if (member && ownVisibility && isConfirming) {
      return (
        <InlineConfirm
          prompt={t.platform.workspaceSettings.visibility.followRolePrompt}
          cancelLabel={t.platform.workspaceSettings.visibility.cancel}
          confirmLabel={t.platform.workspaceSettings.visibility.followRole}
          onCancel={handleCancel}
          onConfirm={() => handleFollowRole(member)}
        />
      );
    }

    return (
      <>
        {ownVisibility && (
          <RowActionButton
            label={t.platform.workspaceSettings.visibility.followRole}
            rowName={name}
            onClick={() => handleConfirmToggle(true)}
          />
        )}
        {!isManaging && (
          <RowActionButton
            label={t.platform.workspaceSettings.visibility.change}
            rowName={name}
            onClick={() => onEdit(subject)}
          />
        )}
      </>
    );
  };

  return (
    <div
      ref={rowRef}
      tabIndex={-1}
      className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5 outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring-focus)] focus-visible:ring-inset"
    >
      <VisibilitySubjectMark subject={subject} />
      <div className="min-w-32 flex-1">
        <p className="flex h-5 flex-wrap items-baseline gap-x-2 overflow-hidden">
          <SmartTooltip
            content={name}
            className="max-w-full truncate font-grotesk text-sm font-medium text-[color:var(--text-strong)]"
            onlyIfTruncated
          >
            {name}
          </SmartTooltip>
          {member?.name && (
            <span className="min-w-16 flex-1 truncate font-mono-ui text-[10px] text-[color:var(--text-label)]">
              {member.email}
            </span>
          )}
        </p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 font-grotesk text-xs leading-snug text-[color:var(--text-muted)]">
          {ownVisibility && (
            <span className="shrink-0 rounded-md bg-[color:var(--accent-soft)] px-1.5 py-0.5 font-mono-ui text-[10px] font-bold tracking-[0.14em] text-[color:var(--accent-text)] uppercase">
              {t.platform.workspaceSettings.visibility.ownBadge}
            </span>
          )}
          <span className="min-w-0 break-words">{renderSummary()}</span>
        </p>
      </div>
      {(ownVisibility || !isManaging) && (
        <div
          aria-busy={isResetting}
          className="ml-auto flex max-w-full shrink-0 items-center gap-1 transition-opacity duration-150 aria-busy:opacity-60 aria-busy:delay-150 motion-reduce:transition-none narrow:gap-2"
        >
          {renderActions()}
        </div>
      )}
    </div>
  );
};
