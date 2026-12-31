import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { TCanvasContextMenu } from '@interfaces';

import { stubResizeObserver } from '@mocks/browser';
import {
  THREAD_ID,
  canvasEdge,
  canvasNode,
  foreignQuestionNode,
  hiddenReferenceNode,
  questionNode,
  referenceNode,
} from '@mocks/canvas';
import { MENU_WIDTH, MENU_HEIGHT } from '@mocks/geometry';
import { TRANSLATIONS } from '@mocks/i18n';
import { router } from '@mocks/navigation';
import { COMMENT_ACCESS, EDIT_ACCESS, FULL_ACCESS, READONLY_ACCESS } from '@mocks/roles';
import { OVERLAY_VIEWPORT_MARGIN } from '@/components/Canvas/consts';
import { ContextMenu } from '@/components/Canvas/fragments';
import { useCanvasStore, usePermissionsStore } from '@/lib/stores';

vi.mock('@/i18n', () => import('@mocks/i18n'));
vi.mock('next/navigation', () => import('@mocks/navigation'));

const onClose = vi.fn();

const nodeMenu = (nodeId: string): TCanvasContextMenu => ({ type: 'node', x: 0, y: 0, nodeId });
const menuItem = (label: string) => screen.getByRole('menuitem', { name: new RegExp(label) });
const menuLayout = () =>
  Array.from(screen.getByRole('menu').children, (child) => child.getAttribute('role') ?? 'divider');
const storedNode = (id: string) => useCanvasStore.getState().nodes.find((node) => node.id === id);

const measureMenus = () => {
  Object.defineProperty(HTMLDivElement.prototype, 'offsetWidth', { configurable: true, value: MENU_WIDTH });
  Object.defineProperty(HTMLDivElement.prototype, 'offsetHeight', { configurable: true, value: MENU_HEIGHT });
};

beforeEach(() => {
  stubResizeObserver();
});

afterEach(() => {
  Reflect.deleteProperty(HTMLDivElement.prototype, 'offsetWidth');
  Reflect.deleteProperty(HTMLDivElement.prototype, 'offsetHeight');
  useCanvasStore.getState().clearCanvas();
  usePermissionsStore.getState().clearAccess();
  vi.unstubAllGlobals();
});

describe('ContextMenu', () => {
  describe('GIVEN an editor opening the menu on the empty pane', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', FULL_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, { nodes: [], edges: [], authors: {} });
      render(<ContextMenu menu={{ type: 'pane', x: 40, y: 60, flowX: 120, flowY: 80 }} onClose={onClose} />);
    });

    describe('WHEN the menu appears', () => {
      test('THEN it offers both pane actions at the cursor and focuses the first one', () => {
        expect(screen.getAllByRole('menuitem')).toHaveLength(2);
        expect(menuItem(TRANSLATIONS.platform.canvas.context.addNode)).toHaveFocus();
        expect(screen.getByRole('menu', { name: TRANSLATIONS.platform.canvas.context.ariaLabel })).toHaveStyle({
          left: '40px',
          top: '60px',
        });
        expect(screen.getByRole('menu')).toHaveAttribute('tabindex', '-1');
      });
    });

    describe('WHEN a node is added from the menu', () => {
      beforeEach(() => {
        fireEvent.click(menuItem(TRANSLATIONS.platform.canvas.context.addNode));
      });

      test('THEN an empty node lands at the flow position and the menu closes', () => {
        expect(useCanvasStore.getState().nodes).toHaveLength(1);
        expect(useCanvasStore.getState().nodes[0]).toMatchObject({ position: { x: 120, y: 80 }, data: { label: '' } });
        expect(onClose).toHaveBeenCalledOnce();
      });
    });

    describe('WHEN a reference is started from the menu', () => {
      beforeEach(() => {
        fireEvent.click(menuItem(TRANSLATIONS.platform.canvas.context.addReference));
      });

      test('THEN the reference search opens at the flow position and the menu closes', () => {
        expect(useCanvasStore.getState().referenceSearchPosition).toEqual({ x: 120, y: 80 });
        expect(onClose).toHaveBeenCalledOnce();
      });
    });

    describe('WHEN the arrow key moves down the menu', () => {
      beforeEach(() => {
        fireEvent.keyDown(menuItem(TRANSLATIONS.platform.canvas.context.addNode), { key: 'ArrowDown' });
      });

      test('THEN the next action takes focus', () => {
        expect(menuItem(TRANSLATIONS.platform.canvas.context.addReference)).toHaveFocus();
      });
    });

    describe('WHEN Escape is pressed', () => {
      beforeEach(() => {
        fireEvent.keyDown(window, { key: 'Escape' });
      });

      test('THEN the menu closes', () => {
        expect(onClose).toHaveBeenCalledOnce();
      });
    });

    describe('WHEN the pointer goes down outside the menu', () => {
      beforeEach(() => {
        fireEvent.pointerDown(document.body);
      });

      test('THEN the menu closes', () => {
        expect(onClose).toHaveBeenCalledOnce();
      });
    });
  });

  describe('GIVEN an editor right-clicking next to the bottom right corner of the window', () => {
    beforeEach(() => {
      measureMenus();
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', FULL_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, { nodes: [], edges: [], authors: {} });
    });

    describe('WHEN the menu appears', () => {
      beforeEach(() => {
        render(
          <ContextMenu
            menu={{ type: 'pane', x: window.innerWidth - 10, y: window.innerHeight - 10, flowX: 0, flowY: 0 }}
            onClose={onClose}
          />,
        );
      });

      test('THEN it moves back inside the window with the edge margin', () => {
        expect(screen.getByRole('menu')).toHaveStyle({
          left: `${window.innerWidth - MENU_WIDTH - OVERLAY_VIEWPORT_MARGIN}px`,
          top: `${window.innerHeight - MENU_HEIGHT - OVERLAY_VIEWPORT_MARGIN}px`,
        });
      });
    });
  });

  describe('GIVEN a menu opened on a node before the canvas holds it', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', FULL_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, { nodes: [], edges: [], authors: {} });
      render(<ContextMenu menu={{ type: 'node', x: 40, y: 60, nodeId: 'n1' }} onClose={onClose} />);
    });

    describe('WHEN the node arrives and the menu gets its items', () => {
      beforeEach(() => {
        act(() =>
          useCanvasStore.getState().loadCanvas(THREAD_ID, { nodes: [canvasNode('n1')], edges: [], authors: {} }),
        );
      });

      test('THEN the menu is placed at the cursor', () => {
        expect(screen.getByRole('menu')).toHaveStyle({ left: '40px', top: '60px' });
      });
    });
  });

  describe('GIVEN an editor and a canvas with one edge', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', FULL_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('a'), canvasNode('b')],
        edges: [canvasEdge('e1', 'a', 'b')],
        authors: {},
      });
    });

    describe('WHEN the edge is deleted from its menu', () => {
      beforeEach(() => {
        render(<ContextMenu menu={{ type: 'edge', x: 0, y: 0, edgeId: 'e1' }} onClose={onClose} />);
        fireEvent.click(menuItem(TRANSLATIONS.platform.canvas.context.deleteEdge));
      });

      test('THEN the edge is gone and the menu closes', () => {
        expect(useCanvasStore.getState().edges).toEqual([]);
        expect(onClose).toHaveBeenCalled();
      });
    });

    describe('WHEN a menu opens for an edge that is no longer on the canvas', () => {
      beforeEach(() => {
        render(<ContextMenu menu={{ type: 'edge', x: 0, y: 0, edgeId: 'gone' }} onClose={onClose} />);
      });

      test('THEN it closes itself', () => {
        expect(onClose).toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN an owner opening the menu on a node nothing leads to', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', FULL_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, { nodes: [canvasNode('n1')], edges: [], authors: {} });
      render(<ContextMenu menu={nodeMenu('n1')} onClose={onClose} />);
    });

    describe('WHEN the menu appears', () => {
      test('THEN verdicts and comment come first, then duplicate, then delete, each group split by a divider', () => {
        expect(menuLayout()).toEqual([
          'menuitem',
          'menuitem',
          'menuitem',
          'menuitem',
          'divider',
          'menuitem',
          'divider',
          'menuitem',
        ]);
        expect(screen.getAllByRole('menuitem').map((item) => item.textContent)).toEqual([
          `${TRANSLATIONS.platform.canvas.context.markValid}Y`,
          `${TRANSLATIONS.platform.canvas.context.markInvalid}X`,
          `${TRANSLATIONS.platform.canvas.context.markAnswer}A`,
          TRANSLATIONS.platform.canvas.context.comment,
          TRANSLATIONS.platform.canvas.context.duplicate,
          `${TRANSLATIONS.platform.canvas.context.delete}⌫`,
        ]);
      });

      test('THEN every verdict and the answer are available without conditions', () => {
        expect(menuItem(TRANSLATIONS.platform.canvas.context.markValid)).toHaveAttribute('aria-disabled', 'false');
        expect(menuItem(TRANSLATIONS.platform.canvas.context.markInvalid)).toHaveAttribute('aria-disabled', 'false');
        expect(menuItem(TRANSLATIONS.platform.canvas.context.markAnswer)).toHaveAttribute('aria-disabled', 'false');
      });
    });

    describe('WHEN the node is marked valid', () => {
      beforeEach(() => {
        fireEvent.click(menuItem(TRANSLATIONS.platform.canvas.context.markValid));
      });

      test('THEN the node carries the valid verdict and the menu closes', () => {
        expect(storedNode('n1')?.data.status).toBe('valid');
        expect(onClose).toHaveBeenCalledOnce();
      });
    });

    describe('WHEN the node is marked invalid', () => {
      beforeEach(() => {
        fireEvent.click(menuItem(TRANSLATIONS.platform.canvas.context.markInvalid));
      });

      test('THEN the node carries the invalid verdict and the menu closes', () => {
        expect(storedNode('n1')?.data.status).toBe('invalid');
        expect(onClose).toHaveBeenCalledOnce();
      });
    });

    describe('WHEN the comments are opened from the menu', () => {
      beforeEach(() => {
        fireEvent.click(menuItem(TRANSLATIONS.platform.canvas.context.comment));
      });

      test('THEN the node comments open and the menu closes', () => {
        expect(useCanvasStore.getState().openCommentsNodeId).toBe('n1');
        expect(onClose).toHaveBeenCalledOnce();
      });
    });

    describe('WHEN the node is duplicated', () => {
      beforeEach(() => {
        fireEvent.click(menuItem(TRANSLATIONS.platform.canvas.context.duplicate));
      });

      test('THEN a copy joins the canvas and the menu closes', () => {
        expect(useCanvasStore.getState().nodes).toHaveLength(2);
        expect(onClose).toHaveBeenCalledOnce();
      });
    });

    describe('WHEN the node is deleted', () => {
      beforeEach(() => {
        fireEvent.click(menuItem(TRANSLATIONS.platform.canvas.context.delete));
      });

      test('THEN the node is gone and the menu closes', () => {
        expect(storedNode('n1')).toBeUndefined();
        expect(onClose).toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN an owner opening the menu on the answer under the question', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', FULL_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [questionNode('q'), canvasNode('n1', { isAnswer: true })],
        edges: [canvasEdge('e1', 'q', 'n1')],
        authors: {},
      });
      render(<ContextMenu menu={nodeMenu('n1')} onClose={onClose} />);
    });

    describe('WHEN the menu appears', () => {
      test('THEN both verdicts and unmarking the answer are offered and enabled', () => {
        expect(menuItem(TRANSLATIONS.platform.canvas.context.markValid)).toBeEnabled();
        expect(menuItem(TRANSLATIONS.platform.canvas.context.markInvalid)).toBeEnabled();
        expect(menuItem(TRANSLATIONS.platform.canvas.context.unmarkAnswer)).toBeEnabled();
      });
    });

    describe('WHEN the answer is marked valid', () => {
      beforeEach(() => {
        fireEvent.click(menuItem(TRANSLATIONS.platform.canvas.context.markValid));
      });

      test('THEN a confirmation is pending, the node stays as it was and the menu closes', () => {
        expect(useCanvasStore.getState().pendingAnswerChange).toStrictEqual({ nodeId: 'n1', change: 'valid' });
        expect(storedNode('n1')?.data).toMatchObject({ status: null, isAnswer: true });
        expect(onClose).toHaveBeenCalled();
      });
    });

    describe('WHEN the answer is marked invalid', () => {
      beforeEach(() => {
        fireEvent.click(menuItem(TRANSLATIONS.platform.canvas.context.markInvalid));
      });

      test('THEN a confirmation is pending and the node stays as it was', () => {
        expect(useCanvasStore.getState().pendingAnswerChange).toStrictEqual({ nodeId: 'n1', change: 'invalid' });
        expect(storedNode('n1')?.data).toMatchObject({ status: null, isAnswer: true });
      });
    });

    describe('WHEN the answer mark is removed', () => {
      beforeEach(() => {
        fireEvent.click(menuItem(TRANSLATIONS.platform.canvas.context.unmarkAnswer));
      });

      test('THEN a confirmation is pending and the node is still the answer', () => {
        expect(useCanvasStore.getState().pendingAnswerChange).toStrictEqual({ nodeId: 'n1', change: 'unmark' });
        expect(storedNode('n1')?.data.isAnswer).toBe(true);
      });
    });
  });

  describe('GIVEN an owner opening the menu on an answer saved with a valid verdict earlier', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', FULL_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('n1', { status: 'valid', isAnswer: true })],
        edges: [],
        authors: {},
      });
      render(<ContextMenu menu={nodeMenu('n1')} onClose={onClose} />);
    });

    describe('WHEN the menu appears', () => {
      test('THEN the valid verdict is offered to be set, not undone', () => {
        expect(menuItem(TRANSLATIONS.platform.canvas.context.markValid)).toBeEnabled();
        expect(
          screen.queryByRole('menuitem', { name: new RegExp(TRANSLATIONS.platform.canvas.context.unmarkValid) }),
        ).not.toBeInTheDocument();
      });
    });
  });

  describe('GIVEN an owner opening the menu on an invalid node under the question', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', FULL_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [questionNode('q'), canvasNode('n1', { status: 'invalid' })],
        edges: [canvasEdge('e1', 'q', 'n1')],
        authors: {},
      });
      render(<ContextMenu menu={nodeMenu('n1')} onClose={onClose} />);
    });

    describe('WHEN the menu appears', () => {
      test('THEN the invalid verdict offers to be undone', () => {
        expect(menuItem(TRANSLATIONS.platform.canvas.context.unmarkInvalid)).toBeEnabled();
        expect(menuItem(TRANSLATIONS.platform.canvas.context.markValid)).toBeEnabled();
      });
    });
  });

  describe('GIVEN a node somebody else created', () => {
    beforeEach(() => {
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('n1', { createdBy: 'user-2' })],
        edges: [],
        authors: {},
      });
    });

    describe('WHEN an editor opens its menu', () => {
      beforeEach(() => {
        usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
        render(<ContextMenu menu={nodeMenu('n1')} onClose={onClose} />);
      });

      test('THEN delete is offered as unavailable with the reason', () => {
        expect(menuItem(TRANSLATIONS.platform.canvas.context.delete)).toHaveAttribute('aria-disabled', 'true');
        expect(menuItem(TRANSLATIONS.platform.canvas.context.delete)).toHaveTextContent(
          TRANSLATIONS.platform.canvas.context.deleteNotAllowed,
        );
      });
    });

    describe('WHEN the workspace owner opens its menu', () => {
      beforeEach(() => {
        usePermissionsStore.getState().setAccess('ws-1', 'user-1', FULL_ACCESS);
        render(<ContextMenu menu={nodeMenu('n1')} onClose={onClose} />);
      });

      test('THEN delete stays available', () => {
        expect(menuItem(TRANSLATIONS.platform.canvas.context.delete)).toHaveAttribute('aria-disabled', 'false');
      });
    });

    describe('WHEN an editor clicks the unavailable delete', () => {
      beforeEach(() => {
        usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
        render(<ContextMenu menu={nodeMenu('n1')} onClose={onClose} />);
        fireEvent.click(menuItem(TRANSLATIONS.platform.canvas.context.delete));
      });

      test('THEN the node stays and the menu stays open', () => {
        expect(storedNode('n1')).toBeDefined();
        expect(onClose).not.toHaveBeenCalled();
      });
    });

    describe('WHEN an editor without the comment permission opens its menu', () => {
      beforeEach(() => {
        usePermissionsStore.getState().setAccess('ws-1', 'user-1', { ...EDIT_ACCESS, canComment: false });
        render(<ContextMenu menu={nodeMenu('n1')} onClose={onClose} />);
      });

      test('THEN the verdicts lead the menu without the comment action', () => {
        expect(menuLayout()).toEqual([
          'menuitem',
          'menuitem',
          'menuitem',
          'divider',
          'menuitem',
          'divider',
          'menuitem',
        ]);
        expect(
          screen.queryByRole('menuitem', { name: TRANSLATIONS.platform.canvas.context.comment }),
        ).not.toBeInTheDocument();
      });
    });

    describe('WHEN a commenter opens its menu', () => {
      beforeEach(() => {
        usePermissionsStore.getState().setAccess('ws-1', 'user-1', COMMENT_ACCESS);
        render(<ContextMenu menu={nodeMenu('n1')} onClose={onClose} />);
      });

      test('THEN only the comment action is offered', () => {
        expect(menuLayout()).toEqual(['menuitem']);
        expect(menuItem(TRANSLATIONS.platform.canvas.context.comment)).toHaveFocus();
      });
    });
  });

  describe('GIVEN an owner opening the menu on a reference', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', FULL_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, { nodes: [referenceNode('r1')], edges: [], authors: {} });
      render(<ContextMenu menu={nodeMenu('r1')} onClose={onClose} />);
    });

    describe('WHEN the menu appears', () => {
      test('THEN opening the source and deleting the reference are offered as separate groups', () => {
        expect(menuLayout()).toEqual(['menuitem', 'divider', 'menuitem']);
        expect(menuItem(TRANSLATIONS.platform.canvas.context.openReferenced)).toBeInTheDocument();
        expect(menuItem(TRANSLATIONS.platform.canvas.context.deleteReference)).toBeInTheDocument();
      });
    });

    describe('WHEN the referenced node is opened', () => {
      beforeEach(() => {
        fireEvent.click(menuItem(TRANSLATIONS.platform.canvas.context.openReferenced));
      });

      test('THEN the source canvas is navigated to with the node in focus and the menu closes', () => {
        expect(router.push).toHaveBeenCalledExactlyOnceWith('/platform/ws-2/th-2?focus=ref&node=origin');
        expect(onClose).toHaveBeenCalledOnce();
      });
    });

    describe('WHEN the reference is deleted', () => {
      beforeEach(() => {
        fireEvent.click(menuItem(TRANSLATIONS.platform.canvas.context.deleteReference));
      });

      test('THEN the reference is gone', () => {
        expect(storedNode('r1')).toBeUndefined();
      });
    });
  });

  describe('GIVEN a reference somebody else added', () => {
    beforeEach(() => {
      useCanvasStore.getState().loadCanvas(THREAD_ID, { nodes: [referenceNode('r1')], edges: [], authors: {} });
    });

    describe('WHEN an editor opens its menu', () => {
      beforeEach(() => {
        usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
        render(<ContextMenu menu={nodeMenu('r1')} onClose={onClose} />);
      });

      test('THEN deleting the reference is offered as unavailable with the reason', () => {
        expect(menuItem(TRANSLATIONS.platform.canvas.context.deleteReference)).toHaveAttribute('aria-disabled', 'true');
        expect(menuItem(TRANSLATIONS.platform.canvas.context.deleteReference)).toHaveTextContent(
          TRANSLATIONS.platform.canvas.context.deleteNotAllowed,
        );
      });
    });

    describe('WHEN a viewer opens its menu', () => {
      beforeEach(() => {
        usePermissionsStore.getState().setAccess('ws-1', 'user-1', READONLY_ACCESS);
        render(<ContextMenu menu={nodeMenu('r1')} onClose={onClose} />);
      });

      test('THEN only opening the source is offered', () => {
        expect(menuLayout()).toEqual(['menuitem']);
        expect(menuItem(TRANSLATIONS.platform.canvas.context.openReferenced)).toBeInTheDocument();
      });
    });
  });

  describe('GIVEN an editor on a reference to a node in a thread they cannot see', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, { nodes: [hiddenReferenceNode('r1')], edges: [], authors: {} });
    });

    describe('WHEN the menu appears', () => {
      beforeEach(() => {
        render(<ContextMenu menu={nodeMenu('r1')} onClose={onClose} />);
      });

      test('THEN opening the source is offered as unavailable with the reason next to deleting', () => {
        expect(menuLayout()).toEqual(['menuitem', 'divider', 'menuitem']);
        expect(menuItem(TRANSLATIONS.platform.canvas.context.openReferenced)).toHaveAttribute('aria-disabled', 'true');
        expect(menuItem(TRANSLATIONS.platform.canvas.context.openReferenced)).toHaveTextContent(
          TRANSLATIONS.platform.canvas.reference.noAccess,
        );
        expect(menuItem(TRANSLATIONS.platform.canvas.context.deleteReference)).toBeInTheDocument();
      });
    });
  });

  describe('GIVEN the question on the canvas', () => {
    beforeEach(() => {
      useCanvasStore.getState().loadCanvas(THREAD_ID, { nodes: [questionNode('q')], edges: [], authors: {} });
    });

    describe('WHEN its author edits it from its menu', () => {
      beforeEach(() => {
        usePermissionsStore.getState().setAccess('ws-1', 'user-1', FULL_ACCESS);
        render(<ContextMenu menu={nodeMenu('q')} onClose={onClose} />);
        fireEvent.click(menuItem(TRANSLATIONS.platform.canvas.question.editLabel));
      });

      test('THEN the question enters editing and the menu closes', () => {
        expect(useCanvasStore.getState().editingNodeId).toBe('q');
        expect(onClose).toHaveBeenCalledOnce();
      });
    });

    describe('WHEN a commenter opens its menu and picks Comment', () => {
      beforeEach(() => {
        usePermissionsStore.getState().setAccess('ws-1', 'user-1', COMMENT_ACCESS);
        render(<ContextMenu menu={nodeMenu('q')} onClose={onClose} />);
        fireEvent.click(menuItem(TRANSLATIONS.platform.canvas.context.comment));
      });

      test('THEN the comments of the question open and the menu closes', () => {
        expect(useCanvasStore.getState().openCommentsNodeId).toBe('q');
        expect(onClose).toHaveBeenCalledOnce();
      });
    });

    describe('WHEN a viewer opens its menu', () => {
      beforeEach(() => {
        usePermissionsStore.getState().setAccess('ws-1', 'user-1', READONLY_ACCESS);
        render(<ContextMenu menu={nodeMenu('q')} onClose={onClose} />);
      });

      test('THEN nothing is rendered and the menu closes itself', () => {
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
        expect(onClose).toHaveBeenCalledOnce();
      });
    });
  });

  describe('GIVEN a question somebody else wrote', () => {
    beforeEach(() => {
      useCanvasStore.getState().loadCanvas(THREAD_ID, { nodes: [foreignQuestionNode('q')], edges: [], authors: {} });
    });

    describe('WHEN the workspace owner opens its menu', () => {
      beforeEach(() => {
        usePermissionsStore.getState().setAccess('ws-1', 'user-1', FULL_ACCESS);
        render(<ContextMenu menu={nodeMenu('q')} onClose={onClose} />);
      });

      test('THEN editing the question is not offered, only commenting', () => {
        expect(
          screen.queryByRole('menuitem', { name: new RegExp(TRANSLATIONS.platform.canvas.question.editLabel) }),
        ).not.toBeInTheDocument();
        expect(menuItem(TRANSLATIONS.platform.canvas.context.comment)).toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a canvas node whose data is malformed', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', FULL_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [{ ...canvasNode('n1'), data: { ...canvasNode('n1').data, comments: undefined as never } }],
        edges: [],
        authors: {},
      });
    });

    describe('WHEN the menu mounts', () => {
      beforeEach(() => {
        render(<ContextMenu menu={nodeMenu('n1')} onClose={onClose} />);
      });

      test('THEN nothing is rendered and the menu closes itself', () => {
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
        expect(onClose).toHaveBeenCalledOnce();
      });
    });
  });

  describe('GIVEN the author opening the menu on their own node', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore
        .getState()
        .loadCanvas(THREAD_ID, { nodes: [canvasNode('n1', { createdBy: 'user-1' })], edges: [], authors: {} });
      render(<ContextMenu menu={nodeMenu('n1')} onClose={onClose} />);
    });

    describe('WHEN they pick Edit', () => {
      beforeEach(() => {
        fireEvent.click(screen.getByRole('menuitem', { name: TRANSLATIONS.platform.canvas.context.edit }));
      });

      test('THEN the text of the node opens for editing and the menu closes', () => {
        expect(useCanvasStore.getState().editingNodeId).toBe('n1');
        expect(onClose).toHaveBeenCalledOnce();
      });
    });
  });

  describe('GIVEN an editor opening the menu on a node somebody else wrote', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', FULL_ACCESS);
      useCanvasStore
        .getState()
        .loadCanvas(THREAD_ID, { nodes: [canvasNode('n1', { createdBy: 'user-2' })], edges: [], authors: {} });
    });

    describe('WHEN the menu appears', () => {
      beforeEach(() => {
        render(<ContextMenu menu={nodeMenu('n1')} onClose={onClose} />);
      });

      test('THEN Edit is not offered', () => {
        expect(
          screen.queryByRole('menuitem', { name: TRANSLATIONS.platform.canvas.context.edit }),
        ).not.toBeInTheDocument();
      });
    });
  });

  describe('GIVEN an editor opening the menu on the empty pane by touch', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', FULL_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, { nodes: [], edges: [], authors: {} });
      render(
        <ContextMenu
          menu={{ type: 'pane', x: 40, y: 60, flowX: 120, flowY: 80 }}
          shouldEditNewNode
          onClose={onClose}
        />,
      );
    });

    describe('WHEN a node is added from the menu', () => {
      beforeEach(() => {
        fireEvent.click(menuItem(TRANSLATIONS.platform.canvas.context.addNode));
      });

      test('THEN the new node opens for writing', () => {
        expect(useCanvasStore.getState().nodes[0]).toMatchObject({ position: { x: 120, y: 80 } });
        expect(useCanvasStore.getState().editingNodeId).toBe(useCanvasStore.getState().nodes[0]?.id);
      });
    });
  });
});
