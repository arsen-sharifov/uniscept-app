import { Lock, LockOpen } from 'lucide-react';

import type {
  ISettingsOption,
  IVisibility,
  IVisibilityRule,
  IWorkspaceMember,
  TWorkspaceVisibility,
} from '@interfaces';

import { workspaceMember, MEMBER_ROLE, OWNER_ROLE, VIEWER_ROLE } from './roles';

export const roleVisibility = (roleId: string, overrides: Partial<IVisibility> = {}): IVisibilityRule => ({
  roleId,
  userId: null,
  mode: 'only',
  itemIds: [],
  ...overrides,
});

export const ownVisibility = (userId: string, overrides: Partial<IVisibility> = {}): IVisibilityRule => ({
  roleId: null,
  userId,
  mode: 'only',
  itemIds: [],
  ...overrides,
});

export const VISIBILITY_OPTIONS: ISettingsOption<TWorkspaceVisibility>[] = [
  { id: 'open', icon: LockOpen, label: 'Open', description: 'Everyone sees everything.' },
  { id: 'restricted', icon: Lock, label: 'Restricted', description: 'Everyone sees what you choose.' },
];

export const VISIBILITY_ROLES = [OWNER_ROLE, MEMBER_ROLE, VIEWER_ROLE];

export const OWNING_PERSON = workspaceMember('owner', 'role-owner', {
  roleKey: 'owner',
  roleName: 'Owner',
  isOwner: true,
});

export const PERSON_FOLLOWING_ROLE = workspaceMember('member', 'role-member', {
  roleKey: 'member',
  roleName: 'Member',
});

export const PERSON_WITH_OWN_VISIBILITY = workspaceMember('guest', 'role-member', {
  roleKey: 'member',
  roleName: 'Member',
});

export const PERSON_WITHOUT_LIMITS = workspaceMember('viewer', 'role-viewer', {
  roleKey: 'viewer',
  roleName: 'Viewer',
});

export const VISIBILITY_MEMBERS = [
  OWNING_PERSON,
  PERSON_FOLLOWING_ROLE,
  PERSON_WITH_OWN_VISIBILITY,
  PERSON_WITHOUT_LIMITS,
];

export const MEMBER_ROLE_VISIBILITY = roleVisibility('role-member', { mode: 'except', itemIds: ['f2'] });

export const GUEST_VISIBILITY = ownVisibility('guest', { itemIds: ['t3'] });

export const VISIBILITY_RULES = [MEMBER_ROLE_VISIBILITY, GUEST_VISIBILITY];

export const AUDIENCE_BY_ITEM: ReadonlyMap<string, IWorkspaceMember[]> = new Map([
  ['f1', [OWNING_PERSON, PERSON_FOLLOWING_ROLE, PERSON_WITHOUT_LIMITS]],
  ['f2', [OWNING_PERSON, PERSON_WITHOUT_LIMITS]],
  ['t1', [OWNING_PERSON, PERSON_WITHOUT_LIMITS]],
  ['t2', [OWNING_PERSON, PERSON_FOLLOWING_ROLE, PERSON_WITHOUT_LIMITS]],
  ['t3', VISIBILITY_MEMBERS],
]);
