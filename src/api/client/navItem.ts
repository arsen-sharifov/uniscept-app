import { createClient } from '@/lib/supabase';

export const placeNavItems = async (
  workspaceId: string,
  parentFolderId: string | null,
  movedIds: string[],
  itemIds: string[],
): Promise<void> => {
  const supabase = createClient();

  const { error } = await supabase.rpc('place_items', {
    p_workspace_id: workspaceId,
    p_parent_folder_id: parentFolderId,
    p_moved_ids: movedIds,
    p_item_ids: itemIds,
  });

  if (error) throw error;
};
