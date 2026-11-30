'use client';

import { UserRound } from 'lucide-react';

import { AVATAR_ICON_BY_ID } from '@constants';

import { useCanvasAuthor } from '../hooks';

interface IAuthorAvatarProps {
  authorId?: string;
}

export const AuthorAvatar = ({ authorId }: IAuthorAvatarProps) => {
  const author = useCanvasAuthor(authorId);
  const AvatarIcon = author.avatarIcon ? AVATAR_ICON_BY_ID[author.avatarIcon] : null;

  if (author.kind !== 'member') {
    return (
      <span
        aria-hidden
        className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full border border-dashed border-[color:var(--border-strong)] text-[color:var(--text-label)]"
      >
        <UserRound className="h-2.5 w-2.5" strokeWidth={2} />
      </span>
    );
  }

  return (
    <span
      aria-hidden
      className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[color:var(--accent-soft)] font-mono-ui text-[10px] leading-none font-bold text-[color:var(--accent-text)]"
    >
      {AvatarIcon ? <AvatarIcon size={10} strokeWidth={2.25} /> : [...author.name][0]?.toUpperCase()}
    </span>
  );
};
