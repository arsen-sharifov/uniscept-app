'use client';

import type { TWorkspaceSettingsSection } from '@interfaces';

import { SectionNav } from '@/components';
import { useTranslations } from '@/i18n';

import { WORKSPACE_SECTION_NAV_ANCHORS, WORKSPACE_SETTINGS_GROUPS } from '../consts';

interface IWorkspaceSettingsSidebarProps {
  activeSection: TWorkspaceSettingsSection;
  canManageWorkspace: boolean;
  onSectionChange: (section: TWorkspaceSettingsSection) => void;
}

export const WorkspaceSettingsSidebar = ({
  activeSection,
  canManageWorkspace,
  onSectionChange,
}: IWorkspaceSettingsSidebarProps) => {
  const t = useTranslations();

  return (
    <SectionNav
      tour="workspaceSettingsNav"
      activeSection={activeSection}
      groups={WORKSPACE_SETTINGS_GROUPS.map(({ labelKey, items }) => ({
        label: t.platform.workspaceSettings.groups[labelKey],
        items: items
          .filter(({ id }) => id !== 'visibility' || canManageWorkspace)
          .map(({ id, icon }) => ({
            id,
            icon,
            label: t.platform.workspaceSettings.sections[id],
            tour: WORKSPACE_SECTION_NAV_ANCHORS[id],
          })),
      }))}
      onSectionChange={onSectionChange}
    />
  );
};
