'use client';

import { clsx } from 'clsx';
import { Pencil, Reply, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';

import type { IComment, IRichTextDocument, IRichTextValue } from '@interfaces';
import { useReturnFocus } from '@hooks';
import { RichText } from '@/components/RichText';
import { useTranslations } from '@/i18n';

import { AuthorStamp } from './AuthorStamp';
import { CommentAction } from './CommentAction';
import { CommentEditor } from './CommentEditor';

interface ICommentItemProps {
  comment: IComment;
  isReply: boolean;
  canManage: boolean;
  isEditing: boolean;
  draft?: IRichTextDocument;
  onEdit: () => void;
  onDraftChange: (document: IRichTextDocument) => void;
  onCancelEdit: () => void;
  onSave: (value: IRichTextValue) => void;
  onDelete: () => void;
  onReply?: () => void;
  children?: ReactNode;
}

export const CommentItem = ({
  comment,
  isReply,
  canManage,
  isEditing,
  draft,
  onEdit,
  onDraftChange,
  onCancelEdit,
  onSave,
  onDelete,
  onReply,
  children,
}: ICommentItemProps) => {
  const t = useTranslations();

  useReturnFocus(isEditing);

  const isDeleted = comment.deletedAt !== undefined;
  const canChange = canManage && !isDeleted;
  const hasActions = canChange || onReply !== undefined;

  return (
    <article
      className={clsx(
        'group/comment flex flex-col gap-1 pointer-coarse:flex-row pointer-coarse:flex-wrap',
        isReply ? 'text-[12px] leading-[17px]' : 'text-[12.5px] leading-[18px]',
        isDeleted ? 'text-[color:var(--text-muted)]' : 'text-[color:var(--text)]',
      )}
    >
      <div className="flex min-h-4 items-center gap-1 pointer-coarse:contents">
        {isDeleted ? (
          <div className="flex min-w-0 flex-1 items-center gap-1.5 font-grotesk pointer-coarse:basis-full">
            <span
              aria-hidden
              className="h-4 w-4 shrink-0 rounded-full border border-dashed border-[color:var(--border-strong)]"
            />
            <p className="italic">{t.platform.canvas.comments.deleted}</p>
          </div>
        ) : (
          <AuthorStamp
            placement="comment"
            authorId={comment.authorId}
            createdAt={comment.createdAt}
            editedAt={comment.editedAt}
            className="flex-1 pointer-coarse:basis-full"
          />
        )}

        {hasActions && (
          <div
            className={clsx(
              '-my-0.5 flex max-w-0 shrink-0 items-center overflow-hidden opacity-0 transition-opacity duration-150 motion-reduce:transition-none',
              isEditing
                ? 'invisible pointer-coarse:hidden'
                : 'group-hover/comment:max-w-none group-hover/comment:overflow-visible group-hover/comment:opacity-100 has-focus-visible:max-w-none has-focus-visible:overflow-visible has-focus-visible:opacity-100 pointer-coarse:order-last pointer-coarse:-my-1 pointer-coarse:ml-1.5 pointer-coarse:max-w-none pointer-coarse:overflow-visible pointer-coarse:opacity-100',
            )}
          >
            {onReply && <CommentAction icon={Reply} label={t.platform.canvas.comments.reply} onClick={onReply} />}
            {canChange && (
              <>
                <CommentAction icon={Pencil} label={t.platform.canvas.comments.editAriaLabel} onClick={onEdit} />
                <CommentAction
                  icon={Trash2}
                  label={t.platform.canvas.comments.deleteAriaLabel}
                  onClick={onDelete}
                  danger
                />
              </>
            )}
          </div>
        )}
      </div>

      {!isDeleted && isEditing && (
        <div className="ml-5.5 rounded-lg bg-[color:var(--surface-elevated)] px-2 py-1 ring-1 ring-[color:var(--border-active)] ring-inset pointer-coarse:grow">
          <CommentEditor
            comment={comment}
            draft={draft}
            onDraftChange={onDraftChange}
            onSave={onSave}
            onCancel={onCancelEdit}
          />
        </div>
      )}

      {!isDeleted && !isEditing && (
        <RichText
          text={comment.text}
          document={comment.richText}
          className="min-w-0 pl-5.5 font-grotesk break-words whitespace-pre-wrap pointer-coarse:basis-full"
        />
      )}

      {children && (
        <div
          className={clsx(
            'mt-1 ml-5.5 pointer-coarse:order-last pointer-coarse:mt-0 pointer-coarse:grow',
            hasActions && !isEditing && 'pointer-coarse:ml-1',
          )}
        >
          {children}
        </div>
      )}
    </article>
  );
};
