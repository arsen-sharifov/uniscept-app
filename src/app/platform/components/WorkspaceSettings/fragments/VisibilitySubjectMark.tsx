import type { TVisibilitySubject } from '@interfaces';

import { Avatar } from '@/components';

import { RoleIcon } from './RoleIcon';

interface IVisibilitySubjectMarkProps {
  subject: TVisibilitySubject;
}

export const VisibilitySubjectMark = ({ subject }: IVisibilitySubjectMarkProps) =>
  subject.type === 'role' ? (
    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[color:var(--surface-overlay)] text-[color:var(--text-muted)]">
      <RoleIcon role={subject.role} className="h-3.5 w-3.5" />
    </span>
  ) : (
    <Avatar name={subject.member.name || subject.member.email} icon={subject.member.avatarIcon} size="sm" />
  );
