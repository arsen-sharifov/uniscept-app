'use client';

import { clsx } from 'clsx';
import { Send, X } from 'lucide-react';

import type { IRichTextDocument } from '@interfaces';

import { RichText } from '@/components/RichText';
import { RichTextEditor } from '@/components/RichTextEditor';
import { useTranslations } from '@/i18n';
import { MAX_COMMENT_LENGTH } from '@/lib/canvas';
import { isBlankRichText } from '@/lib/richText';
import { useCanvasStore } from '@/lib/stores';

import { CommentAction } from './CommentAction';
import { CommentSubmitButton } from './CommentSubmitButton';

interface ICommentComposerProps {
  nodeId: string;
  parentId?: string;
  draft: IRichTextDocument | null;
  onDraftChange: (draft: IRichTextDocument | null) => void;
  onClose?: () => void;
}

export const CommentComposer = ({ nodeId, parentId, draft, onDraftChange, onClose }: ICommentComposerProps) => {
  const t = useTranslations();
  const addComment = useCanvasStore((state) => state.addComment);

  const isReply = parentId !== undefined;
  const placeholder = isReply
    ? t.platform.canvas.comments.replyPlaceholder
    : t.platform.canvas.node.addCommentPlaceholder;

  const renderActions = (disabled: boolean, submit?: () => void) => (
    <div className="flex shrink-0 items-center gap-0.5">
      {onClose && <CommentAction icon={X} label={t.platform.canvas.comments.cancelReply} onClick={onClose} />}
      <CommentSubmitButton
        icon={Send}
        label={t.platform.canvas.node.sendComment}
        disabled={disabled}
        onClick={submit}
      />
    </div>
  );

  return (
    <div
      className={clsx(
        'nopan nowheel flex items-end gap-2',
        isReply
          ? 'rounded-lg bg-[color:var(--surface-elevated)] px-2 py-1 ring-1 ring-[color:var(--border-active)] ring-inset pointer-coarse:gap-1'
          : 'border-t border-[color:var(--border)] px-2.5 py-1.5',
      )}
    >
      <RichTextEditor
        text=""
        document={draft ?? undefined}
        ariaLabel={placeholder}
        placeholder={placeholder}
        maxLength={MAX_COMMENT_LENGTH}
        autoFocus={isReply}
        className="max-h-28 overflow-y-auto px-1 py-0.5 text-[12px] leading-snug text-[color:var(--text-strong)] caret-[color:var(--accent)] pointer-coarse:py-2.5 pointer-coarse:text-base"
        clearOnSubmit
        onChange={(document) => onDraftChange(isBlankRichText(document) ? null : document)}
        onSubmit={({ text, document }) => {
          addComment(nodeId, text, document, parentId);
          onClose?.();
        }}
        onCancel={onClose}
        renderControls={({ disabled, submit }) => renderActions(disabled, submit)}
        fallback={
          <>
            <RichText
              text={placeholder}
              document={draft ?? undefined}
              className={clsx(
                'max-h-28 w-full min-w-0 overflow-y-auto px-1 py-0.5 text-[12px] leading-snug pointer-coarse:py-2.5 pointer-coarse:text-base',
                draft
                  ? 'whitespace-pre-wrap text-[color:var(--text-strong)]'
                  : 'truncate text-[color:var(--text-muted)]',
              )}
            />
            {renderActions(true)}
          </>
        }
      />
    </div>
  );
};
