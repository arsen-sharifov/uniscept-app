import type { IVisibility, IVisibilityRule, IVisibilityRuleRow, TWorkspaceVisibility } from '@interfaces';

import { createClient } from '@/lib/supabase';

import { toVisibilityRule } from './utils';

export const updateWorkspaceVisibility = async (
  workspaceId: string,
  visibility: TWorkspaceVisibility,
): Promise<void> => {
  const supabase = createClient();

  const { error } = await supabase
    .from('workspaces')
    .update({ visibility })
    .eq('id', workspaceId)
    .select('id')
    .single();

  if (error) throw error;
};

export const getVisibilityRules = async (workspaceId: string): Promise<IVisibilityRule[]> => {
  const supabase = createClient();

  const { data, error } = await supabase.rpc('get_visibility_rules', { p_workspace_id: workspaceId });

  if (error) throw error;

  return ((data ?? []) as IVisibilityRuleRow[]).map(toVisibilityRule);
};

export const setRoleVisibility = async (
  roleId: string,
  { mode, itemIds }: IVisibility,
  previousItemIds: string[] | null,
): Promise<string[]> => {
  const supabase = createClient();

  const { data, error } = await supabase.rpc('set_role_visibility', {
    p_role_id: roleId,
    p_mode: mode,
    p_previous_item_ids: previousItemIds,
    p_item_ids: itemIds,
  });

  if (error) throw error;

  return data as string[];
};

export const setMemberVisibility = async (
  workspaceId: string,
  userId: string,
  { mode, itemIds }: IVisibility,
  previousItemIds: string[] | null,
): Promise<string[]> => {
  const supabase = createClient();

  const { data, error } = await supabase.rpc('set_member_visibility', {
    p_workspace_id: workspaceId,
    p_user_id: userId,
    p_mode: mode,
    p_previous_item_ids: previousItemIds,
    p_item_ids: itemIds,
  });

  if (error) throw error;

  return data as string[];
};

export const resetMemberVisibility = async (workspaceId: string, userId: string): Promise<void> => {
  const supabase = createClient();

  const { error } = await supabase.rpc('reset_member_visibility', {
    p_workspace_id: workspaceId,
    p_user_id: userId,
  });

  if (error) throw error;
};
