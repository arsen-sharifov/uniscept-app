import { createClient } from '@/lib/supabase';

export const getNextPosition = async (workspaceId: string, parentFolderId?: string): Promise<number> => {
  const supabase = createClient();

  const { data, error } = await supabase.rpc('get_next_item_position', {
    p_workspace_id: workspaceId,
    p_parent_folder_id: parentFolderId ?? null,
  });

  if (error) throw error;

  return data as number;
};
