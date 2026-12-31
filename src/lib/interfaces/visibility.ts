export type TWorkspaceVisibility = 'open' | 'restricted';

export type TVisibilityMode = 'except' | 'only';

export interface IVisibility {
  mode: TVisibilityMode;
  itemIds: string[];
}

export interface IVisibilityRule extends IVisibility {
  roleId: string | null;
  userId: string | null;
}

export interface IVisibilityRuleRow {
  role_id: string | null;
  user_id: string | null;
  mode: TVisibilityMode;
  item_ids: string[];
}
