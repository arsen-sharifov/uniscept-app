'use client';

import { clsx } from 'clsx';
import { X } from 'lucide-react';
import { useId, useState } from 'react';

import type { TWorkspaceSettingsSection } from '@interfaces';

import { Modal } from '@/components';
import { useTranslations } from '@/i18n';

import { WORKSPACE_SECTION_ANCHORS } from './consts';
import {
  GeneralSection,
  MembersSection,
  RolesSection,
  VisibilitySection,
  WorkspaceSettingsSidebar,
  WorkspaceSettingsSkeleton,
} from './fragments';
import { useWorkspaceSettings, useWorkspaceVisibility } from './hooks';

interface IWorkspaceSettingsProps {
  workspaceId: string;
  workspaceName: string;
  onRename: (id: string, name: string) => Promise<void> | void;
  onLeave: (id: string) => Promise<boolean>;
  onWorkspacesChanged?: () => void;
  onClose: () => void;
}

export const WorkspaceSettings = ({
  workspaceId,
  workspaceName,
  onRename,
  onLeave,
  onWorkspacesChanged,
  onClose,
}: IWorkspaceSettingsProps) => {
  const t = useTranslations();
  const titleId = useId();
  const [activeSection, setActiveSection] = useState<TWorkspaceSettingsSection>('general');
  const settings = useWorkspaceSettings(workspaceId, onWorkspacesChanged);
  const visibility = settings.workspace?.visibility ?? 'open';
  const isVisibilitySection = activeSection === 'visibility';
  const isShowingRestrictions = isVisibilitySection && visibility === 'restricted';
  const restrictions = useWorkspaceVisibility(workspaceId, isShowingRestrictions);

  const handleLeave = async (id: string) => {
    const isLeft = await onLeave(id);
    if (isLeft) onClose();
  };

  const renderSection = () => {
    if (settings.loading) {
      return <WorkspaceSettingsSkeleton section={activeSection} />;
    }

    if (activeSection === 'general') {
      return (
        <GeneralSection
          workspaceId={workspaceId}
          initialName={workspaceName}
          createdAt={settings.workspace?.createdAt ?? null}
          memberCount={settings.members.length}
          currentRoleName={settings.currentRoleName}
          isOwner={settings.currentRole?.isOwner ?? false}
          canManageWorkspace={settings.canManageWorkspace}
          onRename={onRename}
          onLeave={handleLeave}
        />
      );
    }

    if (activeSection === 'members') {
      return (
        <MembersSection
          members={settings.members}
          roles={settings.roles}
          invitations={settings.invitations}
          currentUserId={settings.currentUserId}
          currentRole={settings.currentRole}
          canManageMembers={settings.canManageMembers}
          onAssignRole={settings.assignRole}
          onRemoveMember={settings.removeMember}
          onTransferOwnership={settings.transferOwnership}
          onInvite={settings.invite}
          onRevokeInvitation={settings.revokeInvitation}
        />
      );
    }

    if (isVisibilitySection) {
      return (
        <VisibilitySection
          visibility={visibility}
          roles={settings.roles}
          members={settings.members}
          items={restrictions.items}
          rules={restrictions.rules}
          hasFailed={restrictions.hasFailed}
          onRetry={restrictions.retry}
          onChangeVisibility={settings.changeVisibility}
          onSaveVisibility={restrictions.saveVisibility}
          onFollowRole={restrictions.followRole}
        />
      );
    }

    return (
      <RolesSection
        roles={settings.roles}
        invitations={settings.invitations}
        currentRole={settings.currentRole}
        canManageRoles={settings.canManageRoles}
        onCreateRole={settings.createRole}
        onUpdateRole={settings.updateRole}
        onDeleteRole={settings.deleteRole}
      />
    );
  };

  return (
    <Modal
      open
      onClose={onClose}
      width="max-w-[960px]"
      overflowHidden
      labelledBy={titleId}
      isFullScreenOnPhone
      className="h-[clamp(36rem,86dvh,56rem)]"
    >
      <div
        data-tour="workspaceSettingsModal"
        className="relative flex h-full rounded-2xl font-grotesk text-[color:var(--text)] compact:flex-col"
      >
        <WorkspaceSettingsSidebar
          activeSection={activeSection}
          canManageWorkspace={settings.canManageWorkspace}
          onSectionChange={setActiveSection}
        />

        <button
          type="button"
          onClick={onClose}
          aria-label={t.platform.workspaceSettings.close}
          className="touch-target absolute top-4 right-4 z-10 cursor-pointer rounded-lg p-1.5 text-[color:var(--text-muted)] transition-[color,background-color,scale] duration-150 hover:bg-[color:var(--surface-overlay)] hover:text-[color:var(--text-strong)] focus-visible:ring-2 focus-visible:ring-[color:var(--ring-focus)] focus-visible:outline-none active:scale-95 motion-reduce:transition-none pointer-coarse:top-2 pointer-coarse:right-2 compact:top-3 compact:right-3"
        >
          <X className="h-4 w-4" aria-hidden />
        </button>

        <div
          key={activeSection}
          className={clsx(
            'group/section scrollbar-hidden @container min-w-0 flex-1 overflow-y-auto px-[clamp(1.25rem,3vw,2.5rem)] py-[clamp(1.25rem,4dvh,2rem)] compact:min-h-0 compact:border-t compact:border-[color:var(--border)] compact:py-5',
            isVisibilitySection && 'flex flex-col compact:pb-[max(1.25rem,var(--safe-bottom))]',
          )}
        >
          <h2
            id={titleId}
            className="mb-[clamp(0.75rem,3dvh,1.5rem)] font-grotesk text-lg font-semibold tracking-tight text-[color:var(--text-strong)] group-has-data-visibility-editor/section:sr-only compact:sr-only"
          >
            {t.platform.workspaceSettings.sections[activeSection]}
          </h2>

          <div
            data-tour={WORKSPACE_SECTION_ANCHORS[activeSection]}
            className={clsx(
              isVisibilitySection && 'flex flex-1 flex-col',
              isShowingRestrictions && 'min-h-72 low:min-h-auto compact-wide:has-data-visibility-editor:min-h-44',
            )}
          >
            {renderSection()}
          </div>
        </div>
      </div>
    </Modal>
  );
};
