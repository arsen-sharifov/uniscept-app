import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { THREAD_ID, canvasNode } from '@mocks/canvas';
import { TRANSLATIONS } from '@mocks/i18n';
import { COMMENT_ACCESS, EDIT_ACCESS, READONLY_ACCESS } from '@mocks/roles';
import { useToolbar } from '@/components/Toolbar/hooks';
import { ECanvasTool } from '@/components/tools';
import { useCanvasStore, usePermissionsStore } from '@/lib/stores';

vi.mock('@/i18n', () => import('@mocks/i18n'));

const onLeave = vi.fn();

let toolbar: { current: ReturnType<typeof useToolbar> };
let field: HTMLTextAreaElement;

afterEach(() => {
  useCanvasStore.getState().clearCanvas();
  usePermissionsStore.getState().clearAccess();
});

describe('useToolbar', () => {
  describe('GIVEN an editor on a freshly loaded canvas', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('n1', { createdBy: 'user-1' })],
        edges: [],
        authors: {},
      });
      toolbar = renderHook(() => useToolbar()).result;
    });

    describe('WHEN the toolbar renders', () => {
      test('THEN all five groups assemble in canonical order with translated labels', () => {
        expect(toolbar.current.groups.map((group) => ({ id: group.id, label: group.label }))).toEqual([
          { id: 'navigate', label: TRANSLATIONS.platform.canvas.tools.groups.navigate },
          { id: 'history', label: TRANSLATIONS.platform.canvas.tools.groups.history },
          { id: 'build', label: TRANSLATIONS.platform.canvas.tools.groups.build },
          { id: 'decide', label: TRANSLATIONS.platform.canvas.tools.groups.decide },
          { id: 'link', label: TRANSLATIONS.platform.canvas.tools.groups.link },
        ]);
      });

      test('THEN the select tool is active and no group waits for loading', () => {
        expect(toolbar.current.activeTool).toBe(ECanvasTool.Select);
        expect(toolbar.current.pendingGroups).toEqual([]);
      });

      test('THEN only the history tools are disabled', () => {
        const disabledByTool = Object.fromEntries(
          toolbar.current.groups.flatMap((group) => group.tools.map((tool) => [tool.id, tool.disabled] as const)),
        );

        expect(disabledByTool).toEqual({
          [ECanvasTool.Select]: false,
          [ECanvasTool.Pan]: false,
          [ECanvasTool.ZoomIn]: false,
          [ECanvasTool.ZoomOut]: false,
          [ECanvasTool.Undo]: true,
          [ECanvasTool.Redo]: true,
          [ECanvasTool.AddNode]: false,
          [ECanvasTool.Connect]: false,
          [ECanvasTool.ConnectObjection]: false,
          [ECanvasTool.Delete]: false,
          [ECanvasTool.ValidPath]: false,
          [ECanvasTool.InvalidPath]: false,
          [ECanvasTool.Answer]: false,
          [ECanvasTool.CrossReference]: false,
        });
      });
    });

    describe('WHEN a canvas tool is clicked', () => {
      beforeEach(() => {
        act(() => toolbar.current.handleToolClick(ECanvasTool.AddNode));
      });

      test('THEN the active tool switches in the hook and the store', () => {
        expect(toolbar.current.activeTool).toBe(ECanvasTool.AddNode);
        expect(useCanvasStore.getState().activeTool).toBe(ECanvasTool.AddNode);
      });
    });

    describe('WHEN a non-tool id is clicked', () => {
      beforeEach(() => {
        act(() => toolbar.current.handleToolClick('help'));
      });

      test('THEN the active tool stays on select', () => {
        expect(toolbar.current.activeTool).toBe(ECanvasTool.Select);
        expect(useCanvasStore.getState().activeTool).toBe(ECanvasTool.Select);
      });
    });

    describe('WHEN the middle pan engages', () => {
      beforeEach(() => {
        act(() => useCanvasStore.getState().setMiddlePan(true));
      });

      test('THEN the pan tool shows active while the stored tool stays select', () => {
        expect(toolbar.current.activeTool).toBe(ECanvasTool.Pan);
        expect(useCanvasStore.getState().activeTool).toBe(ECanvasTool.Select);
      });
    });
  });

  describe('GIVEN an editor whose text field keeps the focus when a button is tapped', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.getState().setEditingNodeId('n1');
      toolbar = renderHook(() => useToolbar()).result;
      field = document.createElement('textarea');
      field.addEventListener('blur', () => onLeave(useCanvasStore.getState().editingNodeId));
      document.body.append(field);
      field.focus();
    });

    afterEach(() => {
      field.remove();
    });

    describe('WHEN a canvas tool is tapped', () => {
      beforeEach(() => {
        act(() => toolbar.current.handleToolClick(ECanvasTool.AddNode));
      });

      test('THEN the field is left while its node is still being edited', () => {
        expect(onLeave).toHaveBeenCalledExactlyOnceWith('n1');
        expect(useCanvasStore.getState().editingNodeId).toBeNull();
      });
    });
  });

  describe('GIVEN an editor who renamed a node on the canvas', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('n1', { createdBy: 'user-1' })],
        edges: [],
        authors: {},
      });
      toolbar = renderHook(() => useToolbar()).result;
      act(() => useCanvasStore.getState().updateNodeLabel('n1', 'Renamed'));
    });

    describe('WHEN the history availability is inspected', () => {
      test('THEN undo enables while redo stays disabled', () => {
        const historyGroup = toolbar.current.groups.find((group) => group.id === 'history');

        expect(historyGroup?.tools).toEqual([
          expect.objectContaining({ id: ECanvasTool.Undo, disabled: false }),
          expect.objectContaining({ id: ECanvasTool.Redo, disabled: true }),
        ]);
      });
    });

    describe('WHEN the undo tool is clicked', () => {
      beforeEach(() => {
        act(() => toolbar.current.handleToolClick(ECanvasTool.Undo));
      });

      test('THEN the rename rolls back', () => {
        expect(useCanvasStore.getState().nodes[0]).toMatchObject({ data: { label: 'Node n1' } });
      });

      test('THEN redo enables while undo disables', () => {
        const historyGroup = toolbar.current.groups.find((group) => group.id === 'history');

        expect(historyGroup?.tools).toEqual([
          expect.objectContaining({ id: ECanvasTool.Undo, disabled: true }),
          expect.objectContaining({ id: ECanvasTool.Redo, disabled: false }),
        ]);
      });
    });

    describe('WHEN the undo and the redo tools are clicked in turn', () => {
      beforeEach(() => {
        act(() => toolbar.current.handleToolClick(ECanvasTool.Undo));
        act(() => toolbar.current.handleToolClick(ECanvasTool.Redo));
      });

      test('THEN the rename returns', () => {
        expect(useCanvasStore.getState().nodes[0]).toMatchObject({ data: { label: 'Renamed' } });
      });

      test('THEN undo enables while redo disables', () => {
        const historyGroup = toolbar.current.groups.find((group) => group.id === 'history');

        expect(historyGroup?.tools).toEqual([
          expect.objectContaining({ id: ECanvasTool.Undo, disabled: false }),
          expect.objectContaining({ id: ECanvasTool.Redo, disabled: true }),
        ]);
      });
    });
  });

  describe('GIVEN a workspace that is still loading', () => {
    beforeEach(() => {
      toolbar = renderHook(() => useToolbar(true)).result;
    });

    describe('WHEN the toolbar renders', () => {
      test('THEN every group waits as a placeholder', () => {
        expect(toolbar.current.pendingGroups.map((group) => group.id)).toEqual([
          'navigate',
          'history',
          'build',
          'decide',
          'link',
        ]);
      });
    });
  });

  describe('GIVEN a workspace whose grants are still being resolved', () => {
    beforeEach(() => {
      usePermissionsStore.getState().clearAccess('ws-1');
      toolbar = renderHook(() => useToolbar()).result;
    });

    describe('WHEN the grants arrive', () => {
      beforeEach(() => {
        act(() => usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS));
      });

      test('THEN the placeholder groups give way to the tools', () => {
        expect(toolbar.current.pendingGroups).toEqual([]);
        expect(toolbar.current.groups).toHaveLength(5);
      });
    });

    describe('WHEN the toolbar renders before the grants arrive', () => {
      test('THEN the groups wait as placeholders', () => {
        expect(toolbar.current.pendingGroups).toHaveLength(5);
      });
    });
  });

  describe('GIVEN a viewer without canvas edit access', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', READONLY_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('n1', { createdBy: 'user-2' })],
        edges: [],
        authors: {},
      });
      toolbar = renderHook(() => useToolbar()).result;
    });

    describe('WHEN the toolbar renders', () => {
      test('THEN the edit groups are filtered out', () => {
        expect(toolbar.current.groups.map((group) => group.id)).toEqual(['navigate', 'history']);
      });

      test('THEN the shortcuts sheet leaves out text formatting', () => {
        expect(toolbar.current.shortcutGroups).toBe(toolbar.current.groups);
      });

      test('THEN the navigation tools stay enabled while the history tools disable', () => {
        const disabledByTool = Object.fromEntries(
          toolbar.current.groups.flatMap((group) => group.tools.map((tool) => [tool.id, tool.disabled] as const)),
        );

        expect(disabledByTool).toEqual({
          [ECanvasTool.Select]: false,
          [ECanvasTool.Pan]: false,
          [ECanvasTool.ZoomIn]: false,
          [ECanvasTool.ZoomOut]: false,
          [ECanvasTool.Undo]: true,
          [ECanvasTool.Redo]: true,
        });
      });
    });
  });

  describe('GIVEN an editor reading the shortcuts sheet', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      toolbar = renderHook(() => useToolbar()).result;
    });

    describe('WHEN the shortcuts sheet groups are read', () => {
      test('THEN text formatting follows the tool groups', () => {
        expect(toolbar.current.shortcutGroups.map((group) => group.id)).toEqual([
          ...toolbar.current.groups.map((group) => group.id),
          'text',
        ]);
      });
    });
  });

  describe('GIVEN a commenter who cannot edit the canvas', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', COMMENT_ACCESS);
      toolbar = renderHook(() => useToolbar()).result;
    });

    describe('WHEN the shortcuts sheet groups are read', () => {
      test('THEN text formatting is still listed for comments', () => {
        expect(toolbar.current.shortcutGroups.at(-1)?.label).toBe(
          TRANSLATIONS.platform.canvas.formatting.shortcutsGroup,
        );
      });
    });
  });
});
