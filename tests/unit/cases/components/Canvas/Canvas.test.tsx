import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { type Edge, ReactFlowProvider, useEdges } from '@xyflow/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { TOUCH_LAYOUT_QUERY } from '@constants';
import { getCanvasContent } from '@api/client';
import { PEN_POINTER, TOUCH_POINTER, stubAnimationFrame, stubMediaQueries, stubResizeObserver } from '@mocks/browser';
import {
  REFERENCE_TARGET_URL,
  THREAD_ID,
  canvasEdge,
  canvasNode,
  objectionEdge,
  overflowLabels,
  referenceNode,
  resetLabelOverflow,
} from '@mocks/canvas';
import { event } from '@mocks/events';
import { TRANSLATIONS } from '@mocks/i18n';
import { router } from '@mocks/navigation';
import { PRELOAD_ERROR } from '@mocks/richTextEditor';
import { EDIT_ACCESS, READONLY_ACCESS } from '@mocks/roles';
import { Canvas } from '@/components/Canvas';
import { EDGE_OBJECTION_STROKE, EDGE_STROKE, LONG_PRESS_MS, RAISED_NODE_Z_INDEX } from '@/components/Canvas/consts';
import { preloadRichTextEditor } from '@/components/RichTextEditor';
import { ECanvasTool } from '@/components/tools';
import { PARALLEL_EDGE_INTERACTION_WIDTH, resetQueue } from '@/lib/canvas';
import { useCanvasStore, usePermissionsStore } from '@/lib/stores';

vi.mock('@api/client', () => import('@mocks/canvasApi'));
vi.mock('@/i18n', () => import('@mocks/i18n'));
vi.mock('@/lib/events', () => import('@mocks/events'));
vi.mock('next/navigation', () => import('@mocks/navigation'));
vi.mock('@/components/RichTextEditor', () => import('@mocks/richTextEditor'));

const flowPane = () => document.querySelector('.react-flow__pane') as HTMLElement;

const tap = (target: HTMLElement) => {
  fireEvent.pointerDown(target, TOUCH_POINTER);
  fireEvent.pointerUp(target, TOUCH_POINTER);
  fireEvent.click(target, { ...TOUCH_POINTER, detail: 1 });
};

const doubleClick = (first: HTMLElement, second: HTMLElement) => {
  fireEvent.click(first, { detail: 1 });
  fireEvent.click(second, { detail: 2 });
  fireEvent.doubleClick(second, { detail: 2 });
};

let flowEdges: { current: Edge[] };

beforeEach(() => {
  vi.useFakeTimers();
  stubResizeObserver();
  stubMediaQueries();
  stubAnimationFrame();
  usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
});

afterEach(() => {
  resetQueue();
  resetLabelOverflow();
  useCanvasStore.getState().clearCanvas();
  usePermissionsStore.getState().clearAccess();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Canvas', () => {
  describe('GIVEN the store still holds the graph of the previous thread', () => {
    beforeEach(() => {
      vi.mocked(getCanvasContent).mockReturnValue(new Promise(() => {}));
      useCanvasStore.getState().loadCanvas('thread-old', { nodes: [canvasNode('old')], edges: [], authors: {} });
    });

    describe('WHEN the canvas renders the next thread', () => {
      beforeEach(() => {
        render(
          <ReactFlowProvider>
            <Canvas workspaceId="ws-1" threadId={THREAD_ID} />
          </ReactFlowProvider>,
        );
      });

      test('THEN the previous graph stays off screen', () => {
        expect(screen.queryByText('Node old')).not.toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a canvas whose load failed', () => {
    beforeEach(async () => {
      vi.mocked(getCanvasContent).mockRejectedValueOnce(new Error('load failed'));
      render(
        <ReactFlowProvider>
          <Canvas workspaceId="ws-1" threadId={THREAD_ID} />
        </ReactFlowProvider>,
      );
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
    });

    describe('WHEN the user retries after the backend recovers', () => {
      beforeEach(async () => {
        vi.mocked(getCanvasContent).mockResolvedValueOnce({ nodes: [canvasNode('back')], edges: [], authors: {} });
        fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.canvas.loadError.retry }));
        await act(async () => {
          await vi.advanceTimersByTimeAsync(0);
        });
      });

      test('THEN the canvas loads and the error leaves', () => {
        expect(screen.getByText('Node back')).toBeInTheDocument();
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      });
    });
  });

  describe('GIVEN an editor on a loaded canvas with two nodes', () => {
    beforeEach(async () => {
      vi.mocked(getCanvasContent).mockResolvedValue({
        nodes: [canvasNode('a'), canvasNode('b')],
        edges: [],
        authors: {},
      });
      render(
        <ReactFlowProvider>
          <Canvas workspaceId="ws-1" threadId={THREAD_ID} />
        </ReactFlowProvider>,
      );
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
    });

    describe('WHEN the canvas has loaded', () => {
      test('THEN the text editor is fetched ahead of the first edit', () => {
        expect(preloadRichTextEditor).toHaveBeenCalled();
      });
    });

    describe('WHEN Escape is pressed while a connection waits for its target', () => {
      beforeEach(() => {
        act(() => useCanvasStore.getState().setPendingConnection('a'));
        fireEvent.keyDown(window, { key: 'Escape' });
      });

      test('THEN the pending connection is dropped', () => {
        expect(useCanvasStore.getState().pendingConnection).toBeNull();
      });
    });

    describe('WHEN the comments of a node open', () => {
      beforeEach(() => {
        act(() => useCanvasStore.getState().setOpenCommentsNodeId('a'));
      });

      test('THEN that node is raised above the others', () => {
        expect(screen.getByText('Node a').closest('[aria-roledescription="node"]')).toHaveStyle({
          zIndex: String(RAISED_NODE_Z_INDEX),
        });
        expect(screen.getByText('Node b').closest('[aria-roledescription="node"]')).not.toHaveStyle({
          zIndex: String(RAISED_NODE_Z_INDEX),
        });
      });
    });

    describe('WHEN the pane is right-clicked', () => {
      beforeEach(() => {
        fireEvent.contextMenu(flowPane(), { clientX: 120, clientY: 80 });
      });

      test('THEN the pane menu opens at the cursor', () => {
        expect(screen.getByRole('menu', { name: TRANSLATIONS.platform.canvas.context.ariaLabel })).toHaveStyle({
          left: '120px',
          top: '80px',
        });
      });
    });

    describe('WHEN the pane is clicked with the menu and the comments open', () => {
      beforeEach(() => {
        fireEvent.contextMenu(flowPane(), { clientX: 120, clientY: 80 });
        act(() => useCanvasStore.getState().setOpenCommentsNodeId('a'));
        fireEvent.pointerDown(flowPane(), { button: 0, isPrimary: true, clientX: 5, clientY: 5 });
        fireEvent.pointerUp(flowPane(), { button: 0, isPrimary: true, clientX: 5, clientY: 5 });
      });

      test('THEN the menu and the comments close', () => {
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
        expect(useCanvasStore.getState().openCommentsNodeId).toBeNull();
      });
    });
  });

  describe('GIVEN an editor using a finger on a loaded canvas', () => {
    beforeEach(async () => {
      vi.mocked(getCanvasContent).mockResolvedValue({
        nodes: [canvasNode('a', { createdBy: 'user-1' })],
        edges: [],
        authors: {},
      });
      render(
        <ReactFlowProvider>
          <Canvas workspaceId="ws-1" threadId={THREAD_ID} />
        </ReactFlowProvider>,
      );
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
    });

    describe('WHEN the very first tap lands on the empty pane with the comments open', () => {
      beforeEach(() => {
        act(() => useCanvasStore.getState().setOpenCommentsNodeId('a'));
        tap(flowPane());
      });

      test('THEN the comments close', () => {
        expect(useCanvasStore.getState().openCommentsNodeId).toBeNull();
      });
    });

    describe('WHEN a tap with the add-node tool closes the pane menu', () => {
      beforeEach(() => {
        act(() => useCanvasStore.getState().setActiveTool(ECanvasTool.AddNode));
        fireEvent.contextMenu(flowPane(), { clientX: 120, clientY: 80 });
        tap(flowPane());
      });

      test('THEN it only closes the menu and adds nothing', () => {
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
        expect(useCanvasStore.getState().nodes).toHaveLength(1);
      });
    });

    describe('WHEN a finger rests on a node', () => {
      beforeEach(() => {
        fireEvent.pointerDown(screen.getByText('Node a'), TOUCH_POINTER);
        act(() => vi.advanceTimersByTime(LONG_PRESS_MS));
      });

      test('THEN the node menu opens', () => {
        expect(screen.getByRole('menuitem', { name: TRANSLATIONS.platform.canvas.context.edit })).toBeInTheDocument();
      });
    });

    describe('WHEN a pen rests on the empty pane and lifts', () => {
      beforeEach(() => {
        fireEvent.pointerDown(flowPane(), PEN_POINTER);
        act(() => vi.advanceTimersByTime(LONG_PRESS_MS));
        fireEvent.pointerUp(flowPane(), PEN_POINTER);
      });

      test('THEN the pane menu stays open', () => {
        expect(screen.getByText(TRANSLATIONS.platform.canvas.context.addNode)).toBeInTheDocument();
      });
    });

    describe('WHEN a tap places a node', () => {
      beforeEach(() => {
        act(() => useCanvasStore.getState().setActiveTool(ECanvasTool.AddNode));
        tap(flowPane());
      });

      test('THEN the new node opens for writing', () => {
        expect(useCanvasStore.getState().nodes).toHaveLength(2);
        expect(useCanvasStore.getState().editingNodeId).toBe(useCanvasStore.getState().nodes[1]?.id);
      });
    });

    describe('WHEN a tap lands on the pane while a new node is being written', () => {
      beforeEach(() => {
        act(() => useCanvasStore.getState().setActiveTool(ECanvasTool.AddNode));
        tap(flowPane());
        tap(flowPane());
      });

      test('THEN the tap only leaves the editor and adds nothing', () => {
        expect(useCanvasStore.getState().nodes).toHaveLength(2);
      });
    });
  });

  describe('GIVEN an editor whose editor preload fails', () => {
    beforeEach(async () => {
      vi.mocked(preloadRichTextEditor).mockRejectedValue(PRELOAD_ERROR);
      vi.mocked(getCanvasContent).mockResolvedValue({ nodes: [canvasNode('a')], edges: [], authors: {} });
      render(
        <ReactFlowProvider>
          <Canvas workspaceId="ws-1" threadId={THREAD_ID} />
        </ReactFlowProvider>,
      );
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
    });

    describe('WHEN the canvas has loaded', () => {
      test('THEN the failure is logged quietly and the canvas stays usable', () => {
        expect(event.error).toHaveBeenCalledWith(PRELOAD_ERROR, { toast: false, context: 'richText.preload' });
        expect(screen.getByText('Node a')).toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a viewer who can neither edit nor comment', () => {
    beforeEach(async () => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', READONLY_ACCESS);
      vi.mocked(getCanvasContent).mockResolvedValue({ nodes: [canvasNode('a')], edges: [], authors: {} });
      render(
        <ReactFlowProvider>
          <Canvas workspaceId="ws-1" threadId={THREAD_ID} />
        </ReactFlowProvider>,
      );
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
    });

    describe('WHEN the canvas has loaded', () => {
      test('THEN the text editor is never fetched', () => {
        expect(preloadRichTextEditor).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN a node marked invalid in a bidirectional pair that also points on to a third node', () => {
    beforeEach(() => {
      vi.mocked(getCanvasContent).mockResolvedValue({
        nodes: [canvasNode('a'), canvasNode('b', { status: 'invalid' }), canvasNode('c')],
        edges: [canvasEdge('ab', 'a', 'b'), canvasEdge('ba', 'b', 'a'), canvasEdge('ac', 'a', 'c')],
        authors: {},
      });
      flowEdges = renderHook(useEdges, {
        wrapper: ({ children }: { children: ReactNode }) => (
          <ReactFlowProvider>
            <Canvas workspaceId="ws-1" threadId={THREAD_ID} />
            {children}
          </ReactFlowProvider>
        ),
      }).result;
    });

    describe('WHEN the canvas loads', () => {
      beforeEach(async () => {
        await act(async () => {
          await vi.advanceTimersByTimeAsync(0);
        });
      });

      test('THEN the pair is drawn once as a bidirectional edge and every line stays neutral', () => {
        expect(flowEdges.current).toEqual([
          expect.objectContaining({
            id: 'ab',
            style: expect.objectContaining({ stroke: EDGE_STROKE }),
            data: { kind: 'ordinary', bidirectional: true, isParallel: false },
          }),
          expect.objectContaining({
            id: 'ac',
            style: expect.objectContaining({ stroke: EDGE_STROKE }),
            data: { kind: 'ordinary', bidirectional: false, isParallel: false },
          }),
        ]);
      });
    });
  });

  describe('GIVEN an ordinary line and an objection running the other way between two nodes', () => {
    beforeEach(() => {
      vi.mocked(getCanvasContent).mockResolvedValue({
        nodes: [canvasNode('a'), canvasNode('b')],
        edges: [canvasEdge('ab', 'a', 'b'), objectionEdge('ba', 'b', 'a')],
        authors: {},
      });
      flowEdges = renderHook(useEdges, {
        wrapper: ({ children }: { children: ReactNode }) => (
          <ReactFlowProvider>
            <Canvas workspaceId="ws-1" threadId={THREAD_ID} />
            {children}
          </ReactFlowProvider>
        ),
      }).result;
    });

    describe('WHEN the canvas loads', () => {
      beforeEach(async () => {
        await act(async () => {
          await vi.advanceTimersByTimeAsync(0);
        });
      });

      test('THEN they are drawn as two lines and the objection runs beside in its own color with a bar', () => {
        expect(flowEdges.current).toEqual([
          expect.objectContaining({
            id: 'ab',
            interactionWidth: PARALLEL_EDGE_INTERACTION_WIDTH,
            data: { kind: 'ordinary', bidirectional: false, isParallel: false },
          }),
          expect.objectContaining({
            id: 'ba',
            interactionWidth: PARALLEL_EDGE_INTERACTION_WIDTH,
            style: expect.objectContaining({ stroke: EDGE_OBJECTION_STROKE }),
            data: { kind: 'objection', bidirectional: false, isParallel: true },
          }),
        ]);
      });
    });
  });

  describe('GIVEN two nodes that object to each other', () => {
    beforeEach(() => {
      vi.mocked(getCanvasContent).mockResolvedValue({
        nodes: [canvasNode('a'), canvasNode('b')],
        edges: [objectionEdge('ab', 'a', 'b'), objectionEdge('ba', 'b', 'a')],
        authors: {},
      });
      flowEdges = renderHook(useEdges, {
        wrapper: ({ children }: { children: ReactNode }) => (
          <ReactFlowProvider>
            <Canvas workspaceId="ws-1" threadId={THREAD_ID} />
            {children}
          </ReactFlowProvider>
        ),
      }).result;
    });

    describe('WHEN the canvas loads', () => {
      beforeEach(async () => {
        await act(async () => {
          await vi.advanceTimersByTimeAsync(0);
        });
      });

      test('THEN both objections are drawn apart with a bar each and never merge into one line', () => {
        expect(flowEdges.current).toEqual([
          expect.objectContaining({
            id: 'ab',
            interactionWidth: PARALLEL_EDGE_INTERACTION_WIDTH,
            data: { kind: 'objection', bidirectional: false, isParallel: true },
          }),
          expect.objectContaining({
            id: 'ba',
            interactionWidth: PARALLEL_EDGE_INTERACTION_WIDTH,
            data: { kind: 'objection', bidirectional: false, isParallel: true },
          }),
        ]);
      });
    });
  });

  describe('GIVEN a reference to a node with a long text', () => {
    beforeEach(async () => {
      overflowLabels();
      vi.mocked(getCanvasContent).mockResolvedValue({ nodes: [referenceNode('ref')], edges: [], authors: {} });
      render(
        <ReactFlowProvider>
          <Canvas workspaceId="ws-1" threadId={THREAD_ID} />
        </ReactFlowProvider>,
      );
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
    });

    describe('WHEN two quick presses ask for the rest of the text and the second one lands on the text itself', () => {
      beforeEach(() => {
        doubleClick(screen.getByText(TRANSLATIONS.platform.canvas.node.showMore), screen.getByText('Origin node'));
      });

      test('THEN the text opens and the other thread does not', () => {
        expect(screen.getByText(TRANSLATIONS.platform.canvas.node.showLess)).toBeInTheDocument();
        expect(router.push).not.toHaveBeenCalled();
      });
    });

    describe('WHEN the text is double-clicked', () => {
      beforeEach(() => {
        doubleClick(screen.getByText('Origin node'), screen.getByText('Origin node'));
      });

      test('THEN the referenced node opens in its thread', () => {
        expect(router.push).toHaveBeenCalledExactlyOnceWith(REFERENCE_TARGET_URL);
      });
    });
  });

  describe('GIVEN a resolved thread', () => {
    const resolvedMark = () => screen.queryByText(TRANSLATIONS.platform.canvas.resolution.resolved);

    const openThread = async () => {
      vi.mocked(getCanvasContent).mockResolvedValue({
        nodes: [canvasNode('n1', { isAnswer: true })],
        edges: [],
        authors: {},
      });
      render(
        <ReactFlowProvider>
          <Canvas workspaceId="ws-1" threadId={THREAD_ID} />
        </ReactFlowProvider>,
      );
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0);
      });
    };

    describe('WHEN it opens on a wide screen with a mouse', () => {
      beforeEach(openThread);

      test('THEN the canvas says that it is resolved', () => {
        expect(resolvedMark()).toBeInTheDocument();
      });
    });

    describe('WHEN it opens on a touch screen', () => {
      beforeEach(async () => {
        stubMediaQueries().change(TOUCH_LAYOUT_QUERY, true);
        await openThread();
      });

      test('THEN the mark leaves the canvas to the nodes', () => {
        expect(resolvedMark()).not.toBeInTheDocument();
      });
    });
  });
});
