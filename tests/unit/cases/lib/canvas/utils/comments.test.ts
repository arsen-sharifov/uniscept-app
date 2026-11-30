import { beforeEach, describe, expect, test } from 'vitest';

import type { ICommentDiscussion } from '@interfaces';

import { DELETED_MARK_THREAD, REPLIED_THREAD } from '@mocks/canvas';
import { toDiscussions } from '@/lib/canvas';

let discussions: ICommentDiscussion[];

describe('toDiscussions', () => {
  describe('GIVEN two comments and two replies to the first one', () => {
    beforeEach(() => {
      discussions = toDiscussions(REPLIED_THREAD);
    });

    describe('WHEN they are grouped', () => {
      test('THEN each top-level comment leads a discussion with its own replies in order', () => {
        expect(discussions.map(({ comment, replies }) => [comment.id, replies.map((reply) => reply.id)])).toEqual([
          ['c1', ['r1', 'r2']],
          ['c2', []],
        ]);
      });
    });
  });

  describe('GIVEN a deleted comment with a reply, a deleted comment without one and a live comment', () => {
    beforeEach(() => {
      discussions = toDiscussions(DELETED_MARK_THREAD);
    });

    describe('WHEN they are grouped', () => {
      test('THEN the deleted comment stays only while a reply hangs under it', () => {
        expect(discussions.map(({ comment, replies }) => [comment.id, replies.map((reply) => reply.id)])).toEqual([
          ['d1', ['r3']],
          ['c4', []],
        ]);
      });
    });
  });
});
