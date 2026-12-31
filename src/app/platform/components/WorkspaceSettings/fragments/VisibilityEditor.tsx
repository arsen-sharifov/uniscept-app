'use client';

import { Eye, EyeOff } from 'lucide-react';
import { useEffect, useId, useMemo, useRef, useState } from 'react';

import type { IVisibility, TNavItem, TVisibilityMode, TVisibilitySubject } from '@interfaces';
import { useReturnFocus } from '@hooks';
import { flattenTree, getNavItemIcon, SmartTooltip } from '@/components';
import { useTranslations } from '@/i18n';
import { roleLabel } from '@/lib/utils';

import { OptionGroup } from './OptionGroup';
import { VisibilityItemOption } from './VisibilityItemOption';
import { VisibilitySubjectMark } from './VisibilitySubjectMark';
import { SettingsPrimaryButton } from '../../Settings';
import { collectVisibleIds, subjectLabel, toggleChosenId } from '../utils';

interface IVisibilityEditorProps {
  subject: TVisibilitySubject;
  items: TNavItem[];
  initialVisibility: IVisibility;
  onSave: (visibility: IVisibility) => Promise<boolean>;
  onClose: () => void;
}

export const VisibilityEditor = ({ subject, items, initialVisibility, onSave, onClose }: IVisibilityEditorProps) => {
  const t = useTranslations();
  const titleId = useId();
  const listId = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);

  const [mode, setMode] = useState<TVisibilityMode>(initialVisibility.mode);
  const [chosenIdsByMode, setChosenIdsByMode] = useState<Record<TVisibilityMode, string[]>>({
    except: [],
    only: [],
    [initialVisibility.mode]: initialVisibility.itemIds,
  });
  const [isSaving, setIsSaving] = useState(false);

  const name = subjectLabel(subject, t);
  const rows = useMemo(() => flattenTree(items, new Set()), [items]);
  const visibility: IVisibility = { mode, itemIds: chosenIdsByMode[mode] };
  const visibleIds = collectVisibleIds(items, visibility);

  const isCovered = (id: string | null) => id !== null && visibleIds.has(id) === (mode === 'only');
  const hasDetachedRow = rows.some(
    ({ id, parentId }) => parentId !== null && visibleIds.has(id) && !visibleIds.has(parentId),
  );

  useReturnFocus(true);
  useReturnFocus(isSaving);

  useEffect(() => titleRef.current?.focus(), []);

  useEffect(() => {
    if (isSaving) titleRef.current?.focus();
  }, [isSaving]);

  const handleToggle = (id: string) =>
    setChosenIdsByMode((previous) => ({ ...previous, [mode]: toggleChosenId(items, previous[mode], id) }));

  const handleSave = async () => {
    setIsSaving(true);
    const isSaved = await onSave(visibility);
    setIsSaving(false);
    if (isSaved) onClose();
  };

  return (
    <fieldset
      data-visibility-editor
      aria-labelledby={titleId}
      disabled={isSaving}
      className="flex min-h-0 min-w-0 flex-col gap-4 compact:gap-3 compact-wide:grid compact-wide:grid-cols-2 compact-wide:grid-rows-[auto_auto_1fr] compact-wide:gap-x-4 compact-wide:gap-y-2"
    >
      <header className="flex items-center gap-3 pr-8 compact:pr-0">
        <VisibilitySubjectMark subject={subject} />
        <div className="min-w-0 flex-1">
          <h3
            ref={titleRef}
            id={titleId}
            tabIndex={-1}
            className="-mx-1 w-fit max-w-full rounded-sm px-1 font-grotesk text-lg font-semibold tracking-tight text-[color:var(--text-strong)] outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--ring-focus)]"
          >
            <SmartTooltip content={name} className="block truncate" onlyIfTruncated>
              {name}
            </SmartTooltip>
          </h3>
          <p className="font-grotesk text-xs leading-snug break-words text-[color:var(--text-muted)] compact-wide:sr-only narrow-short:sr-only">
            {subject.type === 'role'
              ? t.platform.workspaceSettings.visibility.roleCaption
              : t('platform.workspaceSettings.visibility.personCaption', {
                  role: roleLabel(subject.member.roleKey, subject.member.roleName, t),
                })}
          </p>
        </div>
      </header>

      <OptionGroup
        label={t.platform.workspaceSettings.visibility.modeLabel}
        options={[
          {
            id: 'except',
            icon: Eye,
            label: t.platform.workspaceSettings.visibility.except,
            description: t.platform.workspaceSettings.visibility.exceptDescription,
          },
          {
            id: 'only',
            icon: EyeOff,
            label: t.platform.workspaceSettings.visibility.only,
            description: t.platform.workspaceSettings.visibility.onlyDescription,
          },
        ]}
        activeOption={mode}
        onSelect={setMode}
      />

      <fieldset
        aria-labelledby={listId}
        className="flex min-h-0 min-w-0 flex-col gap-2 compact-wide:col-start-2 compact-wide:row-span-3 compact-wide:row-start-1"
      >
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h4
            id={listId}
            className="font-mono-ui text-[10px] font-bold tracking-[0.14em] text-[color:var(--text-label)] uppercase"
          >
            {mode === 'only'
              ? t.platform.workspaceSettings.visibility.onlyList
              : t.platform.workspaceSettings.visibility.exceptList}
          </h4>
          <p className="font-grotesk text-xs leading-snug text-[color:var(--text-muted)]">
            {rows.length > 0
              ? t.platform.workspaceSettings.visibility.folderHint
              : t.platform.workspaceSettings.visibility.noItems}
          </p>
        </div>
        {rows.length > 0 && (
          <div className="overflow-x-hidden overflow-y-auto rounded-xl border border-[color:var(--border)] bg-[color:var(--surface-soft)] p-1.5">
            {rows.map((row) => (
              <VisibilityItemOption
                key={row.id}
                nameId={`${listId}-${row.id}`}
                folderNameId={row.parentId ? `${listId}-${row.parentId}` : undefined}
                icon={getNavItemIcon(row)}
                name={row.name}
                depth={row.depth}
                isCoveredByFolder={isCovered(row.parentId)}
                isVisible={visibleIds.has(row.id)}
                onToggle={() => handleToggle(row.id)}
              />
            ))}
          </div>
        )}
      </fieldset>

      <div className="flex flex-wrap items-center justify-end gap-x-6 gap-y-2 compact-wide:self-end">
        {hasDetachedRow && (
          <p className="min-w-0 flex-1 basis-56 font-grotesk text-xs leading-snug text-[color:var(--text-muted)]">
            {t.platform.workspaceSettings.visibility.detachedNote}
          </p>
        )}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-[color:var(--border-strong)] px-4 py-2 font-grotesk text-sm font-medium text-[color:var(--text-muted)] transition-[color,background-color,scale] duration-150 hover:bg-[color:var(--surface-overlay)] hover:text-[color:var(--text-strong)] focus-visible:ring-2 focus-visible:ring-[color:var(--ring-focus)] focus-visible:outline-none active:scale-95 disabled:cursor-not-allowed disabled:text-[color:var(--text-subtle)] disabled:hover:bg-transparent disabled:active:scale-100 motion-reduce:transition-none pointer-coarse:min-h-11"
          >
            {t.platform.workspaceSettings.visibility.cancel}
          </button>
          <SettingsPrimaryButton onClick={handleSave}>
            {isSaving ? t.platform.workspaceSettings.visibility.saving : t.platform.workspaceSettings.visibility.save}
          </SettingsPrimaryButton>
        </div>
      </div>
    </fieldset>
  );
};
