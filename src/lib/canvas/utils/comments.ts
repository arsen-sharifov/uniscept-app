import type { IComment, ICommentDiscussion } from '@interfaces';

import { groupBy } from '@/lib/utils';

export const toDiscussions = (comments: readonly IComment[]): ICommentDiscussion[] => {
  const repliesByParentId = groupBy(comments, (comment) => comment.parentId ?? '');

  return comments
    .filter((comment) => comment.parentId === undefined)
    .map((comment) => ({ comment, replies: repliesByParentId.get(comment.id) ?? [] }))
    .filter(({ comment, replies }) => !comment.deletedAt || replies.length > 0);
};
