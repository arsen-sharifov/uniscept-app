import { describe, expect, test, vi } from 'vitest';

import { getNextPosition } from '@api/client';
import { FAILED_NEXT_POSITION, nextPosition, primeSupabase } from '@mocks/supabase';

vi.mock('@/lib/supabase', () => import('@mocks/supabase'));

describe('getNextPosition', () => {
  describe('GIVEN a workspace with items at the root', () => {
    describe('WHEN the next position is read', () => {
      test('THEN the database answers for the whole root', async () => {
        const { client } = primeSupabase([], nextPosition(6));

        await expect(getNextPosition('ws-1')).resolves.toBe(6);
        expect(client.rpc).toHaveBeenCalledExactlyOnceWith('get_next_item_position', {
          p_workspace_id: 'ws-1',
          p_parent_folder_id: null,
        });
      });
    });
  });

  describe('GIVEN a folder with items', () => {
    describe('WHEN the next position is read', () => {
      test('THEN the database answers for that folder', async () => {
        const { client } = primeSupabase([], nextPosition(8));

        await expect(getNextPosition('ws-1', 'folder-1')).resolves.toBe(8);
        expect(client.rpc).toHaveBeenCalledExactlyOnceWith('get_next_item_position', {
          p_workspace_id: 'ws-1',
          p_parent_folder_id: 'folder-1',
        });
      });
    });
  });

  describe('GIVEN a failing read', () => {
    describe('WHEN the next position is read', () => {
      test('THEN the error propagates', async () => {
        primeSupabase([], FAILED_NEXT_POSITION);

        await expect(getNextPosition('ws-1')).rejects.toThrow('db down');
      });
    });
  });
});
