import { describe, expect, test, vi } from 'vitest';

import {
  getVisibilityRules,
  resetMemberVisibility,
  setMemberVisibility,
  setRoleVisibility,
  updateWorkspaceVisibility,
} from '@api/client';
import { visibilityRuleRow } from '@mocks/rows';
import { NO_ROW_ERROR, PERMISSION_DENIED_ERROR, primeSupabase } from '@mocks/supabase';

vi.mock('@/lib/supabase', () => import('@mocks/supabase'));

describe('updateWorkspaceVisibility', () => {
  describe('GIVEN a workspace the user manages', () => {
    describe('WHEN its visibility changes', () => {
      test('THEN only the visibility is written', async () => {
        const { client, queries } = primeSupabase([{ data: { id: 'ws-1' } }]);

        await updateWorkspaceVisibility('ws-1', 'restricted');

        expect(client.from).toHaveBeenCalledExactlyOnceWith('workspaces');
        expect(queries[0]!.update).toHaveBeenCalledExactlyOnceWith({ visibility: 'restricted' });
      });
    });
  });

  describe('GIVEN a workspace whose update reaches no row', () => {
    describe('WHEN its visibility changes', () => {
      test('THEN the missing row surfaces as an error', async () => {
        primeSupabase([{ error: NO_ROW_ERROR }]);

        await expect(updateWorkspaceVisibility('ws-1', 'open')).rejects.toEqual(NO_ROW_ERROR);
      });
    });
  });
});

describe('getVisibilityRules', () => {
  describe('GIVEN a rule stored for a role', () => {
    describe('WHEN the rules are fetched', () => {
      test('THEN the rules of that workspace are read and mapped', async () => {
        const { client } = primeSupabase([], { rpc: { get_visibility_rules: { data: [visibilityRuleRow()] } } });

        await expect(getVisibilityRules('ws-1')).resolves.toEqual([
          { roleId: 'role-1', userId: null, mode: 'only', itemIds: ['folder-1'] },
        ]);
        expect(client.rpc).toHaveBeenCalledExactlyOnceWith('get_visibility_rules', { p_workspace_id: 'ws-1' });
      });
    });
  });

  describe('GIVEN the rpc returns null data', () => {
    describe('WHEN the rules are fetched', () => {
      test('THEN an empty list is returned', async () => {
        primeSupabase([]);

        await expect(getVisibilityRules('ws-1')).resolves.toEqual([]);
      });
    });
  });

  describe('GIVEN a failing rpc', () => {
    describe('WHEN the rules are fetched', () => {
      test('THEN the error propagates', async () => {
        primeSupabase([], { rpc: { get_visibility_rules: { error: PERMISSION_DENIED_ERROR } } });

        await expect(getVisibilityRules('ws-1')).rejects.toEqual(PERMISSION_DENIED_ERROR);
      });
    });
  });
});

describe('setRoleVisibility', () => {
  describe('GIVEN a mode with chosen items', () => {
    describe('WHEN it is set for a role', () => {
      test('THEN the rpc receives the items and the ones they replace and answers with what it kept', async () => {
        const { client } = primeSupabase([], { rpc: { set_role_visibility: { data: ['folder-1', 'th-1', 'th-3'] } } });

        await expect(
          setRoleVisibility('role-1', { mode: 'except', itemIds: ['folder-1', 'th-1'] }, ['th-2']),
        ).resolves.toEqual(['folder-1', 'th-1', 'th-3']);

        expect(client.rpc).toHaveBeenCalledExactlyOnceWith('set_role_visibility', {
          p_role_id: 'role-1',
          p_mode: 'except',
          p_previous_item_ids: ['th-2'],
          p_item_ids: ['folder-1', 'th-1'],
        });
      });
    });
  });

  describe('GIVEN a failing rpc', () => {
    describe('WHEN a mode is set for a role', () => {
      test('THEN the error propagates', async () => {
        primeSupabase([], { rpc: { set_role_visibility: { error: PERMISSION_DENIED_ERROR } } });

        await expect(setRoleVisibility('role-1', { mode: 'only', itemIds: [] }, [])).rejects.toEqual(
          PERMISSION_DENIED_ERROR,
        );
      });
    });
  });
});

describe('setMemberVisibility', () => {
  describe('GIVEN a mode with chosen items', () => {
    describe('WHEN it is set for a person', () => {
      test('THEN the rpc receives the person and the replaced items and answers with what it kept', async () => {
        const { client } = primeSupabase([], { rpc: { set_member_visibility: { data: ['th-1', 'th-3'] } } });

        await expect(
          setMemberVisibility('ws-1', 'user-1', { mode: 'only', itemIds: ['th-1'] }, ['folder-1']),
        ).resolves.toEqual(['th-1', 'th-3']);

        expect(client.rpc).toHaveBeenCalledExactlyOnceWith('set_member_visibility', {
          p_workspace_id: 'ws-1',
          p_user_id: 'user-1',
          p_mode: 'only',
          p_previous_item_ids: ['folder-1'],
          p_item_ids: ['th-1'],
        });
      });
    });
  });

  describe('GIVEN a failing rpc', () => {
    describe('WHEN a mode is set for a person', () => {
      test('THEN the error propagates', async () => {
        primeSupabase([], { rpc: { set_member_visibility: { error: PERMISSION_DENIED_ERROR } } });

        await expect(setMemberVisibility('ws-1', 'user-1', { mode: 'only', itemIds: [] }, [])).rejects.toEqual(
          PERMISSION_DENIED_ERROR,
        );
      });
    });
  });
});

describe('resetMemberVisibility', () => {
  describe('GIVEN a person with their own visibility', () => {
    describe('WHEN it is reset', () => {
      test('THEN the rpc receives the workspace and the person', async () => {
        const { client } = primeSupabase([]);

        await resetMemberVisibility('ws-1', 'user-1');

        expect(client.rpc).toHaveBeenCalledExactlyOnceWith('reset_member_visibility', {
          p_workspace_id: 'ws-1',
          p_user_id: 'user-1',
        });
      });
    });
  });

  describe('GIVEN a failing rpc', () => {
    describe('WHEN the own visibility of a person is reset', () => {
      test('THEN the error propagates', async () => {
        primeSupabase([], { rpc: { reset_member_visibility: { error: PERMISSION_DENIED_ERROR } } });

        await expect(resetMemberVisibility('ws-1', 'user-1')).rejects.toEqual(PERMISSION_DENIED_ERROR);
      });
    });
  });
});
