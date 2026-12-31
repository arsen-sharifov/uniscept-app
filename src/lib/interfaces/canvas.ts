import type {
  Edge,
  EdgeMouseHandler,
  FitViewOptions,
  IsValidConnection,
  Node,
  NodeMouseHandler,
  OnConnect,
  OnMoveEnd,
  Position,
  Viewport,
  XYPosition,
} from '@xyflow/react';
import type { LucideIcon } from 'lucide-react';
import type { CSSProperties, MouseEvent, PointerEvent } from 'react';

import type { ISaveState } from './canvasSync';
import type { TTranslations } from './i18n';
import type { TDefaultZoom } from './preferences';
import type { TAvatarIcon } from './profile';
import type { IRichTextDocument, IRichTextValue } from './richText';
import type { INodeEditAccess, IWorkspaceAccess } from './workspace';

export enum ECanvasNodeType {
  Canvas = 'canvas-node',
  Reference = 'reference-node',
  Question = 'question-node',
}

export type TNodeStatus = 'valid' | 'invalid' | null;

export type TNodeVerdict = Exclude<TNodeStatus, null>;

export type TAnswerChange = TNodeVerdict | 'unmark';

export interface IPendingAnswerChange {
  nodeId: string;
  change: TAnswerChange;
}

export type TNodeBandTone = 'question' | 'reference' | 'answer' | 'valid' | 'invalid' | 'affected' | 'open';

export type THandleId = 'top' | 'right' | 'bottom' | 'left';

export type TFitPadding = NonNullable<FitViewOptions['padding']>;

export interface ICanvasFitOptions {
  padding?: TFitPadding;
  nodeIds?: readonly string[];
}

export interface IComment {
  id: string;
  text: string;
  richText?: IRichTextDocument;
  authorId?: string;
  createdAt: string;
  editedAt?: string;
  parentId?: string;
  deletedAt?: string;
}

export interface ICommentDiscussion {
  comment: IComment;
  replies: IComment[];
}

export interface ICommentReplyDraft {
  parentId: string;
  document?: IRichTextDocument;
}

export interface ICommentEditDraft {
  commentId: string;
  document?: IRichTextDocument;
}

export interface ICanvasAuthor {
  name: string;
  avatarIcon: TAvatarIcon | null;
}

export type TCanvasAuthors = Record<string, ICanvasAuthor>;

export type TCanvasAuthorKind = 'member' | 'former' | 'deleted';

export interface IResolvedCanvasAuthor extends ICanvasAuthor {
  kind: TCanvasAuthorKind;
}

export interface ITimestampLabel {
  label: string;
  exact: string;
  dateTime: string;
}

export interface INodeReference {
  id: string;
  label: string;
  richLabel?: IRichTextDocument;
  threadId: string;
  threadName: string;
  workspaceId: string;
  workspaceName: string;
}

export interface IReferenceTargetMeta {
  nodeLabel: string;
  nodeRichLabel?: IRichTextDocument;
  threadId: string;
  threadName: string;
  workspaceId: string;
  workspaceName: string;
}

export interface ICanvasNodeData {
  label: string;
  richLabel?: IRichTextDocument;
  status: TNodeStatus;
  isAnswer: boolean;
  comments: IComment[];
  createdBy?: string;
  createdAt?: string;
  editedAt?: string;
  editedBy?: string;
  isNew?: boolean;
  [key: string]: unknown;
}

export type TCanvasNode = Node<ICanvasNodeData>;

export interface IReferenceNodeData {
  sourceNodeId: string;
  sourceNodeLabel: string;
  sourceNodeRichLabel?: IRichTextDocument;
  sourceThreadId: string;
  sourceThreadName: string;
  sourceWorkspaceId: string;
  sourceWorkspaceName: string;
  createdBy?: string;
  createdAt?: string;
  [key: string]: unknown;
}

export type TReferenceNode = Node<IReferenceNodeData>;

export interface IHandlePair {
  sourceHandle: THandleId;
  targetHandle: THandleId;
}

export interface IHandlePairWithDistance extends IHandlePair {
  distance: number;
}

export type TCanvasContextMenu =
  | { type: 'pane'; x: number; y: number; flowX: number; flowY: number }
  | { type: 'node'; x: number; y: number; nodeId: string }
  | { type: 'edge'; x: number; y: number; edgeId: string };

export interface ICanvasPanels {
  editingNodeId: string | null;
  openCommentsNodeId: string | null;
  referenceSearchPosition: XYPosition | null;
  contextMenu: TCanvasContextMenu | null;
}

export interface ICanvasSnapshot {
  nodes: Array<TCanvasNode | TReferenceNode>;
  edges: Edge[];
  authors: TCanvasAuthors;
}

export interface ICanvasHistoryState {
  nodes: Node[];
  edges: Edge[];
}

export type TEdgeKind = 'ordinary' | 'objection';

export type TEdgeEnding = 'arrow' | 'bar';

export interface IEdgeKindRule {
  ending: TEdgeEnding;
  canJoinReverse: boolean;
  canTouchQuestion: boolean;
}

export interface IEdgeMarkerAttributes {
  viewBox: string;
  markerWidth: number;
  markerHeight: number;
  refX: number;
  refY: number;
  orient: string;
  markerUnits: string;
}

export interface IEdgeEndingMarker {
  attributes: IEdgeMarkerAttributes;
  path: string;
}

export type TEdgeLabelCopyKey = keyof TTranslations['platform']['canvas']['edge'];

export interface IEdgeKindLabel {
  copyKey: TEdgeLabelCopyKey;
  icon: LucideIcon;
  className: string;
}

export interface IEdgeKindStyle {
  stroke: string;
  markerId: string;
  rubberStroke: string;
  connectionLineStyle?: CSSProperties;
  label?: IEdgeKindLabel;
}

export interface ICanvasEdgeData extends Record<string, unknown> {
  kind?: TEdgeKind;
  bidirectional?: boolean;
  isParallel?: boolean;
}

export type TCanvasEdge = Edge<ICanvasEdgeData>;

export interface ICanvasEdgeGeometry {
  sourceX: number;
  sourceY: number;
  targetX: number;
  targetY: number;
  sourceSide: THandleId;
  targetSide: THandleId;
  bidirectional?: boolean;
  ending?: TEdgeEnding;
  isParallel?: boolean;
}

export interface ICanvasEdgeCurve {
  path: string;
  labelX: number;
  labelY: number;
}

export interface IAlignmentGuide {
  direction: 'vertical' | 'horizontal';
  position: number;
  start: number;
  end: number;
}

export interface ISpan {
  start: number;
  end: number;
}

export type TMenuItemAccent = 'emerald' | 'red' | 'cyan' | 'neutral';

export type TCanvasTranslations = TTranslations['platform']['canvas'];

export type TCanvasActionId =
  | 'addNode'
  | 'addReference'
  | 'open'
  | 'edit'
  | 'comment'
  | 'connect'
  | 'objection'
  | 'valid'
  | 'invalid'
  | 'answer'
  | 'duplicate'
  | 'delete';

export interface ICanvasAction {
  id: TCanvasActionId;
  icon: LucideIcon;
  label: string;
  shortcut?: string;
  accent?: TMenuItemAccent;
  isActive?: boolean;
  isDisabled?: boolean;
  hint?: string;
  run: () => void;
}

export type TActionNode = Pick<Node, 'id' | 'type' | 'data'>;

export interface INodeActionsOptions {
  access: INodeEditAccess & Pick<IWorkspaceAccess, 'canComment'>;
  canReadComments?: boolean;
  onOpen: (url: string) => void;
}

export interface ICreateCanvasNodeInput {
  id: string;
  threadId: string;
  type: ECanvasNodeType;
  x: number;
  y: number;
  label: string;
  richLabel?: IRichTextDocument;
  sourceNodeId: string | null;
}

export interface INodePositionUpdate {
  id: string;
  x: number;
  y: number;
}

export interface ICreateCanvasEdgeInput {
  id: string;
  threadId: string;
  sourceNodeId: string;
  targetNodeId: string;
  sourceHandle: THandleId;
  targetHandle: THandleId;
  kind: TEdgeKind;
}

export interface ICreateNodeCommentInput {
  id: string;
  nodeId: string;
  text: string;
  richText?: IRichTextDocument;
  parentId?: string;
}

export interface ICanvasNodeRow {
  id: string;
  thread_id: string;
  type: ECanvasNodeType;
  position_x: number;
  position_y: number;
  label: string;
  rich_label: unknown;
  status: TNodeStatus;
  is_answer: boolean;
  source_node_id: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
  edited_at: string | null;
  edited_by: string | null;
}

export interface ICanvasNodeWithThreadRow {
  id: string;
  label: string;
  rich_label: unknown;
  thread_id: string;
  threads: {
    id: string;
    name: string;
    workspace_id: string;
    workspaces: { name: string } | null;
  } | null;
}

export interface IReferenceQuoteRow {
  source_node_id: string;
  label: string;
  rich_label: unknown;
}

export interface ICanvasEdgeRow {
  id: string;
  thread_id: string;
  source_node_id: string;
  target_node_id: string;
  source_handle: THandleId;
  target_handle: THandleId;
  kind: TEdgeKind;
  created_at: string;
}

export interface INodeCommentRow {
  id: string;
  node_id: string;
  author_id: string | null;
  text: string;
  rich_text: unknown;
  created_at: string;
  edited_at: string | null;
  parent_id: string | null;
  deleted_at: string | null;
}

export interface IReferenceSearchInput {
  workspaceId: string;
  threadId: string;
}

export interface IReferenceSearchResult {
  nodes: INodeReference[];
  loading: boolean;
}

export interface IReferenceSearchResponse {
  request: IReferenceSearchInput;
  nodes: INodeReference[];
}

export interface ICanvasSkeletonNode {
  id: string;
  x: number;
  y: number;
  width: number;
  lines: number;
}

export interface IHandlePosition {
  id: THandleId;
  position: Position;
}

export interface INodeBandStyle {
  icon: LucideIcon;
  color: string;
}

export interface INodeStateBand {
  active: boolean;
  tone: TNodeBandTone;
  label: string;
}

export interface IUseCanvasSyncResult {
  saveState: ISaveState;
  loadFailed: boolean;
  retryLoad: () => void;
}

export interface IUseCanvasPointerResult {
  isTouch: boolean;
  trackPress: (event: PointerEvent) => void;
  trackMove: (event: PointerEvent) => void;
  wasBusyOnPress: () => boolean;
}

export interface IUseDoubleClickGuardResult {
  trackClick: (event: MouseEvent) => void;
  guardDoubleClick: (event: MouseEvent) => void;
}

export interface ITouchPress {
  pointerId: number;
  x: number;
  y: number;
  timer: number;
}

export interface IUseNodeRevealOptions {
  threadId: string;
  shouldEnlarge: boolean;
}

export interface IRevealedViewport {
  origin: Viewport;
  applied: Viewport;
  card: Element;
}

export interface IUseCanvasToolsOptions {
  shouldEditNewNode?: boolean;
  shouldReleaseTool?: boolean;
}

export interface IUseCanvasToolsResult {
  onPaneClick: (event: MouseEvent) => void;
  onNodeClick: NodeMouseHandler;
  onNodeDoubleClick: NodeMouseHandler;
  onEdgeClick: EdgeMouseHandler;
  onConnect: OnConnect;
  isValidConnection: IsValidConnection;
}

export interface IUseCanvasViewportOptions {
  threadId: string;
  defaultZoom: TDefaultZoom;
  isCompact?: boolean;
}

export interface IUseCanvasViewportResult {
  defaultViewport: Viewport;
  arriving: boolean;
  onMoveEnd: OnMoveEnd;
}

export interface IUseCanvasContextMenuResult {
  contextMenu: TCanvasContextMenu | null;
  closeContextMenu: () => void;
  onPaneContextMenu: (event: MouseEvent | globalThis.MouseEvent) => void;
  onNodeContextMenu: NodeMouseHandler;
  onEdgeContextMenu: EdgeMouseHandler;
}

export interface IUseLabelEditingOptions {
  id: string;
  label: string;
  richLabel?: IRichTextDocument;
  signalLabelled?: boolean;
}

export interface IUseLabelEditingResult {
  commitLabel: (value: IRichTextValue) => void;
  cancelEditing: () => void;
}
