'use client';

import type { XYPosition } from '@xyflow/react';

import type { ICanvasExportContext, ICanvasExportEdge, ICanvasExportNode, TEdgeEnding, THandleId } from '@interfaces';

import { DEFAULT_EDGE_KIND, EDGE_ENDING_MARKERS, EDGE_KIND_RULES, EDGE_STROKE_WIDTH } from '../consts';
import { getCanvasEdgeCurve, getHandleAnchor, isEdgeEnding, isHandleId } from '../utils';
import { renderExportElement } from './box';
import {
  EDGE_PATH_SELECTOR,
  EXPORT_EDGE_ID_ATTRIBUTE,
  EXPORT_EDGE_LABEL_ATTRIBUTE,
  EXPORT_EDGE_SELECTOR,
} from './consts';
import { defineOnce, svgElement } from './primitives';

const handleSide = (value: string | undefined, fallback: THandleId): THandleId =>
  isHandleId(value) ? value : fallback;

const renderEndingMarker = (ending: TEdgeEnding, stroke: string, context: ICanvasExportContext): string =>
  defineOnce(context, ending, stroke, (id) => {
    const { attributes, path } = EDGE_ENDING_MARKERS[ending];
    const marker = svgElement('marker', { id, ...attributes });
    marker.append(svgElement('path', { d: path, fill: stroke }));

    return marker;
  });

const renderEdgeLabels = (
  root: HTMLElement,
  edgeId: string,
  point: XYPosition,
  context: ICanvasExportContext,
): SVGGElement[] => {
  const source = root.querySelector<HTMLElement>(`[${EXPORT_EDGE_LABEL_ATTRIBUTE}="${edgeId}"]`);
  if (!source) return [];

  const clone = source.cloneNode(true) as HTMLElement;
  Object.assign(clone.style, {
    position: 'absolute',
    left: `${point.x}px`,
    top: `${point.y}px`,
    transform: 'translate(-50%, -50%)',
  });
  context.stage.append(clone);

  return [renderExportElement(clone, context)];
};

const renderExportEdge = (
  edge: SVGGElement,
  root: HTMLElement,
  nodeById: Map<string, ICanvasExportNode>,
  context: ICanvasExportContext,
): ICanvasExportEdge => {
  const sourceNode = nodeById.get(edge.dataset.source ?? '');
  const targetNode = nodeById.get(edge.dataset.target ?? '');
  const sourcePath = edge.querySelector<SVGPathElement>(EDGE_PATH_SELECTOR);
  if (!sourceNode || !targetNode || !sourcePath) throw new Error('A canvas edge is not ready');

  const sourceSide = handleSide(edge.dataset.sourceHandle, 'bottom');
  const targetSide = handleSide(edge.dataset.targetHandle, 'top');
  const source = getHandleAnchor(sourceNode, sourceSide);
  const target = getHandleAnchor(targetNode, targetSide);
  const bidirectional = edge.dataset.bidirectional === 'true';
  const isParallel = edge.dataset.parallel === 'true';
  const ending = isEdgeEnding(edge.dataset.ending) ? edge.dataset.ending : EDGE_KIND_RULES[DEFAULT_EDGE_KIND].ending;

  const { stroke } = getComputedStyle(sourcePath);

  const edgeId = edge.dataset.exportEdge ?? '';
  const curve = getCanvasEdgeCurve({
    sourceX: source.x,
    sourceY: source.y,
    targetX: target.x,
    targetY: target.y,
    sourceSide,
    targetSide,
    bidirectional,
    ending,
    isParallel,
  });
  const path = svgElement('path', {
    [EXPORT_EDGE_ID_ATTRIBUTE]: edgeId,
    d: curve.path,
    fill: 'none',
    stroke,
    'stroke-width': EDGE_STROKE_WIDTH,
  });
  const labels = renderEdgeLabels(root, edgeId, { x: curve.labelX, y: curve.labelY }, context);
  const marker = renderEndingMarker(ending, stroke, context);
  path.setAttribute('marker-end', marker);
  if (bidirectional) path.setAttribute('marker-start', marker);

  return { path, labels };
};

export const renderExportEdges = (
  root: HTMLElement,
  nodes: ICanvasExportNode[],
  context: ICanvasExportContext,
): SVGGElement => {
  const group = svgElement('g', { id: 'edges' });
  const nodeById = new Map(nodes.map((node) => [node.id, node]));

  const rendered = Array.from(root.querySelectorAll<SVGGElement>(EXPORT_EDGE_SELECTOR), (edge) =>
    renderExportEdge(edge, root, nodeById, context),
  );
  group.append(...rendered.map(({ path }) => path), ...rendered.flatMap(({ labels }) => labels));

  return group;
};
