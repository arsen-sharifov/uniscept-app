'use client';

import { MessageSquare, X } from 'lucide-react';
import { type ReactNode, useState } from 'react';

import type { IComment, ICommentEditDraft, ICommentReplyDraft, IRichTextDocument, IRichTextValue } from '@interfaces';
import { useReturnFocus } from '@hooks';
import { useTranslations } from '@/i18n';
import { toDiscussions } from '@/lib/canvas';
import { isSameRichTextValue } from '@/lib/richText';
import { useCanvasStore, usePermissionsStore } from '@/lib/stores';

import { CommentComposer } from './CommentComposer';
import { CommentDiscussion } from './CommentDiscussion';
import { CommentItem } from './CommentItem';

interface ICommentsPanelContentProps {
  nodeId: string;
  comments: IComment[];
  draft: IRichTextDocument | null;
  onDraftChange: (draft: IRichTextDocument | null) => void;
  edit: ICommentEditDraft | null;
  onEditChange: (edit: ICommentEditDraft | null) => void;
  reply: ICommentReplyDraft | null;
  onReplyChange: (reply: ICommentReplyDraft | null) => void;
  onReplyDraftChange: (document?: IRichTextDocument) => void;
}

export const CommentsPanelContent = ({
  nodeId,
  comments,
  draft,
  onDraftChange,
  edit,
  onEditChange,
  reply,
  onReplyChange,
  onReplyDraftChange,
}: ICommentsPanelContentProps) => {
  const t = useTranslations();

  const setOpenCommentsNodeId = useCanvasStore((state) => state.setOpenCommentsNodeId);
  const updateComment = useCanvasStore((state) => state.updateComment);
  const deleteComment = useCanvasStore((state) => state.deleteComment);
  const userId = usePermissionsStore((state) => state.userId);
  const canComment = usePermissionsStore((state) => state.canComment);

  const [expandedIds, setExpandedIds] = useState<ReadonlySet<string>>(() => new Set());

  const discussions = toDiscussions(comments);
  const editingId = edit && comments.some((comment) => comment.id === edit.commentId) ? edit.commentId : null;
  const canReply = canComment && editingId === null;
  const replyingId =
    canComment && reply && discussions.some(({ comment }) => comment.id === reply.parentId) ? reply.parentId : null;

  useReturnFocus(replyingId !== null);

  const saveComment = (comment: IComment, value: IRichTextValue) => {
    onEditChange(null);
    if (!value.text || isSameRichTextValue(value, comment.text, comment.richText)) return;

    updateComment(nodeId, comment.id, value.text, value.document);
  };

  const toggleDiscussion = (commentId: string) => {
    if (replyingId === commentId) onReplyChange(null);
    setExpandedIds((previous) => {
      const next = new Set(previous);
      if (!next.delete(commentId)) next.add(commentId);

      return next;
    });
  };

  const startReply = (commentId: string) => {
    setExpandedIds((previous) => new Set(previous).add(commentId));
    onReplyChange({ parentId: commentId });
  };

  const renderComment = (comment: IComment, isReply: boolean, repliesToggle?: ReactNode) => (
    <CommentItem
      key={comment.id}
      comment={comment}
      isReply={isReply}
      canManage={canComment && comment.authorId === userId && (editingId === null || editingId === comment.id)}
      isEditing={editingId === comment.id}
      draft={editingId === comment.id ? edit?.document : undefined}
      onEdit={() => onEditChange({ commentId: comment.id })}
      onDraftChange={(document) => onEditChange({ commentId: comment.id, document })}
      onCancelEdit={() => onEditChange(null)}
      onSave={(value) => saveComment(comment, value)}
      onDelete={() => deleteComment(nodeId, comment.id)}
      onReply={canReply && !isReply ? () => startReply(comment.id) : undefined}
    >
      {repliesToggle}
    </CommentItem>
  );

  return (
    <>
      <div className="flex items-center justify-between border-b border-[color:var(--border)] px-3.5 py-2.5 in-data-comments-sheet:py-3">
        <div className="flex items-center gap-2 font-mono-ui text-[10px] font-bold tracking-[0.14em] text-[color:var(--text-label)] uppercase">
          <MessageSquare className="h-3 w-3" strokeWidth={2.5} />
          {t.platform.canvas.node.commentsHeader}
          {discussions.length > 0 && (
            <span className="rounded-full bg-[color:var(--surface-overlay)] px-1.5 py-px text-[9px] tracking-[0.08em] text-[color:var(--text-muted)] tabular-nums">
              {discussions.length}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={() => setOpenCommentsNodeId(null)}
          className="touch-target flex h-5 w-5 items-center justify-center rounded-md text-[color:var(--text-muted)] transition-colors duration-150 hover:bg-[color:var(--surface-overlay)] hover:text-[color:var(--text-strong)] focus-visible:ring-2 focus-visible:ring-[color:var(--ring-focus)] focus-visible:outline-none motion-reduce:transition-none"
          aria-label={t.platform.canvas.node.closeComments}
        >
          <X className="h-3 w-3" />
        </button>
      </div>

      <div className="nowheel nopan flex max-h-64 flex-col gap-2 overflow-y-auto bg-[color:var(--surface-soft)] p-2.5 in-data-comments-sheet:max-h-none in-data-comments-sheet:min-h-0 in-data-comments-sheet:flex-1 in-data-comments-sheet:overscroll-y-contain">
        {discussions.length === 0 ? (
          <p className="mx-auto max-w-[200px] py-4 text-center text-[11px] leading-snug text-[color:var(--text-muted)]">
            {t.platform.canvas.node.noComments}
          </p>
        ) : (
          discussions.map((discussion) => (
            <CommentDiscussion
              key={discussion.comment.id}
              discussion={discussion}
              isExpanded={expandedIds.has(discussion.comment.id) || replyingId === discussion.comment.id}
              onToggle={() => toggleDiscussion(discussion.comment.id)}
              onReply={canReply ? () => startReply(discussion.comment.id) : undefined}
              renderComment={renderComment}
              composer={
                replyingId === discussion.comment.id && (
                  <CommentComposer
                    nodeId={nodeId}
                    parentId={discussion.comment.id}
                    draft={reply?.document ?? null}
                    onDraftChange={(document) => onReplyDraftChange(document ?? undefined)}
                    onClose={() => onReplyChange(null)}
                  />
                )
              }
            />
          ))
        )}
      </div>

      {canComment && <CommentComposer nodeId={nodeId} draft={draft} onDraftChange={onDraftChange} />}
    </>
  );
};
