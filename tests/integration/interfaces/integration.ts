export interface IIntegrationSupabaseEnv {
  url: string;
  anonKey: string;
  serviceRoleKey: string;
}

export interface IIntegrationError {
  code?: string;
  message?: string;
  status?: number;
}

export interface IIntegrationResponse<TData = unknown> {
  error: IIntegrationError | null;
  data: TData | null;
}

export interface IIntegrationAccount {
  id: string;
  email: string;
  password: string;
}

export interface IIntegrationWorkspace {
  id: string;
  name: string;
}

export interface IIntegrationThread {
  id: string;
  questionNodeId: string;
}

export interface IIntegrationWorkspaceRow {
  name: string;
  owner_id: string;
}

export interface IIntegrationFolderRow {
  workspace_id: string;
  parent_folder_id: string | null;
  name: string;
  position: number;
}

export interface IIntegrationThreadRow {
  workspace_id: string;
  folder_id: string | null;
  name: string;
}

export interface IIntegrationListItem {
  type: 'folder' | 'thread';
  name: string;
  position: number;
}

export interface IIntegrationRichLabelRow {
  label: string;
  rich_label: unknown;
}

export interface IIntegrationRichCommentRow {
  text: string;
  rich_text: unknown;
}

export interface IIntegrationNodeAuthorshipRow {
  thread_id: string;
  label: string;
  rich_label: unknown;
  created_by: string | null;
  created_at: string;
  edited_at: string | null;
  edited_by: string | null;
}

export interface IIntegrationCommentAuthorshipRow {
  node_id: string;
  text: string;
  author_id: string | null;
  created_at: string;
  edited_at: string | null;
}

export interface IIntegrationNodeRow {
  thread_id: string;
  type: string;
  label: string;
  status: string | null;
  is_answer: boolean;
  position_x: number;
  position_y: number;
  source_node_id: string | null;
  created_by: string | null;
}

export interface IIntegrationEdgeRow {
  source_node_id: string;
  target_node_id: string;
}

export interface IIntegrationEdgeKindRow {
  kind: string;
}

export interface IIntegrationNodeCommentRow {
  node_id: string;
  text: string;
}

export interface IIntegrationCommentReplyRow {
  text: string;
  parent_id: string | null;
  deleted_at: string | null;
  edited_at: string | null;
}

export interface IIntegrationInvitationRow {
  status: string;
  role_id: string;
}

export interface IIntegrationOnboardingRow {
  offer_answered: boolean;
  completed_guides: string[];
}

export interface IIntegrationPreferencesRow {
  theme: string;
}

export interface IIntegrationRoleFlags {
  canEditCanvas?: boolean;
  canComment?: boolean;
  canManageStructure?: boolean;
  canManageMembers?: boolean;
  canManageRoles?: boolean;
  canManageWorkspace?: boolean;
}

export interface IIntegrationVisibility {
  mode: 'except' | 'only';
  roleId?: string;
  userId?: string;
  folderIds?: string[];
  threadIds?: string[];
}

export interface IIntegrationVisibilityRow {
  mode: string;
  itemIds: string[];
}

export type TIntegrationWorkspaceVisibility = 'open' | 'restricted';

export type TIntegrationRoleKey = 'owner' | 'member' | 'viewer';

export type TIntegrationKeptTable = 'deleted_canvas_nodes' | 'deleted_node_comments';
