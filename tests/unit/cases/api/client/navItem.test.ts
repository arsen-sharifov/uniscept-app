import { describe, expect, test, vi } from 'vitest';

import { placeNavItems } from '@api/client';
import { PERMISSION_DENIED_ERROR, primeSupabase } from '@mocks/supabase';

vi.mock('@/lib/supabase', () => import('@mocks/supabase'));

describe('placeNavItems', () => {
  describe('GIVEN folders and threads in the order the user sees', () => {
    describe('WHEN they are placed into a folder', () => {
      test('THEN one call carries the folder, what moves and that order', async () => {
        const { client } = primeSupabase([]);

        await placeNavItems('ws-1', 'folder-1', ['th-2'], ['th-2', 'folder-2', 'th-1']);

        expect(client.rpc).toHaveBeenCalledExactlyOnceWith('place_items', {
          p_workspace_id: 'ws-1',
          p_parent_folder_id: 'folder-1',
          p_moved_ids: ['th-2'],
          p_item_ids: ['th-2', 'folder-2', 'th-1'],
        });
        expect(client.from).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN a call the database refuses', () => {
    describe('WHEN the items are placed', () => {
      test('THEN the refusal surfaces', async () => {
        primeSupabase([], { rpc: { place_items: { error: PERMISSION_DENIED_ERROR } } });

        await expect(placeNavItems('ws-1', null, ['th-1'], ['th-1'])).rejects.toEqual(PERMISSION_DENIED_ERROR);
      });
    });
  });
});
