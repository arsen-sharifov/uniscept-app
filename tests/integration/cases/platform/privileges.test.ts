import type { SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';

import { BACKDATED_TIMESTAMP, MISSING_ROW_ID } from '../../consts';
import type {
  IIntegrationAccount,
  IIntegrationResponse,
  IIntegrationThread,
  IIntegrationWorkspace,
} from '../../interfaces';
import {
  createAnonClient,
  deleteAccounts,
  getAdminClient,
  getRoleId,
  getUserClient,
  readPreferences,
  rolePermissionParams,
  seedAccount,
  seedNode,
  seedThread,
  seedWorkspace,
  uniqueLabel,
} from '../../utils';

let owner: IIntegrationAccount;
let stranger: IIntegrationAccount;
let ownerClient: SupabaseClient;
let strangerClient: SupabaseClient;
let anonClient: SupabaseClient;
let workspace: IIntegrationWorkspace;

beforeAll(async () => {
  [owner, stranger] = await Promise.all([seedAccount('privileges-owner'), seedAccount('privileges-stranger')]);
  workspace = await seedWorkspace(owner.id, uniqueLabel('privileges'));
  [ownerClient, strangerClient] = await Promise.all([getUserClient(owner), getUserClient(stranger)]);
  anonClient = createAnonClient();

  const { error } = await ownerClient.from('user_preferences').upsert({ user_id: owner.id, theme: 'eclipse' });

  if (error) throw new Error(`Could not seed the preferences of ${owner.id}: ${error.message}`);
});

afterAll(async () => {
  await deleteAccounts(stranger, owner);
});

describe('seed_workspace_roles', () => {
  describe('GIVEN an existing workspace', () => {
    describe('WHEN a visitor without a session seeds its roles', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await anonClient.rpc('seed_workspace_roles', { p_workspace_id: workspace.id });
      });

      test('THEN execution is denied', () => {
        expect(response.error?.code).toBe('42501');
        expect(response.error?.message).toMatch(/permission denied for function/);
      });
    });

    describe('WHEN a signed-in account seeds its roles', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await strangerClient.rpc('seed_workspace_roles', { p_workspace_id: workspace.id });
      });

      test('THEN execution is denied', () => {
        expect(response.error?.code).toBe('42501');
        expect(response.error?.message).toMatch(/permission denied for function/);
      });
    });
  });
});

describe('canvas_node_workspace_id', () => {
  describe('GIVEN a node of the workspace', () => {
    let nodeId: string;

    beforeEach(async () => {
      const thread = await seedThread(workspace.id, owner.id);
      nodeId = await seedNode(thread.id, owner.id);
    });

    describe('WHEN a visitor without a session resolves the workspace of the node', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await anonClient.rpc('canvas_node_workspace_id', { p_node_id: nodeId });
      });

      test('THEN execution is denied', () => {
        expect(response.error?.code).toBe('42501');
        expect(response.error?.message).toMatch(/permission denied for function/);
      });
    });

    describe('WHEN a signed-in account outside the workspace resolves the workspace of the node', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await strangerClient.rpc('canvas_node_workspace_id', { p_node_id: nodeId });
      });

      test('THEN execution is denied', () => {
        expect(response.error?.code).toBe('42501');
        expect(response.error?.message).toMatch(/permission denied for function/);
      });
    });
  });
});

describe('can_grant_permissions', () => {
  describe('GIVEN a signed-in account', () => {
    describe('WHEN it calls the grant ceiling helper', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await strangerClient.rpc('can_grant_permissions', {
          p_workspace_id: workspace.id,
          ...rolePermissionParams({
            canEditCanvas: true,
            canComment: true,
            canManageStructure: true,
            canManageMembers: true,
            canManageRoles: true,
            canManageWorkspace: true,
          }),
        });
      });

      test('THEN execution is denied', () => {
        expect(response.error?.code).toBe('42501');
        expect(response.error?.message).toMatch(/permission denied for function/);
      });
    });
  });
});

describe('can_grant_role', () => {
  describe('GIVEN a signed-in account and a role of the workspace', () => {
    let ownerRoleId: string;

    beforeEach(async () => {
      ownerRoleId = await getRoleId(workspace.id, 'owner');
    });

    describe('WHEN it calls the role ceiling helper', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await strangerClient.rpc('can_grant_role', { p_role_id: ownerRoleId });
      });

      test('THEN execution is denied', () => {
        expect(response.error?.code).toBe('42501');
        expect(response.error?.message).toMatch(/permission denied for function/);
      });
    });
  });
});

describe('visibility helpers', () => {
  describe('GIVEN a signed-in account', () => {
    describe('WHEN it calls the helpers behind the visibility checks', () => {
      let responses: IIntegrationResponse[];

      beforeEach(async () => {
        responses = await Promise.all([
          strangerClient.rpc('active_visibility_rule', { p_workspace_id: workspace.id, p_user_id: owner.id }),
          strangerClient.rpc('is_shown_by_rule', { p_rule_id: null, p_item_id: null, p_folder_id: null }),
          strangerClient.rpc('can_move_between', {
            p_workspace_id: workspace.id,
            p_from_folder_id: null,
            p_to_folder_id: null,
          }),
          strangerClient.rpc('can_edit_node_canvas', { p_node_id: MISSING_ROW_ID }),
          strangerClient.rpc('replace_visibility_rule_items', {
            p_rule_id: MISSING_ROW_ID,
            p_base: null,
            p_previous_item_ids: [],
            p_item_ids: [],
          }),
        ]);
      });

      test('THEN every execution is denied', () => {
        expect(responses.map((response) => response.error?.message)).toEqual(
          responses.map(() => expect.stringMatching(/permission denied for function/)),
        );
      });
    });
  });
});

describe('visibility rpcs', () => {
  describe('GIVEN a visitor without a session', () => {
    describe('WHEN they read and change what people see', () => {
      let responses: IIntegrationResponse[];

      beforeEach(async () => {
        const roleId = await getRoleId(workspace.id, 'member');
        const member = { p_workspace_id: workspace.id, p_user_id: owner.id };
        responses = await Promise.all([
          anonClient.rpc('get_visibility_rules', { p_workspace_id: workspace.id }),
          anonClient.rpc('get_reference_quotes', { p_thread_id: MISSING_ROW_ID }),
          anonClient.rpc('set_role_visibility', {
            p_role_id: roleId,
            p_mode: 'only',
            p_previous_item_ids: [],
            p_item_ids: [],
          }),
          anonClient.rpc('set_member_visibility', {
            ...member,
            p_mode: 'only',
            p_previous_item_ids: [],
            p_item_ids: [],
          }),
          anonClient.rpc('reset_member_visibility', member),
        ]);
      });

      test('THEN every execution is denied', () => {
        expect(responses.map((response) => response.error?.message)).toEqual(
          responses.map(() => expect.stringMatching(/permission denied for function/)),
        );
      });
    });
  });
});

describe('item order rpcs', () => {
  describe('GIVEN a visitor without a session', () => {
    describe('WHEN they place items and ask for the next place', () => {
      let responses: IIntegrationResponse[];

      beforeEach(async () => {
        const list = { p_workspace_id: workspace.id, p_parent_folder_id: null };
        responses = await Promise.all([
          anonClient.rpc('place_items', { ...list, p_moved_ids: [], p_item_ids: [] }),
          anonClient.rpc('get_next_item_position', list),
        ]);
      });

      test('THEN every execution is denied', () => {
        expect(responses.map((response) => response.error?.message)).toEqual(
          responses.map(() => expect.stringMatching(/permission denied for function/)),
        );
      });
    });
  });
});

describe('get_workspace_roles', () => {
  describe('GIVEN a visitor without a session', () => {
    describe('WHEN they call the rpc', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await anonClient.rpc('get_workspace_roles', { p_workspace_id: workspace.id });
      });

      test('THEN execution is denied', () => {
        expect(response.error?.code).toBe('42501');
        expect(response.error?.message).toMatch(/permission denied for function/);
      });
    });
  });
});

describe('get_my_owned_shared_workspaces', () => {
  describe('GIVEN a visitor without a session', () => {
    describe('WHEN they list owned shared workspaces', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await anonClient.rpc('get_my_owned_shared_workspaces');
      });

      test('THEN execution is denied', () => {
        expect(response.error?.code).toBe('42501');
        expect(response.error?.message).toMatch(/permission denied for function/);
      });
    });
  });

  describe('GIVEN the service role, which has no caller to check', () => {
    describe('WHEN it lists owned shared workspaces', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await getAdminClient().rpc('get_my_owned_shared_workspaces');
      });

      test('THEN execution is denied instead of answering for nobody', () => {
        expect(response.error?.code).toBe('42501');
        expect(response.error?.message).toMatch(/permission denied for function/);
      });
    });
  });
});

describe('workspaces', () => {
  describe('GIVEN a visitor without a session', () => {
    describe('WHEN they insert a workspace', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await anonClient.from('workspaces').insert({ name: 'anon', owner_id: owner.id });
      });

      test('THEN the table privilege is missing', () => {
        expect(response.error?.code).toBe('42501');
        expect(response.error?.message).toMatch(/permission denied for table/);
      });
    });
  });

  describe('GIVEN a signed-in account', () => {
    describe('WHEN it creates a workspace with a backdated creation time', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await strangerClient
          .from('workspaces')
          .insert({ name: uniqueLabel('backdated'), owner_id: stranger.id, created_at: BACKDATED_TIMESTAMP });
      });

      test('THEN the timestamp column is not insertable', () => {
        expect(response.error?.code).toBe('42501');
        expect(response.error?.message).toMatch(/permission denied for table/);
      });
    });
  });
});

describe('canvas_nodes', () => {
  describe('GIVEN a thread of the workspace', () => {
    let thread: IIntegrationThread;

    beforeEach(async () => {
      thread = await seedThread(workspace.id, owner.id);
    });

    describe('WHEN the owner adds a node with a backdated creation time', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await ownerClient
          .from('canvas_nodes')
          .insert({ thread_id: thread.id, type: 'canvas-node', label: '', created_at: BACKDATED_TIMESTAMP });
      });

      test('THEN the timestamp column is not insertable', () => {
        expect(response.error?.code).toBe('42501');
        expect(response.error?.message).toMatch(/permission denied for table/);
      });
    });
  });
});

describe('node_comments', () => {
  describe('GIVEN a node of the workspace', () => {
    let nodeId: string;

    beforeEach(async () => {
      const thread = await seedThread(workspace.id, owner.id);
      nodeId = await seedNode(thread.id, owner.id);
    });

    describe('WHEN the owner comments with a backdated creation time', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await ownerClient
          .from('node_comments')
          .insert({ node_id: nodeId, author_id: owner.id, text: 'backdated', created_at: BACKDATED_TIMESTAMP });
      });

      test('THEN the timestamp column is not insertable', () => {
        expect(response.error?.code).toBe('42501');
        expect(response.error?.message).toMatch(/permission denied for table/);
      });
    });
  });
});

describe('workspace_members', () => {
  describe('GIVEN a signed-in account outside the workspace', () => {
    describe('WHEN it inserts itself as a member', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await strangerClient.from('workspace_members').insert({
          workspace_id: workspace.id,
          user_id: stranger.id,
          role_id: await getRoleId(workspace.id, 'member'),
        });
      });

      test('THEN the table privilege is missing', () => {
        expect(response.error?.code).toBe('42501');
        expect(response.error?.message).toMatch(/permission denied for table/);
      });
    });
  });
});

describe('user_preferences', () => {
  describe('GIVEN an account with stored preferences', () => {
    describe('WHEN another account reads the table without a filter', () => {
      let response: IIntegrationResponse<{ user_id: string }[]>;

      beforeEach(async () => {
        response = await strangerClient.from('user_preferences').select('user_id');
      });

      test('THEN the foreign row is hidden', () => {
        expect(response.error).toBeNull();
        expect(response.data!.map((row) => row.user_id)).not.toContain(owner.id);
      });
    });

    describe('WHEN another account writes preferences in its name', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await strangerClient.from('user_preferences').insert({ user_id: owner.id, theme: 'aurora' });
      });

      test('THEN the insert is denied by row level security', () => {
        expect(response.error?.code).toBe('42501');
      });
    });

    describe('WHEN the account changes its own theme', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await ownerClient.from('user_preferences').update({ theme: 'tide' }).eq('user_id', owner.id);
      });

      test('THEN the new theme is persisted', async () => {
        expect(response.error).toBeNull();
        await expect(readPreferences(owner.id)).resolves.toEqual({ theme: 'tide' });
      });
    });
  });

  describe('GIVEN a visitor without a session', () => {
    describe('WHEN they write preferences in the name of an account', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await anonClient.from('user_preferences').insert({ user_id: stranger.id, theme: 'aurora' });
      });

      test('THEN the table privilege is missing', () => {
        expect(response.error?.code).toBe('42501');
        expect(response.error?.message).toMatch(/permission denied for table/);
      });
    });
  });
});
