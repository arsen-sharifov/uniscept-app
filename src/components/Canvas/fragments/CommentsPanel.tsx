'use client';

import { useState } from 'react';

import type { IComment, ICommentEditDraft, ICommentReplyDraft, IRichTextDocument } from '@interfaces';

import { useCanvasStore } from '@/lib/stores';

import { CommentsPanelContent } from './CommentsPanelContent';
import { CommentsPanelFrame } from './CommentsPanelFrame';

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
    <CommentsPanelFrame>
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
    </CommentsPanelFrame>
  );
};
