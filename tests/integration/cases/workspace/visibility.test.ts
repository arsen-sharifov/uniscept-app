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
  createAnonClient,
  deleteAccounts,
  getRoleId,
  getUserClient,
  readVisibleItemIds,
  seedAccount,
  seedEdge,
  seedFolder,
  seedMember,
  seedMemberWithRole,
  seedNode,
  seedNodeComment,
  seedRole,
  seedThread,
  seedVisibility,
  seedWorkspace,
  setMemberRole,
  setWorkspaceVisibility,
  uniqueLabel,
} from '../../utils';

let owner: IIntegrationAccount;
let member: IIntegrationAccount;
let guest: IIntegrationAccount;
let steward: IIntegrationAccount;
let ownerClient: SupabaseClient;
let memberClient: SupabaseClient;
let guestClient: SupabaseClient;
let stewardClient: SupabaseClient;
let workspace: IIntegrationWorkspace;
let memberRoleId: string;
let viewerRoleId: string;
let stewardRoleId: string;
let advisorRoleId: string;
let folderId: string;
let innerFolderId: string;
let folderThread: IIntegrationThread;
let innerThread: IIntegrationThread;
let rootThread: IIntegrationThread;

const wholeTree = () => [folderId, innerFolderId, folderThread.id, innerThread.id, rootThread.id].sort();

beforeAll(async () => {
  [owner, member, guest, steward] = await Promise.all([
    seedAccount('owner'),
    seedAccount('member'),
    seedAccount('guest'),
    seedAccount('steward'),
  ]);
  workspace = await seedWorkspace(owner.id, uniqueLabel('visibility'));
  [memberRoleId, viewerRoleId, stewardRoleId, advisorRoleId] = await Promise.all([
    getRoleId(workspace.id, 'member'),
    getRoleId(workspace.id, 'viewer'),
    seedRole(workspace.id, 'Steward', { canManageWorkspace: true }),
    seedRole(workspace.id, 'Advisor', { canComment: true }),
  ]);
  folderId = await seedFolder(workspace.id);
  innerFolderId = await seedFolder(workspace.id, folderId);
  [folderThread, innerThread, rootThread] = await Promise.all([
    seedThread(workspace.id, owner.id, folderId),
    seedThread(workspace.id, owner.id, innerFolderId),
    seedThread(workspace.id, owner.id),
    seedMember(workspace.id, member.id, 'member'),
    seedMember(workspace.id, guest.id, 'member'),
    seedMemberWithRole(workspace.id, steward.id, stewardRoleId),
  ]);
  [ownerClient, memberClient, guestClient, stewardClient] = await Promise.all([
    getUserClient(owner),
    getUserClient(member),
    getUserClient(guest),
    getUserClient(steward),
  ]);
});

beforeEach(async () => {
  await setWorkspaceVisibility(workspace.id, 'restricted');
});

afterEach(async () => {
  await clearVisibility(workspace.id);
});

afterAll(async () => {
  await deleteAccounts(steward, guest, member, owner);
});

describe('visible threads and folders', () => {
  describe('GIVEN an open workspace with a restriction kept from before', () => {
    beforeEach(async () => {
      await seedVisibility(workspace.id, { roleId: memberRoleId, mode: 'only' });
      await setWorkspaceVisibility(workspace.id, 'open');
    });

    describe('WHEN a member with the limited role reads the tree', () => {
      let visibleIds: string[];

      beforeEach(async () => {
        visibleIds = await readVisibleItemIds(memberClient, workspace.id);
      });

      test('THEN everything is there', () => {
        expect(visibleIds).toEqual(wholeTree());
      });
    });

    describe('WHEN the workspace is restricted again and the member reads the tree', () => {
      let visibleIds: string[];

      beforeEach(async () => {
        await setWorkspaceVisibility(workspace.id, 'restricted');
        visibleIds = await readVisibleItemIds(memberClient, workspace.id);
      });

      test('THEN the kept restriction is back', () => {
        expect(visibleIds).toEqual([]);
      });
    });
  });

  describe('GIVEN a restricted workspace where nobody is limited', () => {
    describe('WHEN a member reads the tree', () => {
      let visibleIds: string[];

      beforeEach(async () => {
        visibleIds = await readVisibleItemIds(memberClient, workspace.id);
      });

      test('THEN everything is there', () => {
        expect(visibleIds).toEqual(wholeTree());
      });
    });

    describe('WHEN a viewer and a person with a custom role read the tree', () => {
      let visibleIds: string[][];

      beforeEach(async () => {
        await Promise.all([
          setMemberRole(workspace.id, member.id, viewerRoleId),
          setMemberRole(workspace.id, guest.id, advisorRoleId),
        ]);
        visibleIds = await Promise.all(
          [memberClient, guestClient].map((client) => readVisibleItemIds(client, workspace.id)),
        );
      });

      afterEach(async () => {
        await Promise.all([member, guest].map((account) => setMemberRole(workspace.id, account.id, memberRoleId)));
      });

      test('THEN everything is there for both', () => {
        expect(visibleIds).toEqual([wholeTree(), wholeTree()]);
      });
    });
  });

  describe('GIVEN a role that sees everything except a folder', () => {
    beforeEach(async () => {
      await seedVisibility(workspace.id, { roleId: memberRoleId, mode: 'except', folderIds: [folderId] });
    });

    describe('WHEN a member reads the tree', () => {
      let visibleIds: string[];

      beforeEach(async () => {
        visibleIds = await readVisibleItemIds(memberClient, workspace.id);
      });

      test('THEN the folder is gone with both levels inside it', () => {
        expect(visibleIds).toEqual([rootThread.id]);
      });
    });

    describe('WHEN a thread is added to the inner folder later', () => {
      let laterThread: IIntegrationThread;
      let visibleIds: string[];

      beforeEach(async () => {
        laterThread = await seedThread(workspace.id, owner.id, innerFolderId);
        visibleIds = await readVisibleItemIds(memberClient, workspace.id);
      });

      afterEach(async () => {
        await ownerClient.from('threads').delete().eq('id', laterThread.id);
      });

      test('THEN it is hidden as well', () => {
        expect(visibleIds).toEqual([rootThread.id]);
      });
    });

    describe('WHEN the owner reads the tree', () => {
      let visibleIds: string[];

      beforeEach(async () => {
        visibleIds = await readVisibleItemIds(ownerClient, workspace.id);
      });

      test('THEN everything is there', () => {
        expect(visibleIds).toEqual(wholeTree());
      });
    });

    describe('WHEN a visitor without a session reads the tree', () => {
      let visibleIds: string[];

      beforeEach(async () => {
        visibleIds = await readVisibleItemIds(createAnonClient(), workspace.id);
      });

      test('THEN nothing comes back', () => {
        expect(visibleIds).toEqual([]);
      });
    });
  });

  describe('GIVEN a role that sees only an inner folder', () => {
    beforeEach(async () => {
      await seedVisibility(workspace.id, { roleId: memberRoleId, mode: 'only', folderIds: [innerFolderId] });
    });

    describe('WHEN a member reads the tree', () => {
      let visibleIds: string[];

      beforeEach(async () => {
        visibleIds = await readVisibleItemIds(memberClient, workspace.id);
      });

      test('THEN only that folder and its content are there', () => {
        expect(visibleIds).toEqual([innerFolderId, innerThread.id].sort());
      });
    });
  });

  describe('GIVEN a role that sees only one thread of a folder', () => {
    beforeEach(async () => {
      await seedVisibility(workspace.id, { roleId: memberRoleId, mode: 'only', threadIds: [innerThread.id] });
    });

    describe('WHEN a member reads the tree', () => {
      let visibleIds: string[];

      beforeEach(async () => {
        visibleIds = await readVisibleItemIds(memberClient, workspace.id);
      });

      test('THEN the thread is there without its folders', () => {
        expect(visibleIds).toEqual([innerThread.id]);
      });
    });
  });

  describe('GIVEN a person with their own visibility on top of a limited role', () => {
    beforeEach(async () => {
      await seedVisibility(workspace.id, { roleId: memberRoleId, mode: 'except', folderIds: [folderId] });
      await seedVisibility(workspace.id, { userId: guest.id, mode: 'only', threadIds: [innerThread.id] });
    });

    describe('WHEN they read the tree', () => {
      let visibleIds: string[];

      beforeEach(async () => {
        visibleIds = await readVisibleItemIds(guestClient, workspace.id);
      });

      test('THEN their own visibility replaces the one of the role', () => {
        expect(visibleIds).toEqual([innerThread.id]);
      });
    });

    describe('WHEN another person with the same role reads the tree', () => {
      let visibleIds: string[];

      beforeEach(async () => {
        visibleIds = await readVisibleItemIds(memberClient, workspace.id);
      });

      test('THEN they still follow the role', () => {
        expect(visibleIds).toEqual([rootThread.id]);
      });
    });

    describe('WHEN their role changes', () => {
      let visibleIds: string[];

      beforeEach(async () => {
        await setMemberRole(workspace.id, guest.id, viewerRoleId);
        visibleIds = await readVisibleItemIds(guestClient, workspace.id);
      });

      afterEach(async () => {
        await setMemberRole(workspace.id, guest.id, memberRoleId);
      });

      test('THEN their own visibility stays', () => {
        expect(visibleIds).toEqual([innerThread.id]);
      });
    });
  });

  describe('GIVEN a person whose own visibility is wider than the one of their role', () => {
    beforeEach(async () => {
      await seedVisibility(workspace.id, { roleId: memberRoleId, mode: 'only' });
      await seedVisibility(workspace.id, { userId: guest.id, mode: 'except', folderIds: [innerFolderId] });
    });

    describe('WHEN they read the tree', () => {
      let visibleIds: string[];

      beforeEach(async () => {
        visibleIds = await readVisibleItemIds(guestClient, workspace.id);
      });

      test('THEN only what was chosen for them is hidden', () => {
        expect(visibleIds).toEqual([folderId, folderThread.id, rootThread.id].sort());
      });
    });
  });

  describe('GIVEN a limited person who gets the ownership of a workspace', () => {
    let handedOver: IIntegrationWorkspace;
    let handedOverThread: IIntegrationThread;

    beforeEach(async () => {
      handedOver = await seedWorkspace(owner.id, uniqueLabel('visibility-handover'));
      await seedMember(handedOver.id, guest.id, 'member');
      handedOverThread = await seedThread(handedOver.id, owner.id);
      await setWorkspaceVisibility(handedOver.id, 'restricted');
      await seedVisibility(handedOver.id, { roleId: await getRoleId(handedOver.id, 'member'), mode: 'only' });
      await ownerClient.rpc('transfer_workspace_ownership', {
        p_workspace_id: handedOver.id,
        p_new_owner_id: guest.id,
      });
    });

    describe('WHEN both owners read the tree', () => {
      let previousOwnerIds: string[];
      let newOwnerIds: string[];

      beforeEach(async () => {
        [previousOwnerIds, newOwnerIds] = await Promise.all([
          readVisibleItemIds(ownerClient, handedOver.id),
          readVisibleItemIds(guestClient, handedOver.id),
        ]);
      });

      test('THEN the new one sees everything and the previous one what a member sees', () => {
        expect(newOwnerIds).toEqual([handedOverThread.id]);
        expect(previousOwnerIds).toEqual([]);
      });
    });
  });

  describe('GIVEN restrictions kept for a person who manages the workspace now', () => {
    beforeEach(async () => {
      await seedVisibility(workspace.id, { roleId: stewardRoleId, mode: 'only' });
      await seedVisibility(workspace.id, { userId: steward.id, mode: 'only' });
    });

    describe('WHEN they read the tree', () => {
      let visibleIds: string[];

      beforeEach(async () => {
        visibleIds = await readVisibleItemIds(stewardClient, workspace.id);
      });

      test('THEN they see everything', () => {
        expect(visibleIds).toEqual(wholeTree());
      });
    });
  });
});

describe('hidden canvas', () => {
  describe('GIVEN a discussion in a thread that is hidden from a role', () => {
    let nodeId: string;

    beforeEach(async () => {
      nodeId = await seedNode(folderThread.id, owner.id, { label: 'Salary review' });
      await Promise.all([
        seedEdge(folderThread.id, folderThread.questionNodeId, nodeId, owner.id),
        seedNodeComment(nodeId, owner.id, 'Not for everyone'),
        ownerClient
          .from('canvas_comments')
          .insert({ thread_id: folderThread.id, author_id: owner.id, text: 'Not for everyone' }),
        seedVisibility(workspace.id, { roleId: memberRoleId, mode: 'except', threadIds: [folderThread.id] }),
      ]);
    });

    afterEach(async () => {
      await ownerClient.from('canvas_nodes').delete().eq('id', nodeId);
      await ownerClient.from('canvas_comments').delete().eq('thread_id', folderThread.id);
    });

    describe('WHEN a member opens the thread by its id', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await memberClient.from('threads').select('id, name').eq('id', folderThread.id).maybeSingle();
      });

      test('THEN it looks like a thread that does not exist', () => {
        expect(response.error).toBeNull();
        expect(response.data).toBeNull();
      });
    });

    describe('WHEN a member reads the nodes, the connections and the comments', () => {
      let responses: IIntegrationResponse<unknown[]>[];

      beforeEach(async () => {
        responses = await Promise.all([
          memberClient.from('canvas_nodes').select('id, label').eq('thread_id', folderThread.id),
          memberClient.from('canvas_edges').select('id').eq('thread_id', folderThread.id),
          memberClient.from('node_comments').select('id, text').eq('node_id', nodeId),
          memberClient.from('canvas_comments').select('id, text').eq('thread_id', folderThread.id),
        ]);
      });

      test('THEN nothing comes back', () => {
        expect(responses.map((response) => response.error)).toEqual([null, null, null, null]);
        expect(responses.map((response) => response.data)).toEqual([[], [], [], []]);
      });
    });

    describe('WHEN a member searches all nodes by the text', () => {
      let response: IIntegrationResponse<unknown[]>;

      beforeEach(async () => {
        response = await memberClient.from('canvas_nodes').select('id').ilike('label', '%Salary%');
      });

      test('THEN the hidden node is not found', () => {
        expect(response.data).toEqual([]);
      });
    });

    describe('WHEN the owner reads the nodes', () => {
      let response: IIntegrationResponse<{ id: string }[]>;

      beforeEach(async () => {
        response = await ownerClient.from('canvas_nodes').select('id').eq('thread_id', folderThread.id);
      });

      test('THEN the discussion is there', () => {
        expect(response.data!.map((row) => row.id)).toContain(nodeId);
      });
    });
  });

  describe('GIVEN a reference on a visible thread to a node of a hidden one', () => {
    let sourceId: string;
    let referenceId: string;

    beforeEach(async () => {
      sourceId = await seedNode(folderThread.id, owner.id, { label: 'Salary review' });
      referenceId = await seedNode(rootThread.id, owner.id, {
        type: 'reference-node',
        label: 'Salary review',
        sourceNodeId: sourceId,
      });
      await seedVisibility(workspace.id, { roleId: memberRoleId, mode: 'except', threadIds: [folderThread.id] });
    });

    afterEach(async () => {
      await ownerClient.from('canvas_nodes').delete().eq('id', sourceId);
    });

    describe('WHEN a member reads the reference and its source', () => {
      let reference: IIntegrationResponse;
      let source: IIntegrationResponse<unknown[]>;

      beforeEach(async () => {
        [reference, source] = await Promise.all([
          memberClient.from('canvas_nodes').select('id, label, rich_label').eq('id', referenceId).single(),
          memberClient.from('canvas_nodes').select('id, label, threads!inner(name)').eq('id', sourceId),
        ]);
      });

      test('THEN neither the text nor the thread name is there', () => {
        expect(reference.data).toEqual({ id: referenceId, label: '', rich_label: null });
        expect(source.data).toEqual([]);
      });
    });

    describe('WHEN the hidden node is rewritten and a member asks for the quotes of the visible thread', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        await ownerClient
          .from('canvas_nodes')
          .update({ label: RICH_LABEL_TEXT, rich_label: RICH_LABEL_DOCUMENT })
          .eq('id', sourceId);
        response = await memberClient.rpc('get_reference_quotes', { p_thread_id: rootThread.id });
      });

      test('THEN its present text comes with the formatting and nothing says where it is from', () => {
        expect(response.error).toBeNull();
        expect(response.data).toEqual([
          { source_node_id: sourceId, label: RICH_LABEL_TEXT, rich_label: RICH_LABEL_DOCUMENT },
        ]);
      });
    });
  });

  describe('GIVEN a reference on a hidden thread', () => {
    let sourceId: string;

    beforeEach(async () => {
      sourceId = await seedNode(rootThread.id, owner.id, { label: 'Release plan' });
      await seedNode(folderThread.id, owner.id, { type: 'reference-node', sourceNodeId: sourceId });
      await seedVisibility(workspace.id, { roleId: memberRoleId, mode: 'except', threadIds: [folderThread.id] });
    });

    afterEach(async () => {
      await ownerClient.from('canvas_nodes').delete().eq('id', sourceId);
    });

    describe('WHEN a member asks for the quotes of that thread', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await memberClient.rpc('get_reference_quotes', { p_thread_id: folderThread.id });
      });

      test('THEN nothing comes back', () => {
        expect(response.error).toBeNull();
        expect(response.data).toEqual([]);
      });
    });
  });
});

describe('visibility tables', () => {
  describe('GIVEN a member and a visitor without a session', () => {
    describe('WHEN they read the restrictions around the rpc', () => {
      let responses: IIntegrationResponse[];

      beforeEach(async () => {
        responses = await Promise.all(
          [memberClient, createAnonClient()].flatMap((client) => [
            client.from('visibility_rules').select('id'),
            client.from('visibility_rule_items').select('item_id'),
          ]),
        );
      });

      test('THEN the table privilege is missing', () => {
        expect(responses.map((response) => response.error?.code)).toEqual(['42501', '42501', '42501', '42501']);
      });
    });
  });
});
