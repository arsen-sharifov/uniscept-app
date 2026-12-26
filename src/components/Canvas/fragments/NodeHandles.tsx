'use client';

import { Handle, type HandleType } from '@xyflow/react';
import { clsx } from 'clsx';

import { useCanvasStore, usePermissionsStore } from '@/lib/stores';

import { EDGE_KIND_BY_TOOL, HANDLE_POSITIONS } from '../consts';

interface INodeHandlesProps {
  type: HandleType;
  isSelected?: boolean;
  revealClassName: string;
}

export const NodeHandles = ({ type, isSelected = false, revealClassName }: INodeHandlesProps) => {
  const canEditCanvas = usePermissionsStore((state) => state.canEditCanvas);
  const isConnecting = useCanvasStore((state) => EDGE_KIND_BY_TOOL[state.activeTool] !== undefined);
  const isReachable = isSelected || isConnecting;

  return HANDLE_POSITIONS.map(({ id, position }) => (
    <Handle
      key={id}
      id={id}
      type={type}
      position={position}
      isConnectable={canEditCanvas}
      className={clsx(
        'canvas-handle !h-2.5 !w-2.5 !rounded-full !border !border-[color:var(--surface)] !bg-[color:var(--accent)] !opacity-0 !shadow-[0_0_0_3px_var(--accent-soft)] !transition-opacity !duration-200',
        canEditCanvas ? revealClassName : '!pointer-events-none',
        canEditCanvas && isReachable && 'pointer-coarse:!opacity-100',
        !isReachable && 'pointer-coarse:!pointer-events-none',
      )}
    />
  ));
};
