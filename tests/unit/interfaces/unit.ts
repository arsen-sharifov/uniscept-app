import type { TEdgeEnding, TEdgeKind } from '@interfaces';

export interface IUnitExportSceneNode {
  id: string;
  x: number;
  y: number;
  label: string;
  richLabel?: string;
  editor?: string;
  card?: boolean;
}

export interface IUnitExportSceneEdge {
  id: string;
  source: string;
  target: string;
  sided: boolean;
  bidirectional: boolean;
  kind?: TEdgeKind;
  ending?: TEdgeEnding;
  isParallel?: boolean;
  strokeWidth?: number;
  label?: string;
}

export interface IUnitExportScene {
  nodes: IUnitExportSceneNode[];
  edges: IUnitExportSceneEdge[];
}

export interface IUnitToolHookInput {
  tool_name: string;
  tool_input: object;
  cwd?: string;
  agent_type?: string;
}

export interface IUnitPromptHookInput {
  hook_event_name: 'UserPromptSubmit';
  prompt: string;
}

export interface IUnitGuardDecision {
  name: string;
  input: IUnitToolHookInput | IUnitPromptHookInput;
  expected: { decision: 'deny' | 'ask' | 'allow'; codex?: 'asks' | 'blocks' };
}

export interface IUnitTourStep {
  anchorKey: string;
  stepIndex: number;
  lost: boolean;
  isDrawerOpen?: boolean;
}
