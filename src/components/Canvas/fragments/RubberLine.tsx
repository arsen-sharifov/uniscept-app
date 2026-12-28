'use client';

import { useEffect, useState } from 'react';

import type { IScreenPoint } from '@interfaces';
import { FLOW_NODE_SELECTOR } from '@constants';
import { useCanvasStore } from '@/lib/stores';

import {
  EDGE_KIND_BY_TOOL,
  EDGE_KIND_STYLES,
  RUBBER_LINE_DASH_ARRAY,
  RUBBER_LINE_DOT_RADIUS,
  RUBBER_LINE_DOT_STROKE_WIDTH,
  RUBBER_LINE_STROKE_WIDTH,
} from '../consts';

export const RubberLine = () => {
  const activeTool = useCanvasStore((state) => state.activeTool);
  const pendingConnection = useCanvasStore((state) => state.pendingConnection);

  const [cursorScreen, setCursorScreen] = useState<IScreenPoint | null>(null);
  const [sourceScreen, setSourceScreen] = useState<IScreenPoint | null>(null);

  useEffect(() => {
    if (!pendingConnection) return;

    const onMove = (event: PointerEvent) => {
      if (event.pointerType === 'touch') {
        setCursorScreen(null);

        return;
      }

      setCursorScreen({ x: event.clientX, y: event.clientY });

      const element = document.querySelector(`${FLOW_NODE_SELECTOR}[data-id="${pendingConnection}"]`);
      if (!element) return;

      const rect = element.getBoundingClientRect();
      setSourceScreen({
        x: rect.left + rect.width / 2,
        y: rect.top + rect.height / 2,
      });
    };

    window.addEventListener('pointermove', onMove);

    return () => {
      window.removeEventListener('pointermove', onMove);
      setCursorScreen(null);
      setSourceScreen(null);
    };
  }, [pendingConnection]);

  const kind = EDGE_KIND_BY_TOOL[activeTool];
  if (!kind || pendingConnection === null || !cursorScreen || !sourceScreen) return null;

  const stroke = EDGE_KIND_STYLES[kind].rubberStroke;

  return (
    <svg aria-hidden className="pointer-events-none fixed inset-0 z-40" width="100%" height="100%">
      <line
        x1={sourceScreen.x}
        y1={sourceScreen.y}
        x2={cursorScreen.x}
        y2={cursorScreen.y}
        stroke={stroke}
        strokeWidth={RUBBER_LINE_STROKE_WIDTH}
        strokeDasharray={RUBBER_LINE_DASH_ARRAY}
        strokeLinecap="round"
      />
      <circle
        cx={cursorScreen.x}
        cy={cursorScreen.y}
        r={RUBBER_LINE_DOT_RADIUS}
        fill={stroke}
        className="stroke-[color:var(--surface)]"
        strokeWidth={RUBBER_LINE_DOT_STROKE_WIDTH}
      />
    </svg>
  );
};
