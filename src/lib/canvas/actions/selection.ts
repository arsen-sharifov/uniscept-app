import { useCanvasStore } from '@/lib/stores';

export const pickOnlySelected = <T extends { selected?: boolean }>(
  elements: T[],
  others: { selected?: boolean }[],
): T | undefined => {
  const selected = elements.filter((element) => element.selected);

  return selected.length === 1 && !others.some((element) => element.selected) ? selected[0] : undefined;
};

export const selectOnlyNode = (nodeId: string | null): void => {
  const { nodes, edges, onNodesChange, onEdgesChange } = useCanvasStore.getState();

  onNodesChange(
    nodes
      .filter((node) => Boolean(node.selected) !== (node.id === nodeId))
      .map(({ id }) => ({ id, type: 'select', selected: id === nodeId })),
  );
  onEdgesChange(edges.filter((edge) => edge.selected).map(({ id }) => ({ id, type: 'select', selected: false })));
};
