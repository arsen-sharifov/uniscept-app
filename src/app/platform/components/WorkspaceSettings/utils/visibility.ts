import type {
  IVisibility,
  IVisibilityRule,
  IWorkspaceMember,
  IWorkspaceRole,
  TNavItem,
  TTranslations,
  TVisibilitySubject,
} from '@interfaces';

import { collectIds, findInTree } from '@/components/Sidebar';
import { roleLabel } from '@/lib/utils';

import { FULL_VISIBILITY } from '../consts';

export const subjectLabel = (subject: TVisibilitySubject, t: TTranslations): string =>
  subject.type === 'role'
    ? roleLabel(subject.role.key, subject.role.name, t)
    : subject.member.name || subject.member.email;

export const findManagingRoleIds = (roles: IWorkspaceRole[]): Set<string> =>
  new Set(roles.filter((role) => role.canManageWorkspace).map((role) => role.id));

export const findOwnVisibility = (rules: IVisibilityRule[], userId: string): IVisibility | undefined =>
  rules.find((rule) => rule.userId === userId);

export const findRoleVisibility = (rules: IVisibilityRule[], roleId: string): IVisibility =>
  rules.find((rule) => rule.roleId === roleId) ?? FULL_VISIBILITY;

export const isRestrictedRole = (rules: IVisibilityRule[], role: IWorkspaceRole): boolean => {
  const { mode, itemIds } = findRoleVisibility(rules, role.id);

  return !role.canManageWorkspace && (mode === 'only' || itemIds.length > 0);
};

export const findMemberVisibility = (rules: IVisibilityRule[], { userId, roleId }: IWorkspaceMember): IVisibility =>
  findOwnVisibility(rules, userId) ?? findRoleVisibility(rules, roleId);

export const findSubjectVisibility = (rules: IVisibilityRule[], subject: TVisibilitySubject): IVisibility =>
  subject.type === 'role' ? findRoleVisibility(rules, subject.role.id) : findMemberVisibility(rules, subject.member);

export const withoutVisibility = (rules: IVisibilityRule[], subject: TVisibilitySubject): IVisibilityRule[] =>
  rules.filter(({ roleId, userId }) =>
    subject.type === 'role' ? roleId !== subject.role.id : userId !== subject.member.userId,
  );

export const withVisibility = (
  rules: IVisibilityRule[],
  subject: TVisibilitySubject,
  visibility: IVisibility,
): IVisibilityRule[] => [
  ...withoutVisibility(rules, subject),
  {
    ...visibility,
    roleId: subject.type === 'role' ? subject.role.id : null,
    userId: subject.type === 'member' ? subject.member.userId : null,
  },
];

export const collectCoveredIds = (
  items: TNavItem[],
  chosenIds: ReadonlySet<string>,
  isInsideChosen = false,
): string[] =>
  items.flatMap((item) => {
    const isCovered = isInsideChosen || chosenIds.has(item.id);
    const insideIds = item.type === 'folder' ? collectCoveredIds(item.items, chosenIds, isCovered) : [];

    return isCovered ? [item.id, ...insideIds] : insideIds;
  });

export const collectVisibleIds = (items: TNavItem[], { mode, itemIds }: IVisibility): Set<string> => {
  const coveredIds = new Set(collectCoveredIds(items, new Set(itemIds)));
  if (mode === 'only') return coveredIds;

  return new Set(collectIds(items).filter((id) => !coveredIds.has(id)));
};

export const toggleChosenId = (items: TNavItem[], chosenIds: string[], id: string): string[] => {
  if (chosenIds.includes(id)) return chosenIds.filter((chosenId) => chosenId !== id);

  const item = findInTree(items, id);
  const insideIds = item?.type === 'folder' ? collectIds(item.items) : [];

  return [...chosenIds.filter((chosenId) => !insideIds.includes(chosenId)), id];
};

export const findAudience = (
  items: TNavItem[],
  members: IWorkspaceMember[],
  roles: IWorkspaceRole[],
  rules: IVisibilityRule[],
): Map<string, IWorkspaceMember[]> => {
  const managingRoleIds = findManagingRoleIds(roles);
  const visibleIdsByUser = new Map(
    members.map((member) => [
      member.userId,
      collectVisibleIds(
        items,
        managingRoleIds.has(member.roleId) ? FULL_VISIBILITY : findMemberVisibility(rules, member),
      ),
    ]),
  );

  return new Map(
    collectIds(items).map((id) => [id, members.filter((member) => visibleIdsByUser.get(member.userId)?.has(id))]),
  );
};
