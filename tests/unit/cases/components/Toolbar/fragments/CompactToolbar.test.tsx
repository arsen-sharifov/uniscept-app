import { act, fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { IWorkspaceAccess, TCanvasExportOutcome, TCanvasNode, TReferenceNode } from '@interfaces';

import { OPEN_NODE_MENU, THREAD_ID, canvasNode, hiddenReferenceNode, selected } from '@mocks/canvas';
import { EXPORT_THREAD_NAME } from '@mocks/canvasExport';
import { TRANSLATIONS } from '@mocks/i18n';
import { EDIT_ACCESS } from '@mocks/roles';
import { CANVAS_TOOL_GROUPS, COMPACT_BAR_NAMES, VIEWER_TOOL_GROUPS } from '@mocks/toolbar';
import { CompactToolbar } from '@/components/Toolbar/fragments';
import { exportCanvas } from '@/lib/canvas/export';
import { useOnboardingStore } from '@/lib/onboarding';
import { useCanvasStore, usePermissionsStore } from '@/lib/stores';

vi.mock('next/navigation', () => import('@mocks/navigation'));
vi.mock('@/i18n', () => import('@mocks/i18n'));
vi.mock('@/lib/badges', () => import('@mocks/badges'));
vi.mock('@/lib/events', () => import('@mocks/events'));
vi.mock('@/lib/canvas/export', () => import('@mocks/canvasExport'));

const { bar, context, export: exportCopy, reference, tools } = TRANSLATIONS.platform.canvas;
const { menuGuides, menuShortcuts } = TRANSLATIONS.platform.onboarding;

const root = document.createElement('div');
root.dataset.canvasThread = THREAD_ID;

const tourCard = document.createElement('div');
tourCard.dataset.tourCard = '';

const noteField = document.createElement('input');

const onToolClick = vi.fn();
const onShortcuts = vi.fn();

const button = (name: string) => screen.getByRole('button', { name });
const menuItem = (name: string | RegExp) => screen.getByRole('menuitem', { name });
const readNames = (role: 'button' | 'group' | 'menuitem') =>
  screen.getAllByRole(role).map((element) => element.getAttribute('aria-label') ?? element.textContent);

const openSheet = () => fireEvent.click(button(bar.tools), { detail: 1 });

const openExport = () => {
  openSheet();
  fireEvent.click(menuItem(exportCopy.label));
};

const exportPng = async () => {
  openExport();
  fireEvent.click(menuItem(/PNG/));
  await act(async () => {
    await vi.dynamicImportSettled();
  });
};

const openCanvas = (nodes: (TCanvasNode | TReferenceNode)[], access: IWorkspaceAccess = EDIT_ACCESS) => {
  usePermissionsStore.getState().setAccess('ws-1', 'user-1', access);
  useCanvasStore.setState({ hydrated: true, threadId: THREAD_ID, nodes, edges: [] });
};

const renderBar = (props: Partial<ComponentProps<typeof CompactToolbar>> = {}) =>
  render(
    <CompactToolbar
      threadId={THREAD_ID}
      threadName={EXPORT_THREAD_NAME}
      groups={CANVAS_TOOL_GROUPS}
      pendingGroups={[]}
      activeTool="select"
      onToolClick={onToolClick}
      onShortcuts={onShortcuts}
      {...props}
    />,
  );

beforeEach(() => {
  document.body.append(root, tourCard);
});

afterEach(() => {
  root.remove();
  tourCard.remove();
  noteField.remove();
  useCanvasStore.getState().clearCanvas();
  usePermissionsStore.getState().clearAccess();
  useOnboardingStore.getState().forget();
});

describe('CompactToolbar', () => {
  describe('GIVEN an editor with nothing selected', () => {
    beforeEach(() => {
      openCanvas([canvasNode('n1')]);
      useOnboardingStore.setState({ hint: 'afterTour' });
      renderBar();
    });

    describe('WHEN the bar renders', () => {
      test('THEN it offers the frequent tools and a way to the rest', () => {
        expect(readNames('button')).toEqual(COMPACT_BAR_NAMES);
      });
    });

    describe('WHEN a tool of the bar is tapped', () => {
      beforeEach(() => {
        fireEvent.click(button(tools.items.addNode.label));
      });

      test('THEN the tap is reported with the tool id', () => {
        expect(onToolClick).toHaveBeenCalledExactlyOnceWith('add-node');
      });
    });

    describe('WHEN the tools open', () => {
      beforeEach(() => {
        openSheet();
      });

      test('THEN every other tool, the export and the help are offered', () => {
        expect(readNames('menuitem')).toEqual([
          tools.items.select.label,
          tools.items.pan.label,
          tools.items.zoomIn.label,
          tools.items.zoomOut.label,
          tools.items.addNode.label,
          tools.items.connect.label,
          tools.items.connectObjection.label,
          tools.items.delete.label,
          tools.items.validPath.label,
          tools.items.invalidPath.label,
          tools.items.answer.label,
          tools.items.crossReference.label,
          exportCopy.label,
          menuShortcuts,
          menuGuides,
        ]);
      });

      test('THEN a tool alone in its group joins the last group', () => {
        expect(readNames('group')).toEqual([tools.groups.navigate, tools.groups.build, tools.groups.decide, bar.more]);
        expect(screen.getByRole('group', { name: bar.more })).toContainElement(
          menuItem(tools.items.crossReference.label),
        );
      });

      test('THEN the active tool is marked', () => {
        expect(menuItem(tools.items.select.label)).toHaveAttribute('aria-current', 'true');
        expect(menuItem(tools.items.pan.label)).not.toHaveAttribute('aria-current');
      });

      test('THEN the hint about the tour goes away', () => {
        expect(useOnboardingStore.getState().hint).toBeNull();
      });
    });

    describe('WHEN a tool is picked from the open tools', () => {
      beforeEach(() => {
        openSheet();
        fireEvent.click(menuItem(tools.items.pan.label));
      });

      test('THEN the tool is reported and the tools close', () => {
        expect(onToolClick).toHaveBeenCalledExactlyOnceWith('pan');
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      });
    });

    describe('WHEN the canvas is touched while the tools are open', () => {
      beforeEach(() => {
        openSheet();
        fireEvent.pointerDown(document.body);
      });

      test('THEN they close', () => {
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      });
    });

    describe('WHEN the card of the tour is touched while the tools are open', () => {
      beforeEach(() => {
        openSheet();
        fireEvent.pointerDown(tourCard);
      });

      test('THEN they stay open for the step that needs them', () => {
        expect(screen.getByRole('menu')).toBeInTheDocument();
      });
    });

    describe('WHEN the open tools are closed with Escape', () => {
      beforeEach(() => {
        openSheet();
        fireEvent.keyDown(window, { key: 'Escape' });
      });

      test('THEN focus returns to their button', () => {
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
        expect(button(bar.tools)).toHaveFocus();
      });
    });

    describe('WHEN the guides are picked', () => {
      beforeEach(() => {
        openSheet();
        fireEvent.click(menuItem(menuGuides));
      });

      test('THEN the list of guides opens instead of the tools', () => {
        expect(useOnboardingStore.getState().pickerOpen).toBe(true);
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      });
    });

    describe('WHEN the keyboard shortcuts are picked', () => {
      beforeEach(() => {
        openSheet();
        fireEvent.click(menuItem(menuShortcuts));
      });

      test('THEN they are asked for', () => {
        expect(onShortcuts).toHaveBeenCalledOnce();
      });
    });

    describe('WHEN the export opens', () => {
      beforeEach(() => {
        openExport();
      });

      test('THEN the formats replace the tools in the same sheet', () => {
        expect(screen.getAllByRole('menuitem')).toHaveLength(4);
        expect(menuItem(/PNG/)).toBeInTheDocument();
        expect(menuItem(new RegExp(bar.back))).toBeInTheDocument();
      });
    });

    describe('WHEN the export is left', () => {
      beforeEach(() => {
        openExport();
        fireEvent.click(menuItem(new RegExp(bar.back)));
      });

      test('THEN the tools are back', () => {
        expect(menuItem(tools.items.pan.label)).toBeInTheDocument();
      });
    });

    describe('WHEN the sheet closes on the export and opens again', () => {
      beforeEach(() => {
        openExport();
        openSheet();
        openSheet();
      });

      test('THEN it starts from the tools', () => {
        expect(menuItem(tools.items.pan.label)).toBeInTheDocument();
      });
    });

    describe('WHEN a format is chosen and the export succeeds', () => {
      beforeEach(async () => {
        vi.mocked(exportCanvas).mockResolvedValue('downloaded');
        await exportPng();
      });

      test('THEN the canvas is exported and the sheet closes', () => {
        expect(exportCanvas).toHaveBeenCalledExactlyOnceWith(root, EXPORT_THREAD_NAME, 'png');
        expect(screen.queryByRole('menu')).not.toBeInTheDocument();
      });
    });

    describe('WHEN the canvas is too large for the chosen format', () => {
      beforeEach(async () => {
        vi.mocked(exportCanvas).mockResolvedValue('too-large');
        await exportPng();
      });

      test('THEN the sheet stays open and says what to do', () => {
        expect(screen.getByRole('status')).toHaveTextContent(exportCopy.tooLarge);
      });
    });
  });

  describe('GIVEN an export that takes a while', () => {
    let finishExport: () => Promise<void>;

    beforeEach(async () => {
      const outcome = Promise.withResolvers<TCanvasExportOutcome>();
      vi.mocked(exportCanvas).mockReturnValue(outcome.promise);
      finishExport = () =>
        act(async () => {
          outcome.resolve('downloaded');
          await outcome.promise;
        });

      document.body.append(noteField);
      openCanvas([canvasNode('n1')]);
      renderBar();
      await exportPng();
    });

    describe('WHEN it is left for a text field before it finishes', () => {
      beforeEach(async () => {
        fireEvent.pointerDown(document.body);
        noteField.focus();
        await finishExport();
      });

      test('THEN the field keeps the focus', () => {
        expect(noteField).toHaveFocus();
      });
    });

    describe('WHEN it is closed with Escape before it finishes', () => {
      beforeEach(() => {
        fireEvent.keyDown(window, { key: 'Escape' });
      });

      test('THEN focus returns to the tools at once', () => {
        expect(button(bar.tools)).toHaveFocus();
      });
    });

    describe('WHEN the tools are opened again before it finishes', () => {
      beforeEach(async () => {
        openSheet();
        openSheet();
        await finishExport();
      });

      test('THEN they stay open', () => {
        expect(menuItem(tools.items.pan.label)).toBeInTheDocument();
      });
    });
  });

  describe('GIVEN an editor who works with the keyboard', () => {
    beforeEach(() => {
      openCanvas([canvasNode('n1')]);
      renderBar();
      fireEvent.click(button(bar.tools), { detail: 0 });
    });

    describe('WHEN the export opens', () => {
      beforeEach(() => {
        fireEvent.click(menuItem(exportCopy.label), { detail: 0 });
      });

      test('THEN the focus moves to its first item', () => {
        expect(menuItem(new RegExp(bar.back))).toHaveFocus();
      });
    });

    describe('WHEN the export is left', () => {
      beforeEach(() => {
        fireEvent.click(menuItem(exportCopy.label), { detail: 0 });
        fireEvent.click(menuItem(new RegExp(bar.back)), { detail: 0 });
      });

      test('THEN the focus moves to the first of the tools', () => {
        expect(menuItem(tools.items.select.label)).toHaveFocus();
      });
    });
  });

  describe('GIVEN an editor on an empty canvas', () => {
    beforeEach(() => {
      openCanvas([]);
      renderBar();
    });

    describe('WHEN the tools open', () => {
      beforeEach(() => {
        openSheet();
      });

      test('THEN there is nothing to export yet', () => {
        expect(menuItem(exportCopy.label)).toHaveAttribute('aria-disabled', 'true');
      });
    });

    describe('WHEN the export is picked', () => {
      beforeEach(() => {
        openExport();
      });

      test('THEN the tools stay in place', () => {
        expect(menuItem(tools.items.pan.label)).toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a bar outside of a thread', () => {
    beforeEach(() => {
      renderBar({ threadId: undefined, threadName: undefined });
    });

    describe('WHEN the tools open', () => {
      beforeEach(() => {
        openSheet();
      });

      test('THEN the export is not offered', () => {
        expect(screen.queryByRole('menuitem', { name: exportCopy.label })).not.toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a viewer', () => {
    beforeEach(() => {
      renderBar({ groups: VIEWER_TOOL_GROUPS });
    });

    describe('WHEN the bar renders', () => {
      test('THEN it offers the ways to move around the canvas', () => {
        expect(readNames('button')).toEqual([
          tools.items.select.label,
          tools.items.pan.label,
          tools.items.zoomIn.label,
          tools.items.zoomOut.label,
          bar.tools,
        ]);
      });
    });

    describe('WHEN the tools are opened with the keyboard', () => {
      beforeEach(() => {
        fireEvent.click(button(bar.tools), { detail: 0 });
      });

      test('THEN the focus moves to the first of them although it is unavailable', () => {
        expect(menuItem(tools.items.undo.label)).toHaveFocus();
        expect(menuItem(tools.items.undo.label)).toHaveAttribute('aria-disabled', 'true');
      });
    });
  });

  describe('GIVEN an editor with a picked tool', () => {
    beforeEach(() => {
      openCanvas([selected(canvasNode('n1', { createdBy: 'user-1' })), canvasNode('n2')]);
      renderBar({ activeTool: 'connect' });
    });

    describe('WHEN the bar renders', () => {
      test('THEN a strip above it names the tool and says what to tap', () => {
        expect(screen.getByRole('status')).toHaveTextContent(tools.items.connect.label);
        expect(screen.getByRole('status')).toHaveTextContent(tools.items.connect.touchHint);
      });

      test('THEN every tool keeps its place and the strip offers a way out', () => {
        expect(readNames('button')).toEqual([...COMPACT_BAR_NAMES, bar.leaveTool]);
      });

      test('THEN the picked tool is the pressed one', () => {
        expect(button(tools.items.connect.label)).toHaveAttribute('aria-pressed', 'true');
        expect(button(tools.items.addNode.label)).toHaveAttribute('aria-pressed', 'false');
      });
    });

    describe('WHEN the first node of a connection is chosen', () => {
      beforeEach(() => {
        act(() => useCanvasStore.getState().setPendingConnection('n1'));
      });

      test('THEN it asks for the second one', () => {
        expect(screen.getByRole('status')).toHaveTextContent(bar.secondNode);
      });
    });

    describe('WHEN the tool is left', () => {
      beforeEach(() => {
        fireEvent.click(button(bar.leaveTool));
      });

      test('THEN the selection tool is asked for', () => {
        expect(onToolClick).toHaveBeenCalledExactlyOnceWith('select');
      });
    });

    describe('WHEN the picked tool is tapped again', () => {
      beforeEach(() => {
        fireEvent.click(button(tools.items.connect.label));
      });

      test('THEN it is put away', () => {
        expect(onToolClick).toHaveBeenCalledExactlyOnceWith('select');
      });
    });

    describe('WHEN the other tools open', () => {
      beforeEach(() => {
        openSheet();
      });

      test('THEN the strip makes room for them', () => {
        expect(screen.queryByRole('status')).not.toBeInTheDocument();
      });
    });

    describe('WHEN the undo is tapped', () => {
      beforeEach(() => {
        fireEvent.click(button(tools.items.undo.label));
      });

      test('THEN the undo is reported', () => {
        expect(onToolClick).toHaveBeenCalledExactlyOnceWith('undo');
      });
    });
  });

  describe('GIVEN an editor with their own node selected', () => {
    beforeEach(() => {
      openCanvas([selected(canvasNode('n1', { createdBy: 'user-1' }))]);
      renderBar();
    });

    describe('WHEN the bar renders', () => {
      test('THEN the actions of the node come in a strip and every tool keeps its place', () => {
        expect(readNames('button')).toEqual([
          ...COMPACT_BAR_NAMES,
          context.edit,
          context.comment,
          context.markValid,
          context.markInvalid,
          context.markAnswer,
          tools.items.connectObjection.label,
          context.duplicate,
          context.delete,
          bar.clearSelection,
        ]);
      });
    });

    describe('WHEN the text is edited', () => {
      beforeEach(() => {
        fireEvent.click(button(context.edit));
      });

      test('THEN the editor of the node opens and the strip leaves the canvas to it', () => {
        expect(useCanvasStore.getState().editingNodeId).toBe('n1');
        expect(screen.queryByRole('button', { name: context.edit })).not.toBeInTheDocument();
      });
    });

    describe('WHEN the menu of the canvas opens', () => {
      beforeEach(() => {
        act(() => useCanvasStore.getState().setContextMenu(OPEN_NODE_MENU));
      });

      test('THEN the strip leaves the screen to it', () => {
        expect(screen.queryByRole('button', { name: context.edit })).not.toBeInTheDocument();
      });
    });

    describe('WHEN a verdict is picked', () => {
      beforeEach(() => {
        fireEvent.click(button(context.markValid));
      });

      test('THEN the node gets it and its action offers to take it back', () => {
        expect(useCanvasStore.getState().nodes[0]?.data.status).toBe('valid');
        expect(button(context.unmarkValid)).toBeInTheDocument();
      });
    });

    describe('WHEN a connection is picked', () => {
      beforeEach(() => {
        fireEvent.click(button(tools.items.connect.label));
      });

      test('THEN it starts from the node', () => {
        expect(onToolClick).toHaveBeenCalledExactlyOnceWith('connect');
        expect(useCanvasStore.getState().pendingConnection).toBe('n1');
      });
    });

    describe('WHEN the selection is cleared', () => {
      beforeEach(() => {
        fireEvent.click(button(bar.clearSelection));
      });

      test('THEN only the tools are left', () => {
        expect(readNames('button')).toEqual(COMPACT_BAR_NAMES);
      });
    });
  });

  describe('GIVEN an editor with a node of someone else selected', () => {
    beforeEach(() => {
      openCanvas([selected(canvasNode('n1', { createdBy: 'user-2' }))]);
      renderBar();
    });

    describe('WHEN the bar renders', () => {
      test('THEN the deletion is blocked and the reason is written out', () => {
        expect(button(context.delete)).toBeDisabled();
        expect(screen.getByText(context.deleteNotAllowed)).toBeInTheDocument();
      });
    });
  });

  describe('GIVEN an editor with a selected reference of someone else to a node they cannot open', () => {
    beforeEach(() => {
      openCanvas([selected(hiddenReferenceNode('r1', { createdBy: 'user-2' }))]);
      renderBar();
    });

    describe('WHEN the bar renders', () => {
      test('THEN opening and deleting are blocked and each has its reason written out next to it', () => {
        expect(button(context.openReferenced)).toBeDisabled();
        expect(button(context.openReferenced).nextElementSibling).toHaveTextContent(reference.noAccess);
        expect(button(context.deleteReference)).toBeDisabled();
        expect(button(context.deleteReference).nextElementSibling).toHaveTextContent(context.deleteNotAllowed);
      });
    });
  });

  describe('GIVEN tools that are still loading', () => {
    beforeEach(() => {
      renderBar({ pendingGroups: CANVAS_TOOL_GROUPS });
    });

    describe('WHEN the bar renders', () => {
      test('THEN no tool is offered yet', () => {
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
      });
    });
  });
});
