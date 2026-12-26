'use client';

import { clsx } from 'clsx';
import { ChevronRight } from 'lucide-react';
import type { ReactNode } from 'react';

import type { IComment, ICommentDiscussion } from '@interfaces';

import { useTranslations } from '@/i18n';

import { MAX_REPLIER_AVATARS } from '../consts';
import { AuthorAvatar } from './AuthorAvatar';

interface ICommentDiscussionProps {
  discussion: ICommentDiscussion;
  isExpanded: boolean;
  onToggle: () => void;
  renderComment: (comment: IComment, isReply: boolean, repliesToggle?: ReactNode) => ReactNode;
  composer: ReactNode;
  onReply?: () => void;
}

export const CommentDiscussion = ({
  discussion: { comment, replies },
  isExpanded,
  onToggle,
  renderComment,
  composer,
  onReply,
}: ICommentDiscussionProps) => {
  const t = useTranslations();
  const hasReplies = replies.length > 0;
  const isReplying = Boolean(composer);
  const replierIds = [...new Set(replies.map((reply) => reply.authorId))].slice(0, MAX_REPLIER_AVATARS);

  return (
    <section className="flex flex-col gap-2 rounded-xl bg-[color:var(--surface-elevated)] px-3 py-2.5 ring-1 ring-[color:var(--border)] ring-inset">
      <div className="relative flex flex-col gap-2">
        {isExpanded && hasReplies && (
          <span aria-hidden className="absolute top-5 bottom-0 left-2 w-px bg-[color:var(--border-strong)]" />
        )}

        {renderComment(
          comment,
          false,
          hasReplies && (
            <button
              type="button"
              aria-expanded={isExpanded}
              onClick={onToggle}
              className="flex w-full items-center gap-1.5 rounded-md py-0.5 font-grotesk text-[11.5px] leading-4 font-medium text-[color:var(--text-muted)] transition-colors duration-150 hover:text-[color:var(--text-strong)] focus-visible:ring-2 focus-visible:ring-[color:var(--ring-focus)] focus-visible:outline-none motion-reduce:transition-none pointer-coarse:min-h-11"
            >
              <ChevronRight
                aria-hidden
                className={clsx(
                  'h-3 w-3 shrink-0 transition-transform duration-150 motion-reduce:transition-none',
                  isExpanded && 'rotate-90',
                )}
              />
              {isExpanded
                ? t.platform.canvas.comments.hideReplies
                : t('platform.canvas.comments.showReplies', { count: replies.length })}
              {!isExpanded && (
                <span className="ml-auto flex items-center gap-0.5">
                  {replierIds.map((authorId) => (
                    <AuthorAvatar key={authorId ?? 'deleted'} authorId={authorId} />
                  ))}
                </span>
              )}
            </button>
          ),
        )}

        {isExpanded && hasReplies && (
          <div className="flex flex-col gap-2.5 pl-5.5">{replies.map((reply) => renderComment(reply, true))}</div>
        )}
      </div>

      {isExpanded && onReply && (
        <button
          type="button"
          hidden={isReplying}
          onClick={onReply}
          className="ml-5.5 flex items-center rounded-lg px-2 py-1.5 text-left font-grotesk text-[12px] leading-4 text-[color:var(--text-muted)] ring-1 ring-[color:var(--border)] transition-[color,box-shadow] duration-150 ring-inset hover:text-[color:var(--text)] hover:ring-[color:var(--border-strong)] focus-visible:ring-2 focus-visible:ring-[color:var(--ring-focus)] focus-visible:outline-none motion-reduce:transition-none pointer-coarse:min-h-11"
        >
          {t.platform.canvas.comments.replyPlaceholder}
        </button>
      )}
      {isExpanded && isReplying && <div className="pl-5.5">{composer}</div>}
    </section>
  );
};
