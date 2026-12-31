import type { SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';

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
  readMemberRole,
  readVisibilityRule,
  readWorkspaceVisibility,
  removeMember,
  rolePermissionParams,
  seedAccount,
  seedFolder,
  seedMemberWithRole,
  seedRole,
  seedThread,
  seedVisibility,
  seedWorkspace,
  setMemberRole,
  setWorkspaceVisibility,
  uniqueEmail,
  uniqueLabel,
} from '../../utils';

let owner: IIntegrationAccount;
let steward: IIntegrationAccount;
let member: IIntegrationAccount;
let outsider: IIntegrationAccount;
let ownerClient: SupabaseClient;
let stewardClient: SupabaseClient;
let memberClient: SupabaseClient;
let outsiderClient: SupabaseClient;
let workspace: IIntegrationWorkspace;
let ownerRoleId: string;
let memberRoleId: string;
let stewardRoleId: string;
let folderId: string;
let thread: IIntegrationThread;

beforeAll(async () => {
  [owner, steward, member, outsider] = await Promise.all([
    seedAccount('owner'),
    seedAccount('steward'),
    seedAccount('member'),
    seedAccount('outsider'),
  ]);
  workspace = await seedWorkspace(owner.id, uniqueLabel('visibility-rules'));
  [ownerRoleId, memberRoleId, stewardRoleId, folderId, thread] = await Promise.all([
    getRoleId(workspace.id, 'owner'),
    getRoleId(workspace.id, 'member'),
    seedRole(workspace.id, 'Steward', {
      canEditCanvas: true,
      canComment: true,
      canManageStructure: true,
      canManageMembers: true,
      canManageRoles: true,
    }),
    seedFolder(workspace.id),
    seedThread(workspace.id, owner.id),
  ]);
  await seedMemberWithRole(workspace.id, steward.id, stewardRoleId);
  [ownerClient, stewardClient, memberClient, outsiderClient] = await Promise.all([
    getUserClient(owner),
    getUserClient(steward),
    getUserClient(member),
    getUserClient(outsider),
  ]);
});

beforeEach(async () => {
  await clearVisibility(workspace.id);
  await setWorkspaceVisibility(workspace.id, 'restricted');
  await removeMember(workspace.id, member.id);
  await seedMemberWithRole(workspace.id, member.id, memberRoleId);
});

afterAll(async () => {
  await deleteAccounts(outsider, member, steward, owner);
});

describe('workspaces.visibility', () => {
  describe('GIVEN a workspace that was just created', () => {
    let fresh: IIntegrationWorkspace;

    beforeEach(async () => {
      fresh = await seedWorkspace(owner.id, uniqueLabel('visibility-fresh'));
      await seedMemberWithRole(fresh.id, member.id, await getRoleId(fresh.id, 'member'));
    });

    describe('WHEN nobody has changed it', () => {
      test('THEN it is open', async () => {
        await expect(readWorkspaceVisibility(fresh.id)).resolves.toBe('open');
      });
    });

    describe('WHEN the owner restricts it', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await ownerClient.from('workspaces').update({ visibility: 'restricted' }).eq('id', fresh.id);
      });

      test('THEN it is restricted', async () => {
        expect(response.error).toBeNull();
        await expect(readWorkspaceVisibility(fresh.id)).resolves.toBe('restricted');
      });
    });

    describe('WHEN a member without workspace management restricts it', () => {
      beforeEach(async () => {
        await memberClient.from('workspaces').update({ visibility: 'restricted' }).eq('id', fresh.id);
      });

      test('THEN it stays open', async () => {
        await expect(readWorkspaceVisibility(fresh.id)).resolves.toBe('open');
      });
    });

    describe('WHEN the owner saves an unknown value', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await ownerClient.from('workspaces').update({ visibility: 'secret' }).eq('id', fresh.id);
      });

      test('THEN the value is refused', async () => {
        expect(response.error?.code).toBe('23514');
        await expect(readWorkspaceVisibility(fresh.id)).resolves.toBe('open');
      });
    });
  });
});

describe('set_role_visibility', () => {
  describe('GIVEN the owner', () => {
    describe('WHEN they limit a role to a folder and a thread', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await ownerClient.rpc('set_role_visibility', {
          p_role_id: memberRoleId,
          p_mode: 'only',
          p_previous_item_ids: [],
          p_item_ids: [folderId, thread.id],
        });
      });

      test('THEN both items are kept for the role', async () => {
        expect(response.error).toBeNull();
        await expect(readVisibilityRule({ roleId: memberRoleId })).resolves.toEqual({
          mode: 'only',
          itemIds: [folderId, thread.id].sort(),
        });
      });
    });

    describe('WHEN they switch the role from chosen items to everything except some', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        await seedVisibility(workspace.id, { roleId: memberRoleId, mode: 'only', folderIds: [folderId] });
        response = await ownerClient.rpc('set_role_visibility', {
          p_role_id: memberRoleId,
          p_mode: 'except',
          p_previous_item_ids: null,
          p_item_ids: [thread.id],
        });
      });

      test('THEN the new choice replaces the old one', async () => {
        expect(response.error).toBeNull();
        await expect(readVisibilityRule({ roleId: memberRoleId })).resolves.toEqual({
          mode: 'except',
          itemIds: [thread.id],
        });
      });
    });

    describe('WHEN they save a choice that they opened before the role got one more thread', () => {
      let response: IIntegrationResponse<string[]>;
      let addedThread: IIntegrationThread;

      beforeEach(async () => {
        addedThread = await seedThread(workspace.id, owner.id);
        await seedVisibility(workspace.id, {
          roleId: memberRoleId,
          mode: 'only',
          folderIds: [folderId],
          threadIds: [addedThread.id],
        });
        response = await ownerClient.rpc('set_role_visibility', {
          p_role_id: memberRoleId,
          p_mode: 'only',
          p_previous_item_ids: [folderId],
          p_item_ids: [thread.id],
        });
      });

      test('THEN their change is saved and the new thread stays chosen', async () => {
        expect(response.error).toBeNull();
        expect([...response.data!].sort()).toEqual([thread.id, addedThread.id].sort());
        await expect(readVisibilityRule({ roleId: memberRoleId })).resolves.toEqual({
          mode: 'only',
          itemIds: [thread.id, addedThread.id].sort(),
        });
      });
    });

    describe('WHEN they save a choice that they opened before the role lost a folder', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        await seedVisibility(workspace.id, { roleId: memberRoleId, mode: 'only' });
        response = await ownerClient.rpc('set_role_visibility', {
          p_role_id: memberRoleId,
          p_mode: 'only',
          p_previous_item_ids: [folderId],
          p_item_ids: [folderId, thread.id],
        });
      });

      test('THEN their change is saved and the folder does not come back', async () => {
        expect(response.error).toBeNull();
        await expect(readVisibilityRule({ roleId: memberRoleId })).resolves.toEqual({
          mode: 'only',
          itemIds: [thread.id],
        });
      });
    });

    describe('WHEN they start a new list for a role that somebody has limited meanwhile', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        await seedVisibility(workspace.id, { roleId: memberRoleId, mode: 'only', folderIds: [folderId] });
        response = await ownerClient.rpc('set_role_visibility', {
          p_role_id: memberRoleId,
          p_mode: 'only',
          p_previous_item_ids: null,
          p_item_ids: [thread.id],
        });
      });

      test('THEN only the new list counts', async () => {
        expect(response.error).toBeNull();
        await expect(readVisibilityRule({ roleId: memberRoleId })).resolves.toEqual({
          mode: 'only',
          itemIds: [thread.id],
        });
      });
    });

    describe('WHEN the choice holds a thread of another workspace', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        const foreign = await seedWorkspace(owner.id, uniqueLabel('visibility-foreign'));
        const foreignThread = await seedThread(foreign.id, owner.id);
        response = await ownerClient.rpc('set_role_visibility', {
          p_role_id: memberRoleId,
          p_mode: 'only',
          p_previous_item_ids: [],
          p_item_ids: [thread.id, foreignThread.id],
        });
      });

      test('THEN only the thread of this workspace is kept', async () => {
        expect(response.error).toBeNull();
        await expect(readVisibilityRule({ roleId: memberRoleId })).resolves.toEqual({
          mode: 'only',
          itemIds: [thread.id],
        });
      });
    });

    describe('WHEN they save an unknown choice', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await ownerClient.rpc('set_role_visibility', {
          p_role_id: memberRoleId,
          p_mode: 'nothing',
          p_previous_item_ids: [],
          p_item_ids: [],
        });
      });

      test('THEN it is refused', async () => {
        expect(response.error?.code).toBe('23514');
        await expect(readVisibilityRule({ roleId: memberRoleId })).resolves.toBeNull();
      });
    });

    describe('WHEN they limit a role that manages the workspace', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await ownerClient.rpc('set_role_visibility', {
          p_role_id: ownerRoleId,
          p_mode: 'only',
          p_previous_item_ids: [],
          p_item_ids: [],
        });
      });

      test('THEN it is refused', async () => {
        expect(response.error?.code).toBe('22023');
        await expect(readVisibilityRule({ roleId: ownerRoleId })).resolves.toBeNull();
      });
    });
  });

  describe('GIVEN a person who manages members and roles but not the workspace', () => {
    describe('WHEN they widen their own role', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        await seedVisibility(workspace.id, { roleId: stewardRoleId, mode: 'only' });
        response = await stewardClient.rpc('set_role_visibility', {
          p_role_id: stewardRoleId,
          p_mode: 'except',
          p_previous_item_ids: [],
          p_item_ids: [],
        });
      });

      test('THEN it is denied', async () => {
        expect(response.error?.code).toBe('42501');
        await expect(readVisibilityRule({ roleId: stewardRoleId })).resolves.toEqual({ mode: 'only', itemIds: [] });
      });
    });
  });

  describe('GIVEN a signed-in outsider', () => {
    describe('WHEN they limit a role', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await outsiderClient.rpc('set_role_visibility', {
          p_role_id: memberRoleId,
          p_mode: 'only',
          p_previous_item_ids: [],
          p_item_ids: [],
        });
      });

      test('THEN the role does not exist for them', () => {
        expect(response.error?.code).toBe('P0002');
      });
    });
  });
});

describe('set_member_visibility', () => {
  describe('GIVEN the owner', () => {
    describe('WHEN they give a person their own visibility', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await ownerClient.rpc('set_member_visibility', {
          p_workspace_id: workspace.id,
          p_user_id: member.id,
          p_mode: 'only',
          p_previous_item_ids: [],
          p_item_ids: [thread.id],
        });
      });

      test('THEN it is kept for that person', async () => {
        expect(response.error).toBeNull();
        await expect(readVisibilityRule({ userId: member.id })).resolves.toEqual({
          mode: 'only',
          itemIds: [thread.id],
        });
      });
    });

    describe('WHEN they give a person their own visibility from what the role saw before it got one more thread', () => {
      let response: IIntegrationResponse;
      let addedThread: IIntegrationThread;

      beforeEach(async () => {
        addedThread = await seedThread(workspace.id, owner.id);
        await seedVisibility(workspace.id, {
          roleId: memberRoleId,
          mode: 'only',
          folderIds: [folderId],
          threadIds: [addedThread.id],
        });
        response = await ownerClient.rpc('set_member_visibility', {
          p_workspace_id: workspace.id,
          p_user_id: member.id,
          p_mode: 'only',
          p_previous_item_ids: [folderId],
          p_item_ids: [folderId, thread.id],
        });
      });

      test('THEN the person keeps the new thread and the role stays as it was', async () => {
        expect(response.error).toBeNull();
        await expect(readVisibilityRule({ userId: member.id })).resolves.toEqual({
          mode: 'only',
          itemIds: [folderId, thread.id, addedThread.id].sort(),
        });
        await expect(readVisibilityRule({ roleId: memberRoleId })).resolves.toEqual({
          mode: 'only',
          itemIds: [folderId, addedThread.id].sort(),
        });
      });
    });

    describe('WHEN they change the own visibility of a person whose list has grown meanwhile', () => {
      let response: IIntegrationResponse;
      let addedThread: IIntegrationThread;

      beforeEach(async () => {
        addedThread = await seedThread(workspace.id, owner.id);
        await seedVisibility(workspace.id, { roleId: memberRoleId, mode: 'only', folderIds: [folderId] });
        await seedVisibility(workspace.id, { userId: member.id, mode: 'only', threadIds: [addedThread.id] });
        response = await ownerClient.rpc('set_member_visibility', {
          p_workspace_id: workspace.id,
          p_user_id: member.id,
          p_mode: 'only',
          p_previous_item_ids: [],
          p_item_ids: [thread.id],
        });
      });

      test('THEN both changes are kept and the role adds nothing', async () => {
        expect(response.error).toBeNull();
        await expect(readVisibilityRule({ userId: member.id })).resolves.toEqual({
          mode: 'only',
          itemIds: [thread.id, addedThread.id].sort(),
        });
      });
    });

    describe('WHEN they change the own visibility of a person whom somebody has returned to the role meanwhile', () => {
      let response: IIntegrationResponse;
      let hiddenThread: IIntegrationThread;

      beforeEach(async () => {
        hiddenThread = await seedThread(workspace.id, owner.id);
        await seedVisibility(workspace.id, { roleId: memberRoleId, mode: 'except', folderIds: [folderId] });
        response = await ownerClient.rpc('set_member_visibility', {
          p_workspace_id: workspace.id,
          p_user_id: member.id,
          p_mode: 'except',
          p_previous_item_ids: [hiddenThread.id],
          p_item_ids: [hiddenThread.id, thread.id],
        });
      });

      test('THEN everything they chose stays hidden next to what the role hides', async () => {
        expect(response.error).toBeNull();
        await expect(readVisibilityRule({ userId: member.id })).resolves.toEqual({
          mode: 'except',
          itemIds: [folderId, hiddenThread.id, thread.id].sort(),
        });
      });
    });

    describe('WHEN the person is not in the workspace', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await ownerClient.rpc('set_member_visibility', {
          p_workspace_id: workspace.id,
          p_user_id: outsider.id,
          p_mode: 'only',
          p_previous_item_ids: [],
          p_item_ids: [],
        });
      });

      test('THEN no such member is found', () => {
        expect(response.error?.code).toBe('P0002');
      });
    });

    describe('WHEN they limit themselves', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await ownerClient.rpc('set_member_visibility', {
          p_workspace_id: workspace.id,
          p_user_id: owner.id,
          p_mode: 'only',
          p_previous_item_ids: [],
          p_item_ids: [],
        });
      });

      test('THEN it is refused because they always see everything', () => {
        expect(response.error?.code).toBe('22023');
      });
    });
  });

  describe('GIVEN a person who manages members and roles but not the workspace', () => {
    describe('WHEN they give a person their own visibility', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await stewardClient.rpc('set_member_visibility', {
          p_workspace_id: workspace.id,
          p_user_id: member.id,
          p_mode: 'except',
          p_previous_item_ids: [],
          p_item_ids: [],
        });
      });

      test('THEN it is denied', async () => {
        expect(response.error?.code).toBe('42501');
        await expect(readVisibilityRule({ userId: member.id })).resolves.toBeNull();
      });
    });
  });
});

describe('reset_member_visibility', () => {
  describe('GIVEN a person with their own visibility', () => {
    beforeEach(async () => {
      await seedVisibility(workspace.id, { userId: member.id, mode: 'only', threadIds: [thread.id] });
    });

    describe('WHEN the owner resets it', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await ownerClient.rpc('reset_member_visibility', {
          p_workspace_id: workspace.id,
          p_user_id: member.id,
        });
      });

      test('THEN the person follows their role again', async () => {
        expect(response.error).toBeNull();
        await expect(readVisibilityRule({ userId: member.id })).resolves.toBeNull();
      });
    });

    describe('WHEN the person resets it themselves', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await memberClient.rpc('reset_member_visibility', {
          p_workspace_id: workspace.id,
          p_user_id: member.id,
        });
      });

      test('THEN it is denied and stays', async () => {
        expect(response.error?.code).toBe('42501');
        await expect(readVisibilityRule({ userId: member.id })).resolves.not.toBeNull();
      });
    });
  });
});

describe('get_visibility_rules', () => {
  describe('GIVEN a limited role and a person with their own visibility', () => {
    beforeEach(async () => {
      await seedVisibility(workspace.id, { roleId: memberRoleId, mode: 'except', folderIds: [folderId] });
      await seedVisibility(workspace.id, { userId: member.id, mode: 'only' });
    });

    describe('WHEN the owner reads the restrictions', () => {
      let response: IIntegrationResponse<unknown[]>;

      beforeEach(async () => {
        response = await ownerClient.rpc('get_visibility_rules', { p_workspace_id: workspace.id });
      });

      test('THEN both are listed with their items', () => {
        expect(response.error).toBeNull();
        expect(response.data).toHaveLength(2);
        expect(response.data).toEqual(
          expect.arrayContaining([
            { role_id: memberRoleId, user_id: null, mode: 'except', item_ids: [folderId] },
            { role_id: null, user_id: member.id, mode: 'only', item_ids: [] },
          ]),
        );
      });
    });

    describe('WHEN the limited person reads the restrictions', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await memberClient.rpc('get_visibility_rules', { p_workspace_id: workspace.id });
      });

      test('THEN it is denied', () => {
        expect(response.error?.code).toBe('42501');
      });
    });
  });
});

describe('kept restrictions', () => {
  describe('GIVEN a person with their own visibility', () => {
    beforeEach(async () => {
      await seedVisibility(workspace.id, { userId: member.id, mode: 'only' });
    });

    describe('WHEN they are removed from the workspace', () => {
      beforeEach(async () => {
        await removeMember(workspace.id, member.id);
      });

      test('THEN nothing is kept for their return', async () => {
        await expect(readVisibilityRule({ userId: member.id })).resolves.toBeNull();
      });
    });
  });

  describe('GIVEN a role that sees only one thread', () => {
    let chosenThread: IIntegrationThread;

    beforeEach(async () => {
      chosenThread = await seedThread(workspace.id, owner.id);
      await seedVisibility(workspace.id, { roleId: memberRoleId, mode: 'only', threadIds: [chosenThread.id] });
    });

    describe('WHEN the thread is deleted', () => {
      beforeEach(async () => {
        await ownerClient.from('threads').delete().eq('id', chosenThread.id);
      });

      test('THEN the role still sees only chosen items', async () => {
        await expect(readVisibilityRule({ roleId: memberRoleId })).resolves.toEqual({ mode: 'only', itemIds: [] });
      });
    });
  });
});

describe('create_workspace_role', () => {
  describe('GIVEN a limited Member role', () => {
    beforeEach(async () => {
      await seedVisibility(workspace.id, {
        roleId: memberRoleId,
        mode: 'only',
        folderIds: [folderId],
        threadIds: [thread.id],
      });
    });

    describe('WHEN the owner creates a role', () => {
      let response: IIntegrationResponse<string>;

      beforeEach(async () => {
        response = await ownerClient.rpc('create_workspace_role', {
          p_workspace_id: workspace.id,
          p_name: uniqueLabel('Advisor'),
          p_icon: null,
          ...rolePermissionParams({ canComment: true }),
        });
      });

      test('THEN it starts with the same visibility', async () => {
        expect(response.error).toBeNull();
        await expect(readVisibilityRule({ roleId: response.data! })).resolves.toEqual({
          mode: 'only',
          itemIds: [folderId, thread.id].sort(),
        });
      });
    });
  });

  describe('GIVEN a Member role that nobody limited', () => {
    describe('WHEN the owner creates a role', () => {
      let response: IIntegrationResponse<string>;

      beforeEach(async () => {
        response = await ownerClient.rpc('create_workspace_role', {
          p_workspace_id: workspace.id,
          p_name: uniqueLabel('Advisor'),
          p_icon: null,
          ...rolePermissionParams({ canComment: true }),
        });
      });

      test('THEN the new role sees everything too', async () => {
        expect(response.error).toBeNull();
        await expect(readVisibilityRule({ roleId: response.data! })).resolves.toBeNull();
      });
    });
  });
});

describe('giving a role', () => {
  describe('GIVEN a member manager who sees less than the Member role', () => {
    beforeEach(async () => {
      await seedVisibility(workspace.id, { roleId: stewardRoleId, mode: 'except', folderIds: [folderId] });
    });

    describe('WHEN they give a person the Member role', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        await setMemberRole(workspace.id, member.id, await getRoleId(workspace.id, 'viewer'));
        response = await stewardClient.rpc('set_member_role', {
          p_workspace_id: workspace.id,
          p_user_id: member.id,
          p_role_id: memberRoleId,
        });
      });

      test('THEN the role is given', async () => {
        expect(response.error).toBeNull();
        await expect(readMemberRole(workspace.id, member.id)).resolves.toBe(memberRoleId);
      });
    });

    describe('WHEN they invite a person with the Member role', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await stewardClient.rpc('create_workspace_invitation', {
          p_workspace_id: workspace.id,
          p_email: uniqueEmail('wider'),
          p_role_id: memberRoleId,
        });
      });

      test('THEN the invitation is created', () => {
        expect(response.error).toBeNull();
      });
    });

    describe('WHEN they delete a role whose people become members', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        const limitedRoleId = await seedRole(workspace.id, uniqueLabel('Limited'), { canComment: true });
        await seedVisibility(workspace.id, { roleId: limitedRoleId, mode: 'only' });
        await setMemberRole(workspace.id, member.id, limitedRoleId);
        response = await stewardClient.rpc('delete_workspace_role', { p_role_id: limitedRoleId });
      });

      test('THEN the role is gone and the person is a member', async () => {
        expect(response.error).toBeNull();
        await expect(readMemberRole(workspace.id, member.id)).resolves.toBe(memberRoleId);
      });
    });
  });
});
