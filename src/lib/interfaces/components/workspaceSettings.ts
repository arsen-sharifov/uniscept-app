import type { LucideIcon } from 'lucide-react';
import type { Ref } from 'react';

import type { IWorkspaceMember, IWorkspaceRole, IWorkspaceRolePermissions, TTranslations } from '@interfaces';

export type TWorkspaceSettingsSection = 'general' | 'members' | 'roles' | 'visibility';

export type TRoleEditorState = { mode: 'create' } | { mode: 'edit'; role: IWorkspaceRole } | null;

export type TVisibilitySubject = { type: 'role'; role: IWorkspaceRole } | { type: 'member'; member: IWorkspaceMember };

export type TVisibilityBlock = 'roles' | 'members' | 'audience';

export type TWorkspaceSettingsGroupLabel = 'workspace' | 'access';

export type TRolePermissionKey = keyof IWorkspaceRolePermissions;

export type TRoleIconKey = keyof TTranslations['platform']['workspaceSettings']['roleIcons'];

export interface IWorkspaceSettingsSidebarItem {
  id: TWorkspaceSettingsSection;
  icon: LucideIcon;
}

export interface IWorkspaceSettingsSidebarGroup {
  labelKey: TWorkspaceSettingsGroupLabel;
  items: IWorkspaceSettingsSidebarItem[];
}

export interface ISettingsOption<TOption extends string> {
  id: TOption;
  icon: LucideIcon;
  label: string;
  description: string;
  ref?: Ref<HTMLButtonElement>;
}

export interface IPermissionDefinition {
  key: TRolePermissionKey;
  icon: LucideIcon;
}

export interface IRoleIconOption {
  key: TRoleIconKey;
  icon: LucideIcon;
}
