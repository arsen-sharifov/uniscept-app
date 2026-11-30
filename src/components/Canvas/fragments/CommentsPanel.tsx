'use client';

import { useState } from 'react';

import type { IComment, ICommentEditDraft, ICommentReplyDraft, IRichTextDocument } from '@interfaces';

import { useCanvasStore } from '@/lib/stores';
import { stopPropagation } from '@/lib/utils';

import { CommentsPanelContent } from './CommentsPanelContent';

interface ICommentsPanelProps {
  nodeId: string;
  comments: IComment[];
}

export const CommentsPanel = ({ nodeId, comments }: ICommentsPanelProps) => {
  const isOpen = useCanvasStore((state) => state.openCommentsNodeId === nodeId);

  const [draft, setDraft] = useState<IRichTextDocument | null>(null);
  const [edit, setEdit] = useState<ICommentEditDraft | null>(null);
  const [reply, setReply] = useState<ICommentReplyDraft | null>(null);

  if (!isOpen) return null;

  return (
    <div
      role="presentation"
      data-export-omit
      onClick={stopPropagation}
      onMouseDown={stopPropagation}
      data-tour="canvasCommentsPanel"
      className="nodrag nokey absolute top-0 left-full z-50 ml-3 flex w-72 flex-col overflow-hidden rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)] font-grotesk text-[color:var(--text)] shadow-[var(--shadow-modal)]"
    >
      <CommentsPanelContent
        nodeId={nodeId}
        comments={comments}
        draft={draft}
        onDraftChange={setDraft}
        edit={edit}
        onEditChange={setEdit}
        reply={reply}
        onReplyChange={setReply}
        onReplyDraftChange={(document) => setReply((previous) => previous && { ...previous, document })}
      />
    </div>
  );
};
