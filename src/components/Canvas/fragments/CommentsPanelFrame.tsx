'use client';

import type { ReactNode } from 'react';

import { TOUCH_LAYOUT_QUERY } from '@constants';
import { useMediaQuery } from '@hooks';
import { stopPropagation } from '@/lib/utils';

import { CommentsSheet } from './CommentsSheet';

interface ICommentsPanelFrameProps {
  children: ReactNode;
}

export const CommentsPanelFrame = ({ children }: ICommentsPanelFrameProps) => {
  const isTouchLayout = useMediaQuery(TOUCH_LAYOUT_QUERY);

  if (isTouchLayout) return <CommentsSheet>{children}</CommentsSheet>;

  return (
    <div
      role="presentation"
      data-export-omit
      onClick={stopPropagation}
      onMouseDown={stopPropagation}
      data-tour="canvasCommentsPanel"
      className="nodrag nokey absolute top-0 left-full z-50 ml-3 flex w-72 flex-col overflow-hidden rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)] font-grotesk text-[color:var(--text)] shadow-[var(--shadow-modal)]"
    >
      {children}
    </div>
  );
};
