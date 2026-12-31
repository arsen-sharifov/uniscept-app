'use client';

import { clsx } from 'clsx';
import { Lock, LockOpen } from 'lucide-react';
import { useRef, useState } from 'react';

import type {
  IVisibility,
  IVisibilityRule,
  IWorkspaceMember,
  IWorkspaceRole,
  TNavItem,
  TVisibilitySubject,
  TWorkspaceVisibility,
} from '@interfaces';

import { useTranslations } from '@/i18n';

import { InlineConfirm } from './InlineConfirm';
import { OptionGroup } from './OptionGroup';
import { VisibilityEditor } from './VisibilityEditor';
import { VisibilityRules } from './VisibilityRules';
import { VisibilitySkeleton } from './VisibilitySkeleton';
import { findSubjectVisibility } from '../utils';

interface IVisibilitySectionProps {
  visibility: TWorkspaceVisibility;
  roles: IWorkspaceRole[];
  members: IWorkspaceMember[];
  items: TNavItem[];
  rules: IVisibilityRule[] | null;
  hasFailed: boolean;
  onRetry: () => void;
  onChangeVisibility: (visibility: TWorkspaceVisibility) => Promise<void>;
  onSaveVisibility: (subject: TVisibilitySubject, visibility: IVisibility) => Promise<boolean>;
  onFollowRole: (member: IWorkspaceMember) => Promise<boolean>;
}

export const VisibilitySection = ({
  visibility,
  roles,
  members,
  items,
  rules,
  hasFailed,
  onRetry,
  onChangeVisibility,
  onSaveVisibility,
  onFollowRole,
}: IVisibilitySectionProps) => {
  const t = useTranslations();
  const openOptionRef = useRef<HTMLButtonElement>(null);
  const restrictedOptionRef = useRef<HTMLButtonElement>(null);
  const isRestricted = visibility === 'restricted';

  const [subject, setSubject] = useState<TVisibilitySubject | null>(null);
  const [isReopening, setIsReopening] = useState(false);
  const [isChanging, setIsChanging] = useState(false);

  if (!isRestricted && subject) setSubject(null);

  const isQuestionOpen = isReopening && isRestricted;

  const handleChange = async (next: TWorkspaceVisibility) => {
    setIsReopening(false);
    if (isChanging || next === visibility) return;

    setIsChanging(true);
    await onChangeVisibility(next);
    setIsChanging(false);
  };

  const handleSelect = (next: TWorkspaceVisibility) => {
    if (next === 'open') setIsReopening(isRestricted);
    else handleChange(next);
  };

  const handleReopenCancel = () => {
    setIsReopening(false);
    openOptionRef.current?.focus();
  };

  const handleReopenConfirm = () => {
    openOptionRef.current?.focus();
    handleChange('open');
  };

  const handleRetry = () => {
    restrictedOptionRef.current?.focus();
    onRetry();
  };

  const renderRules = () => {
    if (rules) {
      return (
        <VisibilityRules
          items={items}
          roles={roles}
          members={members}
          rules={rules}
          onEdit={setSubject}
          onFollowRole={onFollowRole}
        />
      );
    }

    if (!hasFailed) return <VisibilitySkeleton />;

    return (
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[color:var(--border)] bg-[color:var(--surface-elevated)] px-4 py-3">
        <p className="font-grotesk text-sm text-[color:var(--text-muted)]">{t.common.errorTitles.loadFailed}</p>
        <button
          type="button"
          onClick={handleRetry}
          className="cursor-pointer rounded-lg border border-[color:var(--border-strong)] px-3 py-1.5 font-grotesk text-xs font-medium text-[color:var(--text-strong)] transition-[color,background-color,scale] duration-150 hover:bg-[color:var(--surface-overlay)] focus-visible:ring-2 focus-visible:ring-[color:var(--ring-focus)] focus-visible:outline-none active:scale-95 motion-reduce:transition-none pointer-coarse:min-h-11"
        >
          {t.common.errorPages.retry}
        </button>
      </div>
    );
  };

  return (
    <>
      <div
        hidden={subject !== null && rules !== null}
        className="flex min-h-0 flex-1 flex-col gap-[clamp(0.625rem,2dvh,1rem)] compact-wide:grid compact-wide:auto-cols-fr compact-wide:grid-flow-col compact-wide:items-start"
      >
        <section className="compact-wide:sticky compact-wide:top-0">
          <p
            className={clsx(
              'mb-[clamp(0.5rem,1.5dvh,0.75rem)] font-grotesk text-xs leading-snug text-[color:var(--text-muted)] narrow-short:sr-only',
              isQuestionOpen && 'compact-wide:hidden',
            )}
          >
            {t.platform.workspaceSettings.visibility.hint}
          </p>
          <OptionGroup
            label={t.platform.workspaceSettings.visibility.optionsLabel}
            options={[
              {
                id: 'open',
                icon: LockOpen,
                label: t.platform.workspaceSettings.visibility.open,
                description: t.platform.workspaceSettings.visibility.openDescription,
                ref: openOptionRef,
              },
              {
                id: 'restricted',
                icon: Lock,
                label: t.platform.workspaceSettings.visibility.restricted,
                description: t.platform.workspaceSettings.visibility.restrictedDescription,
                ref: restrictedOptionRef,
              },
            ]}
            activeOption={visibility}
            hasDescription={!isQuestionOpen}
            isBusy={isChanging}
            onSelect={handleSelect}
          />
          {isQuestionOpen && (
            <div
              role="alert"
              className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-[color:var(--border)] bg-[color:var(--surface-soft)] px-4 py-3"
            >
              <p className="min-w-0 flex-1 basis-56 font-grotesk text-xs leading-snug text-[color:var(--text)]">
                {t.platform.workspaceSettings.visibility.reopenPrompt}
              </p>
              <InlineConfirm
                cancelLabel={t.platform.workspaceSettings.visibility.cancel}
                confirmLabel={t.platform.workspaceSettings.visibility.reopenConfirm}
                onCancel={handleReopenCancel}
                onConfirm={handleReopenConfirm}
              />
            </div>
          )}
        </section>

        {isRestricted && renderRules()}
      </div>

      {subject && rules && (
        <VisibilityEditor
          subject={subject}
          items={items}
          initialVisibility={findSubjectVisibility(rules, subject)}
          onSave={(next) => onSaveVisibility(subject, next)}
          onClose={() => setSubject(null)}
        />
      )}
    </>
  );
};
