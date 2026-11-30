import { randomUUID } from 'node:crypto';

import type { SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';

import type {
  IIntegrationAccount,
  IIntegrationCommentReplyRow,
  IIntegrationResponse,
  IIntegrationThread,
  IIntegrationWorkspace,
} from '../../interfaces';
import {
  deleteAccounts,
  getUserClient,
  readCommentReply,
  seedAccount,
  seedMember,
  seedNode,
  seedNodeComment,
  seedThread,
  seedWorkspace,
  uniqueLabel,
} from '../../utils';

let owner: IIntegrationAccount;
let author: IIntegrationAccount;
let member: IIntegrationAccount;
let viewer: IIntegrationAccount;
let ownerClient: SupabaseClient;
let authorClient: SupabaseClient;
let memberClient: SupabaseClient;
let viewerClient: SupabaseClient;
let workspace: IIntegrationWorkspace;
let thread: IIntegrationThread;

const insertReply = (
  client: SupabaseClient,
  account: IIntegrationAccount,
  nodeId: string,
  parentId: string,
  id: string = randomUUID(),
) =>
  client
    .from('node_comments')
    .insert({ id, node_id: nodeId, author_id: account.id, text: 'Answer', parent_id: parentId });

beforeAll(async () => {
  [owner, author, member, viewer] = await Promise.all([
    seedAccount('owner'),
    seedAccount('author'),
    seedAccount('member'),
    seedAccount('viewer'),
  ]);
  workspace = await seedWorkspace(owner.id, uniqueLabel('comment-replies'));
  await Promise.all([
    seedMember(workspace.id, author.id, 'member'),
    seedMember(workspace.id, member.id, 'member'),
    seedMember(workspace.id, viewer.id, 'viewer'),
  ]);
  thread = await seedThread(workspace.id, owner.id);
  [ownerClient, authorClient, memberClient, viewerClient] = await Promise.all([
    getUserClient(owner),
    getUserClient(author),
    getUserClient(member),
    getUserClient(viewer),
  ]);
});

afterAll(async () => {
  await deleteAccounts(viewer, member, author, owner);
});

describe('comment replies', () => {
  let nodeId: string;
  let commentId: string;

  beforeEach(async () => {
    nodeId = await seedNode(thread.id, author.id, { label: 'Discussed node' });
    commentId = await seedNodeComment(nodeId, author.id, 'Opening');
  });

  describe('GIVEN a comment of the author', () => {
    describe('WHEN a member replies to it', () => {
      let replyId: string;
      let response: IIntegrationResponse;
      let stored: IIntegrationCommentReplyRow | null;

      beforeEach(async () => {
        replyId = randomUUID();
        response = await insertReply(memberClient, member, nodeId, commentId, replyId);
        stored = await readCommentReply(replyId);
      });

      test('THEN the reply is stored under the comment', () => {
        expect(response.error).toBeNull();
        expect(stored).toMatchObject({ text: 'Answer', parent_id: commentId, deleted_at: null });
      });
    });

    describe('WHEN a viewer replies to it', () => {
      let replyId: string;
      let stored: IIntegrationCommentReplyRow | null;

      beforeEach(async () => {
        replyId = randomUUID();
        await insertReply(viewerClient, viewer, nodeId, commentId, replyId);
        stored = await readCommentReply(replyId);
      });

      test('THEN nothing is stored', () => {
        expect(stored).toBeNull();
      });
    });

    describe('WHEN a member answers it from another node', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        const otherNodeId = await seedNode(thread.id, author.id, { label: 'Other node' });
        response = await insertReply(memberClient, member, otherNodeId, commentId);
      });

      test('THEN the reply is refused', () => {
        expect(response.error?.code).toBe('23514');
      });
    });

    describe('WHEN the author deletes it', () => {
      let stored: IIntegrationCommentReplyRow | null;

      beforeEach(async () => {
        await authorClient.from('node_comments').delete().eq('id', commentId);
        stored = await readCommentReply(commentId);
      });

      test('THEN it is gone, because nobody answered it', () => {
        expect(stored).toBeNull();
      });
    });
  });

  describe('GIVEN a comment of the author with a reply of a member', () => {
    let replyId: string;

    beforeEach(async () => {
      replyId = await seedNodeComment(nodeId, member.id, 'Answer', commentId);
    });

    describe('WHEN someone replies to the reply', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await insertReply(ownerClient, owner, nodeId, replyId);
      });

      test('THEN the reply is refused, because replies stay one level deep', () => {
        expect(response.error?.code).toBe('23514');
      });
    });

    describe('WHEN the author deletes the comment', () => {
      let comment: IIntegrationCommentReplyRow | null;
      let reply: IIntegrationCommentReplyRow | null;

      beforeEach(async () => {
        await authorClient.from('node_comments').delete().eq('id', commentId);
        [comment, reply] = await Promise.all([readCommentReply(commentId), readCommentReply(replyId)]);
      });

      test('THEN the comment stays as a deleted mark without its text and the reply keeps its place', () => {
        expect(comment).toMatchObject({ text: '', parent_id: null, edited_at: null });
        expect(comment?.deleted_at).not.toBeNull();
        expect(reply).toMatchObject({ text: 'Answer', parent_id: commentId, deleted_at: null });
      });
    });

    describe('WHEN the author deletes the comment and a member answers the mark', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        await authorClient.from('node_comments').delete().eq('id', commentId);
        response = await insertReply(memberClient, member, nodeId, commentId);
      });

      test('THEN the discussion goes on under the mark', () => {
        expect(response.error).toBeNull();
      });
    });

    describe('WHEN the author deletes the comment and undoes it', () => {
      let response: IIntegrationResponse;
      let comment: IIntegrationCommentReplyRow | null;

      beforeEach(async () => {
        await authorClient.from('node_comments').delete().eq('id', commentId);
        response = await authorClient.rpc('restore_node_comment', { p_comment_id: commentId });
        comment = await readCommentReply(commentId);
      });

      test('THEN the comment is back from its kept copy as it was, without an edited mark', () => {
        expect(response.error).toBeNull();
        expect(comment).toEqual({ text: 'Opening', parent_id: null, deleted_at: null, edited_at: null });
      });
    });

    describe('WHEN the author deletes the comment and another member tries to undo it', () => {
      let response: IIntegrationResponse;
      let comment: IIntegrationCommentReplyRow | null;

      beforeEach(async () => {
        await authorClient.from('node_comments').delete().eq('id', commentId);
        response = await memberClient.rpc('restore_node_comment', { p_comment_id: commentId });
        comment = await readCommentReply(commentId);
      });

      test('THEN the comment stays deleted', () => {
        expect(response.error?.code).toBe('42501');
        expect(comment).toMatchObject({ text: '' });
        expect(comment?.deleted_at).not.toBeNull();
      });
    });

    describe('WHEN the author deletes the comment and tries to write new text into the mark', () => {
      let response: IIntegrationResponse;
      let comment: IIntegrationCommentReplyRow | null;

      beforeEach(async () => {
        await authorClient.from('node_comments').delete().eq('id', commentId);
        response = await authorClient.from('node_comments').update({ text: 'Rewritten in secret' }).eq('id', commentId);
        comment = await readCommentReply(commentId);
      });

      test('THEN the mark stays empty', () => {
        expect(response.error?.code).toBe('42501');
        expect(comment).toMatchObject({ text: '' });
      });
    });

    describe('WHEN the author tries to mark the comment deleted by themselves', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await authorClient
          .from('node_comments')
          .update({ deleted_at: '2026-01-01T00:00:00Z' })
          .eq('id', commentId);
      });

      test('THEN the column is not writable', () => {
        expect(response.error?.code).toBe('42501');
      });
    });

    describe('WHEN the comment is deleted, the author deletes the node and brings both back', () => {
      let comment: IIntegrationCommentReplyRow | null;
      let reply: IIntegrationCommentReplyRow | null;

      beforeEach(async () => {
        await authorClient.from('node_comments').delete().eq('id', commentId);
        await authorClient.from('canvas_nodes').delete().eq('id', nodeId);
        await authorClient.from('canvas_nodes').insert({
          id: nodeId,
          thread_id: thread.id,
          type: 'canvas-node',
          label: 'Discussed node',
          created_by: author.id,
        });
        await authorClient
          .from('node_comments')
          .insert({ id: commentId, node_id: nodeId, author_id: author.id, text: '' });
        await insertReply(authorClient, member, nodeId, commentId, replyId);
        [comment, reply] = await Promise.all([readCommentReply(commentId), readCommentReply(replyId)]);
      });

      test('THEN the mark comes back as deleted and the reply is under it again', () => {
        expect(comment).toMatchObject({ text: '', parent_id: null });
        expect(comment?.deleted_at).not.toBeNull();
        expect(reply).toMatchObject({ text: 'Answer', parent_id: commentId, deleted_at: null });
      });
    });

    describe('WHEN the member deletes the reply and undoes it', () => {
      let reply: IIntegrationCommentReplyRow | null;

      beforeEach(async () => {
        await memberClient.from('node_comments').delete().eq('id', replyId);
        await insertReply(memberClient, member, nodeId, commentId, replyId);
        reply = await readCommentReply(replyId);
      });

      test('THEN the reply is back under the same comment', () => {
        expect(reply).toMatchObject({ text: 'Answer', parent_id: commentId, deleted_at: null });
      });
    });

    describe('WHEN the author deletes the node', () => {
      let comment: IIntegrationCommentReplyRow | null;
      let reply: IIntegrationCommentReplyRow | null;

      beforeEach(async () => {
        await authorClient.from('canvas_nodes').delete().eq('id', nodeId);
        [comment, reply] = await Promise.all([readCommentReply(commentId), readCommentReply(replyId)]);
      });

      test('THEN the comment and its reply go with it', () => {
        expect(comment).toBeNull();
        expect(reply).toBeNull();
      });
    });
  });
});
