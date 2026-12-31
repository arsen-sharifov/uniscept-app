import type { SupabaseClient } from '@supabase/supabase-js';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, test } from 'vitest';

import { RICH_LABEL_DOCUMENT, RICH_LABEL_TEXT } from '../../consts';
import type {
  IIntegrationAccount,
  IIntegrationResponse,
  IIntegrationThread,
  IIntegrationWorkspace,
} from '../../interfaces';
import {
  clearVisibility,
  deleteAccounts,
  getRoleId,
  getUserClient,
  readCommentReply,
  readEdge,
  readFolder,
  readNode,
  readNodeComment,
  readThread,
  readVisibilityRule,
  readVisibleItemIds,
  readWorkspace,
  seedAccount,
  seedEdge,
  seedFolder,
  seedMember,
  seedNode,
  seedNodeComment,
  seedThread,
  seedVisibility,
  seedWorkspace,
  setMemberRole,
  setWorkspaceVisibility,
  uniqueLabel,
} from '../../utils';

let owner: IIntegrationAccount;
let member: IIntegrationAccount;
let ownerClient: SupabaseClient;
let memberClient: SupabaseClient;
let workspace: IIntegrationWorkspace;
let memberRoleId: string;
let viewerRoleId: string;

beforeAll(async () => {
  [owner, member] = await Promise.all([seedAccount('owner'), seedAccount('member')]);
  workspace = await seedWorkspace(owner.id, uniqueLabel('visibility-writes'));
  await seedMember(workspace.id, member.id, 'member');
  [memberRoleId, viewerRoleId, ownerClient, memberClient] = await Promise.all([
    getRoleId(workspace.id, 'member'),
    getRoleId(workspace.id, 'viewer'),
    getUserClient(owner),
    getUserClient(member),
  ]);
});

beforeEach(async () => {
  await clearVisibility(workspace.id);
  await setWorkspaceVisibility(workspace.id, 'restricted');
});

afterAll(async () => {
  await deleteAccounts(member, owner);
});

describe('structure of a restricted workspace', () => {
  describe('GIVEN a person who sees only chosen folders and threads, one of them in a hidden folder', () => {
    let firstFolderId: string;
    let secondFolderId: string;
    let hiddenFolderId: string;
    let chosenFolderId: string;
    let visibleThread: IIntegrationThread;
    let chosenThread: IIntegrationThread;
    let detachedThread: IIntegrationThread;
    let hiddenThread: IIntegrationThread;

    beforeEach(async () => {
      [firstFolderId, secondFolderId, hiddenFolderId] = await Promise.all([
        seedFolder(workspace.id),
        seedFolder(workspace.id),
        seedFolder(workspace.id),
      ]);
      [chosenFolderId, visibleThread, chosenThread, detachedThread, hiddenThread] = await Promise.all([
        seedFolder(workspace.id, firstFolderId),
        seedThread(workspace.id, owner.id, firstFolderId),
        seedThread(workspace.id, owner.id, firstFolderId),
        seedThread(workspace.id, owner.id, hiddenFolderId),
        seedThread(workspace.id, owner.id, hiddenFolderId),
      ]);
      await seedVisibility(workspace.id, {
        roleId: memberRoleId,
        mode: 'only',
        folderIds: [firstFolderId, secondFolderId, chosenFolderId],
        threadIds: [chosenThread.id, detachedThread.id],
      });
    });

    describe('WHEN they create a thread and a folder at the root level', () => {
      let thread: IIntegrationResponse<{ id: string }>;
      let folder: IIntegrationResponse<{ id: string }>;

      beforeEach(async () => {
        [thread, folder] = await Promise.all([
          memberClient
            .from('threads')
            .insert({ workspace_id: workspace.id, name: 'Root thread' })
            .select('id')
            .single(),
          memberClient
            .from('folders')
            .insert({ workspace_id: workspace.id, name: 'Root folder' })
            .select('id')
            .single(),
        ]);
      });

      test('THEN both are created and join the chosen items', async () => {
        expect([thread.error, folder.error]).toEqual([null, null]);
        await expect(readVisibleItemIds(memberClient, workspace.id)).resolves.toEqual(
          expect.arrayContaining([thread.data!.id, folder.data!.id]),
        );
        await expect(readVisibilityRule({ roleId: memberRoleId })).resolves.toEqual({
          mode: 'only',
          itemIds: [
            firstFolderId,
            secondFolderId,
            chosenFolderId,
            chosenThread.id,
            detachedThread.id,
            thread.data!.id,
            folder.data!.id,
          ].sort(),
        });
      });
    });

    describe('WHEN they create a thread and a folder under the ids of items they see', () => {
      let responses: IIntegrationResponse[];

      beforeEach(async () => {
        responses = await Promise.all([
          memberClient.from('threads').insert({ id: firstFolderId, workspace_id: workspace.id, name: 'Root thread' }),
          memberClient
            .from('folders')
            .insert({ id: detachedThread.id, workspace_id: workspace.id, name: 'Root folder' }),
        ]);
      });

      test('THEN both are denied', () => {
        expect(responses.map((response) => response.error?.code)).toEqual(['42501', '42501']);
      });
    });

    describe('WHEN they create a thread and a folder inside a folder they see', () => {
      let thread: IIntegrationResponse<{ id: string }>;
      let folder: IIntegrationResponse<{ id: string }>;

      beforeEach(async () => {
        [thread, folder] = await Promise.all([
          memberClient
            .from('threads')
            .insert({ workspace_id: workspace.id, folder_id: firstFolderId, name: 'Inner thread' })
            .select('id')
            .single(),
          memberClient
            .from('folders')
            .insert({ workspace_id: workspace.id, parent_folder_id: firstFolderId, name: 'Inner folder' })
            .select('id')
            .single(),
        ]);
      });

      test('THEN both are created and come back to them', async () => {
        expect([thread.error, folder.error]).toEqual([null, null]);
        await expect(readThread(thread.data!.id)).resolves.toMatchObject({ folder_id: firstFolderId });
        await expect(readFolder(folder.data!.id)).resolves.toMatchObject({ parent_folder_id: firstFolderId });
      });
    });

    describe('WHEN they create a thread inside the hidden folder', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await memberClient
          .from('threads')
          .insert({ workspace_id: workspace.id, folder_id: hiddenFolderId, name: 'Sneaky thread' });
      });

      test('THEN it is denied', () => {
        expect(response.error?.code).toBe('42501');
      });
    });

    describe('WHEN they move a thread from one folder they see to the other', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await memberClient.from('threads').update({ folder_id: secondFolderId }).eq('id', visibleThread.id);
      });

      test('THEN it moves', async () => {
        expect(response.error).toBeNull();
        await expect(readThread(visibleThread.id)).resolves.toMatchObject({ folder_id: secondFolderId });
      });
    });

    describe('WHEN they move a thread out to the root level', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await memberClient.from('threads').update({ folder_id: null }).eq('id', visibleThread.id);
      });

      test('THEN it moves and they still see it', async () => {
        expect(response.error).toBeNull();
        await expect(readThread(visibleThread.id)).resolves.toMatchObject({ folder_id: null });
        await expect(readVisibleItemIds(memberClient, workspace.id)).resolves.toContain(visibleThread.id);
      });
    });

    describe('WHEN they move a thread and a folder out to the root level and back', () => {
      beforeEach(async () => {
        await memberClient.from('threads').update({ folder_id: null }).eq('id', visibleThread.id);
        await memberClient.from('threads').update({ folder_id: firstFolderId }).eq('id', visibleThread.id);
        await memberClient.from('folders').update({ parent_folder_id: null }).eq('id', chosenFolderId);
        await memberClient.from('folders').update({ parent_folder_id: firstFolderId }).eq('id', chosenFolderId);
      });

      test('THEN the folder around them is what makes them visible again', async () => {
        await expect(readVisibleItemIds(memberClient, workspace.id)).resolves.toEqual(
          expect.arrayContaining([visibleThread.id, chosenFolderId]),
        );
        await expect(readVisibilityRule({ roleId: memberRoleId })).resolves.toEqual({
          mode: 'only',
          itemIds: [firstFolderId, secondFolderId, chosenThread.id, detachedThread.id].sort(),
        });
      });
    });

    describe('WHEN they move a thread and a folder chosen on their own out to the root level', () => {
      let responses: IIntegrationResponse[];

      beforeEach(async () => {
        responses = await Promise.all([
          memberClient.from('threads').update({ folder_id: null }).eq('id', chosenThread.id),
          memberClient.from('folders').update({ parent_folder_id: null }).eq('id', chosenFolderId),
        ]);
      });

      test('THEN both move', async () => {
        expect(responses.map((response) => response.error)).toEqual([null, null]);
        await expect(readThread(chosenThread.id)).resolves.toMatchObject({ folder_id: null });
        await expect(readFolder(chosenFolderId)).resolves.toMatchObject({ parent_folder_id: null });
      });
    });

    describe('WHEN they move a thread and a folder chosen on their own into the hidden folder', () => {
      let responses: IIntegrationResponse[];

      beforeEach(async () => {
        responses = await Promise.all([
          memberClient.from('threads').update({ folder_id: hiddenFolderId }).eq('id', chosenThread.id),
          memberClient.from('folders').update({ parent_folder_id: hiddenFolderId }).eq('id', chosenFolderId),
        ]);
      });

      test('THEN both are denied and stay', async () => {
        expect(responses.map((response) => response.error?.code)).toEqual(['42501', '42501']);
        await expect(readThread(chosenThread.id)).resolves.toMatchObject({ folder_id: firstFolderId });
        await expect(readFolder(chosenFolderId)).resolves.toMatchObject({ parent_folder_id: firstFolderId });
      });
    });

    describe('WHEN they pull the visible thread out of the hidden folder', () => {
      let responses: IIntegrationResponse[];

      beforeEach(async () => {
        responses = await Promise.all([
          memberClient.from('threads').update({ folder_id: firstFolderId }).eq('id', detachedThread.id),
          memberClient.from('threads').update({ folder_id: null }).eq('id', detachedThread.id),
        ]);
      });

      test('THEN it is denied and the thread stays', async () => {
        expect(responses.map((response) => response.error?.code)).toEqual(['42501', '42501']);
        await expect(readThread(detachedThread.id)).resolves.toMatchObject({ folder_id: hiddenFolderId });
      });
    });

    describe('WHEN they move a folder they see into the hidden folder', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await memberClient
          .from('folders')
          .update({ parent_folder_id: hiddenFolderId })
          .eq('id', secondFolderId);
      });

      test('THEN it is denied and the folder stays', async () => {
        expect(response.error?.code).toBe('42501');
        await expect(readFolder(secondFolderId)).resolves.toMatchObject({ parent_folder_id: null });
      });
    });

    describe('WHEN they rename the visible thread of the hidden folder', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await memberClient.from('threads').update({ name: 'Renamed' }).eq('id', detachedThread.id);
      });

      test('THEN it is renamed in place', async () => {
        expect(response.error).toBeNull();
        await expect(readThread(detachedThread.id)).resolves.toMatchObject({
          folder_id: hiddenFolderId,
          name: 'Renamed',
        });
      });
    });

    describe('WHEN they rename and delete the hidden thread by its id', () => {
      beforeEach(async () => {
        await memberClient.from('threads').update({ name: 'Hijacked' }).eq('id', hiddenThread.id);
        await memberClient.from('threads').delete().eq('id', hiddenThread.id);
      });

      test('THEN the thread stays as it was', async () => {
        await expect(readThread(hiddenThread.id)).resolves.toMatchObject({
          folder_id: hiddenFolderId,
          name: expect.not.stringMatching('Hijacked'),
        });
      });
    });

    describe('WHEN they rename, move and delete the hidden folder by its id', () => {
      beforeEach(async () => {
        await memberClient.from('folders').update({ name: 'Hijacked' }).eq('id', hiddenFolderId);
        await memberClient.from('folders').update({ parent_folder_id: firstFolderId }).eq('id', hiddenFolderId);
        await memberClient.from('folders').delete().eq('id', hiddenFolderId);
      });

      test('THEN the folder stays as it was', async () => {
        await expect(readFolder(hiddenFolderId)).resolves.toMatchObject({
          parent_folder_id: null,
          name: expect.not.stringMatching('Hijacked'),
        });
      });
    });
  });

  describe('GIVEN a person with their own choice of items', () => {
    beforeEach(async () => {
      await seedVisibility(workspace.id, { roleId: memberRoleId, mode: 'only' });
      await seedVisibility(workspace.id, { userId: member.id, mode: 'only' });
    });

    describe('WHEN they create a folder at the root level and a thread in it', () => {
      let folder: IIntegrationResponse<{ id: string }>;
      let thread: IIntegrationResponse<{ id: string }>;

      beforeEach(async () => {
        folder = await memberClient
          .from('folders')
          .insert({ workspace_id: workspace.id, name: 'Root folder' })
          .select('id')
          .single();
        thread = await memberClient
          .from('threads')
          .insert({ workspace_id: workspace.id, folder_id: folder.data!.id, name: 'Inner thread' })
          .select('id')
          .single();
      });

      test('THEN they see both and only their own choice grows by the folder', async () => {
        await expect(readVisibleItemIds(memberClient, workspace.id)).resolves.toEqual(
          [folder.data!.id, thread.data!.id].sort(),
        );
        await expect(readVisibilityRule({ userId: member.id })).resolves.toEqual({
          mode: 'only',
          itemIds: [folder.data!.id],
        });
        await expect(readVisibilityRule({ roleId: memberRoleId })).resolves.toEqual({ mode: 'only', itemIds: [] });
      });
    });
  });

  describe('GIVEN a person with a read-only role who sees only one thread', () => {
    let thread: IIntegrationThread;

    beforeEach(async () => {
      thread = await seedThread(workspace.id, owner.id);
      await setMemberRole(workspace.id, member.id, viewerRoleId);
      await seedVisibility(workspace.id, { roleId: viewerRoleId, mode: 'only', threadIds: [thread.id] });
    });

    afterEach(async () => {
      await setMemberRole(workspace.id, member.id, memberRoleId);
    });

    describe('WHEN they rename the thread and add a node to it', () => {
      let node: IIntegrationResponse;

      beforeEach(async () => {
        await memberClient.from('threads').update({ name: 'Renamed' }).eq('id', thread.id);
        node = await memberClient
          .from('canvas_nodes')
          .insert({ thread_id: thread.id, type: 'canvas-node', label: 'New' });
      });

      test('THEN their role still allows neither', async () => {
        expect(node.error?.code).toBe('42501');
        await expect(readThread(thread.id)).resolves.toMatchObject({ name: expect.not.stringMatching('Renamed') });
      });
    });

    describe('WHEN they create a thread and a folder at the root level', () => {
      let responses: IIntegrationResponse[];

      beforeEach(async () => {
        responses = await Promise.all([
          memberClient.from('threads').insert({ workspace_id: workspace.id, name: 'Root thread' }),
          memberClient.from('folders').insert({ workspace_id: workspace.id, name: 'Root folder' }),
        ]);
      });

      test('THEN both are denied and nothing is added to the chosen items', async () => {
        expect(responses.map((response) => response.error?.code)).toEqual(['42501', '42501']);
        await expect(readVisibilityRule({ roleId: viewerRoleId })).resolves.toEqual({
          mode: 'only',
          itemIds: [thread.id],
        });
      });
    });
  });

  describe('GIVEN a person who sees everything except one folder', () => {
    let hiddenFolderId: string;
    let thread: IIntegrationThread;

    beforeEach(async () => {
      hiddenFolderId = await seedFolder(workspace.id);
      thread = await seedThread(workspace.id, owner.id);
      await seedVisibility(workspace.id, { roleId: memberRoleId, mode: 'except', folderIds: [hiddenFolderId] });
    });

    describe('WHEN they move a visible thread into that folder', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await memberClient.from('threads').update({ folder_id: hiddenFolderId }).eq('id', thread.id);
      });

      test('THEN it is denied and the thread stays', async () => {
        expect(response.error?.code).toBe('42501');
        await expect(readThread(thread.id)).resolves.toMatchObject({ folder_id: null });
      });
    });

    describe('WHEN they create a thread at the root level', () => {
      let response: IIntegrationResponse<{ id: string }>;

      beforeEach(async () => {
        response = await memberClient
          .from('threads')
          .insert({ workspace_id: workspace.id, name: 'Root thread' })
          .select('id')
          .single();
      });

      test('THEN it is created and the hidden items stay the same', async () => {
        expect(response.error).toBeNull();
        await expect(readThread(response.data!.id)).resolves.toMatchObject({ folder_id: null });
        await expect(readVisibilityRule({ roleId: memberRoleId })).resolves.toEqual({
          mode: 'except',
          itemIds: [hiddenFolderId],
        });
      });
    });
  });
});

describe('deleting a folder', () => {
  describe('GIVEN a folder whose inner folder holds a thread hidden from a person', () => {
    let folderId: string;
    let innerFolderId: string;
    let hiddenThread: IIntegrationThread;

    beforeEach(async () => {
      folderId = await seedFolder(workspace.id);
      innerFolderId = await seedFolder(workspace.id, folderId);
      hiddenThread = await seedThread(workspace.id, owner.id, innerFolderId);
      await seedVisibility(workspace.id, { roleId: memberRoleId, mode: 'except', threadIds: [hiddenThread.id] });
    });

    describe('WHEN they delete the folder', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await memberClient.from('folders').delete().eq('id', folderId);
      });

      test('THEN it is refused without naming what is hidden and everything stays', async () => {
        expect(response.error?.code).toBe('23001');
        expect(response.error?.message).toBe('This folder holds something you cannot see');
        await expect(readFolder(folderId)).resolves.not.toBeNull();
        await expect(readThread(hiddenThread.id)).resolves.toMatchObject({ folder_id: innerFolderId });
      });
    });

    describe('WHEN they delete both folders in one call', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await memberClient.from('folders').delete().in('id', [folderId, innerFolderId]);
      });

      test('THEN both stay', async () => {
        expect(response.error?.code).toBe('23001');
        await expect(readFolder(folderId)).resolves.not.toBeNull();
        await expect(readFolder(innerFolderId)).resolves.not.toBeNull();
      });
    });

    describe('WHEN the owner deletes the folder', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await ownerClient.from('folders').delete().eq('id', folderId);
      });

      test('THEN it is gone with its content', async () => {
        expect(response.error).toBeNull();
        await expect(readFolder(innerFolderId)).resolves.toBeNull();
        await expect(readThread(hiddenThread.id)).resolves.toBeNull();
      });
    });
  });

  describe('GIVEN a folder whose inner folder is hidden from a person', () => {
    let folderId: string;

    beforeEach(async () => {
      folderId = await seedFolder(workspace.id);
      const innerFolderId = await seedFolder(workspace.id, folderId);
      await seedVisibility(workspace.id, { roleId: memberRoleId, mode: 'except', folderIds: [innerFolderId] });
    });

    describe('WHEN they delete the folder', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await memberClient.from('folders').delete().eq('id', folderId);
      });

      test('THEN it is refused', async () => {
        expect(response.error?.code).toBe('23001');
        await expect(readFolder(folderId)).resolves.not.toBeNull();
      });
    });
  });

  describe('GIVEN a folder where a person sees everything', () => {
    let folderId: string;
    let thread: IIntegrationThread;

    beforeEach(async () => {
      folderId = await seedFolder(workspace.id);
      const innerFolderId = await seedFolder(workspace.id, folderId);
      thread = await seedThread(workspace.id, owner.id, innerFolderId);
      await seedVisibility(workspace.id, { roleId: memberRoleId, mode: 'only', folderIds: [folderId] });
    });

    describe('WHEN they delete the folder', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await memberClient.from('folders').delete().eq('id', folderId);
      });

      test('THEN it is gone with its content', async () => {
        expect(response.error).toBeNull();
        await expect(readFolder(folderId)).resolves.toBeNull();
        await expect(readThread(thread.id)).resolves.toBeNull();
      });
    });
  });

  describe('GIVEN a workspace with restrictions on its folders and threads', () => {
    let doomed: IIntegrationWorkspace;

    beforeEach(async () => {
      doomed = await seedWorkspace(owner.id, uniqueLabel('visibility-doomed'));
      await seedMember(doomed.id, member.id, 'member');
      const folderId = await seedFolder(doomed.id);
      const thread = await seedThread(doomed.id, owner.id, folderId);
      await seedVisibility(doomed.id, {
        roleId: await getRoleId(doomed.id, 'member'),
        mode: 'except',
        folderIds: [folderId],
      });
      await seedVisibility(doomed.id, { userId: member.id, mode: 'only', threadIds: [thread.id] });
    });

    describe('WHEN the owner deletes the workspace', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await ownerClient.from('workspaces').delete().eq('id', doomed.id);
      });

      test('THEN the restrictions do not stand in the way', async () => {
        expect(response.error).toBeNull();
        await expect(readWorkspace(doomed.id)).resolves.toBeNull();
      });
    });
  });
});

describe('hidden canvas', () => {
  describe('GIVEN a thread hidden from a person who has worked there', () => {
    let hiddenThread: IIntegrationThread;
    let visibleThread: IIntegrationThread;
    let ownNodeId: string;
    let ownEdgeId: string;
    let ownCommentId: string;

    beforeEach(async () => {
      [hiddenThread, visibleThread] = await Promise.all([
        seedThread(workspace.id, owner.id),
        seedThread(workspace.id, owner.id),
      ]);
      ownNodeId = await seedNode(hiddenThread.id, member.id, { label: 'Own step' });
      [ownEdgeId, ownCommentId] = await Promise.all([
        seedEdge(hiddenThread.id, hiddenThread.questionNodeId, ownNodeId, member.id),
        seedNodeComment(ownNodeId, member.id, 'Own comment'),
      ]);
      await seedVisibility(workspace.id, { roleId: memberRoleId, mode: 'except', threadIds: [hiddenThread.id] });
    });

    describe('WHEN they add a node, a connection and comments', () => {
      let responses: IIntegrationResponse[];

      beforeEach(async () => {
        responses = await Promise.all([
          memberClient.from('canvas_nodes').insert({ thread_id: hiddenThread.id, type: 'canvas-node', label: 'New' }),
          memberClient.from('canvas_edges').insert({
            thread_id: hiddenThread.id,
            source_node_id: ownNodeId,
            target_node_id: hiddenThread.questionNodeId,
            source_handle: 'bottom',
            target_handle: 'top',
          }),
          memberClient.from('node_comments').insert({ node_id: ownNodeId, author_id: member.id, text: 'Still here' }),
          memberClient
            .from('canvas_comments')
            .insert({ thread_id: hiddenThread.id, author_id: member.id, text: 'Still here' }),
        ]);
      });

      test('THEN all of them are denied', () => {
        expect(responses.map((response) => response.error?.code)).toEqual(['42501', '42501', '42501', '42501']);
      });
    });

    describe('WHEN they delete their connection, then rewrite and delete their comment', () => {
      beforeEach(async () => {
        await memberClient.from('canvas_edges').delete().eq('id', ownEdgeId);
        await memberClient.from('node_comments').update({ text: 'Rewritten' }).eq('id', ownCommentId);
        await memberClient.from('node_comments').delete().eq('id', ownCommentId);
      });

      test('THEN both stay as they were', async () => {
        await expect(readEdge(ownEdgeId)).resolves.not.toBeNull();
        await expect(readNodeComment(ownCommentId)).resolves.toMatchObject({ text: 'Own comment' });
      });
    });

    describe('WHEN they ask the database about the thread and its node directly', () => {
      let responses: IIntegrationResponse[];

      beforeEach(async () => {
        responses = await Promise.all([
          memberClient.rpc('thread_has_question_node', { p_thread_id: hiddenThread.id }),
          memberClient.rpc('can_reference_canvas_node', { source_id: ownNodeId, target_thread_id: visibleThread.id }),
        ]);
      });

      test('THEN it answers as if they did not exist', () => {
        expect(responses.map((response) => response.data)).toEqual([false, false]);
      });
    });

    describe('WHEN they rewrite and delete their own node', () => {
      beforeEach(async () => {
        await memberClient.from('canvas_nodes').update({ label: 'Rewritten' }).eq('id', ownNodeId);
        await memberClient.from('canvas_nodes').delete().eq('id', ownNodeId);
      });

      test('THEN the node stays as it was', async () => {
        await expect(readNode(ownNodeId)).resolves.toMatchObject({ label: 'Own step' });
      });
    });

    describe('WHEN they move their node', () => {
      let response: IIntegrationResponse<number>;

      beforeEach(async () => {
        response = await memberClient.rpc('update_canvas_node_positions', {
          updates: [{ id: ownNodeId, position_x: 40, position_y: 80 }],
        });
      });

      test('THEN nothing moves', async () => {
        expect(response.data).toBe(0);
        await expect(readNode(ownNodeId)).resolves.toMatchObject({ position_x: 0, position_y: 0 });
      });
    });

    describe('WHEN they judge the node and mark it as the answer', () => {
      let responses: IIntegrationResponse[];

      beforeEach(async () => {
        responses = await Promise.all([
          memberClient.rpc('set_canvas_node_status', { p_node_id: ownNodeId, p_status: 'valid' }),
          memberClient.rpc('set_canvas_node_answer', { p_node_id: ownNodeId, p_is_answer: true }),
        ]);
      });

      test('THEN both are denied', async () => {
        expect(responses.map((response) => response.error?.code)).toEqual(['42501', '42501']);
        await expect(readNode(ownNodeId)).resolves.toMatchObject({ status: null, is_answer: false });
      });
    });

    describe('WHEN they place a reference to the hidden node on a visible thread', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await memberClient.from('canvas_nodes').insert({
          thread_id: visibleThread.id,
          type: 'reference-node',
          label: '',
          source_node_id: ownNodeId,
        });
      });

      test('THEN it is denied', () => {
        expect(response.error?.code).toBe('42501');
      });
    });
  });

  describe('GIVEN a person who deleted their node before the thread was hidden', () => {
    let thread: IIntegrationThread;
    let nodeId: string;

    beforeEach(async () => {
      thread = await seedThread(workspace.id, owner.id);
      nodeId = await seedNode(thread.id, member.id, { label: 'Taken back' });
      await memberClient.from('canvas_nodes').delete().eq('id', nodeId);
      await seedVisibility(workspace.id, { roleId: memberRoleId, mode: 'except', threadIds: [thread.id] });
    });

    describe('WHEN they bring the node back', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await memberClient
          .from('canvas_nodes')
          .insert({ id: nodeId, thread_id: thread.id, type: 'canvas-node', label: 'Taken back' });
      });

      test('THEN it is denied and the node stays deleted', async () => {
        expect(response.error?.code).toBe('42501');
        await expect(readNode(nodeId)).resolves.toBeNull();
      });
    });
  });

  describe('GIVEN a person who deleted their answered comment before the thread was hidden', () => {
    let commentId: string;

    beforeEach(async () => {
      const thread = await seedThread(workspace.id, owner.id);
      const nodeId = await seedNode(thread.id, owner.id, { label: 'Discussed' });
      commentId = await seedNodeComment(nodeId, member.id, 'Taken back');
      await seedNodeComment(nodeId, owner.id, 'Answer', commentId);
      await memberClient.from('node_comments').delete().eq('id', commentId);
      await seedVisibility(workspace.id, { roleId: memberRoleId, mode: 'except', threadIds: [thread.id] });
    });

    describe('WHEN they restore the comment', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await memberClient.rpc('restore_node_comment', { p_comment_id: commentId });
      });

      test('THEN it is denied and the comment stays deleted', async () => {
        expect(response.error?.code).toBe('42501');
        await expect(readCommentReply(commentId)).resolves.toMatchObject({
          text: '',
          deleted_at: expect.any(String),
        });
      });
    });
  });
});

describe('stored references', () => {
  describe('GIVEN a node on another thread', () => {
    let sourceId: string;
    let thread: IIntegrationThread;

    beforeEach(async () => {
      const [sourceThread, targetThread] = await Promise.all([
        seedThread(workspace.id, owner.id),
        seedThread(workspace.id, owner.id),
      ]);
      thread = targetThread;
      sourceId = await seedNode(sourceThread.id, owner.id, { label: 'Source text' });
    });

    describe('WHEN a person places a reference with a copy of the text and then writes the copy again', () => {
      let inserted: IIntegrationResponse<{ id: string; label: string; rich_label: unknown }>;
      let updated: IIntegrationResponse<{ label: string; rich_label: unknown }>;

      beforeEach(async () => {
        const copy = { label: RICH_LABEL_TEXT, rich_label: RICH_LABEL_DOCUMENT };
        inserted = await memberClient
          .from('canvas_nodes')
          .insert({ ...copy, thread_id: thread.id, type: 'reference-node', source_node_id: sourceId })
          .select('id, label, rich_label')
          .single();
        updated = await memberClient
          .from('canvas_nodes')
          .update(copy)
          .eq('id', inserted.data!.id)
          .select('label, rich_label')
          .single();
      });

      test('THEN neither the text nor its formatting is ever stored', () => {
        expect([inserted.error, updated.error]).toEqual([null, null]);
        expect(inserted.data).toMatchObject({ label: '', rich_label: null });
        expect(updated.data).toEqual({ label: '', rich_label: null });
      });
    });
  });

  describe('GIVEN a person who deleted their reference before its source was hidden', () => {
    let sourceId: string;
    let referenceId: string;
    let thread: IIntegrationThread;

    beforeEach(async () => {
      const [sourceThread, targetThread] = await Promise.all([
        seedThread(workspace.id, owner.id),
        seedThread(workspace.id, owner.id),
      ]);
      thread = targetThread;
      sourceId = await seedNode(sourceThread.id, owner.id, { label: 'Source text' });
      referenceId = await seedNode(thread.id, member.id, { type: 'reference-node', sourceNodeId: sourceId });
      await memberClient.from('canvas_nodes').delete().eq('id', referenceId);
      await seedVisibility(workspace.id, { roleId: memberRoleId, mode: 'except', threadIds: [sourceThread.id] });
    });

    describe('WHEN they bring the reference back', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await memberClient.from('canvas_nodes').insert({
          id: referenceId,
          thread_id: thread.id,
          type: 'reference-node',
          label: RICH_LABEL_TEXT,
          source_node_id: sourceId,
        });
      });

      test('THEN it points at the same node and holds no text', async () => {
        expect(response.error).toBeNull();
        await expect(readNode(referenceId)).resolves.toMatchObject({ source_node_id: sourceId, label: '' });
      });
    });
  });
});
