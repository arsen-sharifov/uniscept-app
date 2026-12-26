'use client';

import type { TSettingsSection } from '@interfaces';

import { SectionNav } from '@/components';
import { useTranslations } from '@/i18n';

import { SECTION_NAV_ANCHORS, SIDEBAR_GROUPS } from '../consts';

interface ISettingsSidebarProps {
  activeSection: TSettingsSection;
  onSectionChange: (section: TSettingsSection) => void;
}

export const SettingsSidebar = ({ activeSection, onSectionChange }: ISettingsSidebarProps) => {
  const t = useTranslations();

  return (
    <SectionNav
      tour="settingsNav"
      activeSection={activeSection}
      groups={SIDEBAR_GROUPS.map(({ labelKey, items }) => ({
        label: t.platform.settings.groups[labelKey],
        items: items.map(({ id, icon }) => ({
          id,
          icon,
          label: t.platform.settings.sections[id],
          tour: SECTION_NAV_ANCHORS[id],
        })),
      }))}
      onSectionChange={onSectionChange}
    />
  );
};
