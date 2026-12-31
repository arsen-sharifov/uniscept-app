import { DndContext } from '@dnd-kit/core';
import { SortableContext } from '@dnd-kit/sortable';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { IFlattenedItem } from '@interfaces';
import { COARSE_POINTER_QUERY, MAX_NAME_LENGTH } from '@constants';
import { stubMediaQueries } from '@mocks/browser';
import { TRANSLATIONS, translate } from '@mocks/i18n';
import { inlineEdit, BRANCHING_ROWS, DETACHED_ROWS, MIXED_ROWS } from '@mocks/sidebar';
import { SortableNavItem } from '@/components/Sidebar/fragments/dnd';
import { usePermissionsStore } from '@/lib/stores';

vi.mock('@/i18n', () => import('@mocks/i18n'));

const onItemClick = vi.fn();
const onToggleCollapse = vi.fn();
const onCreateThread = vi.fn();
const onCreateFolder = vi.fn();
const onRequestDelete = vi.fn();
const onRequestMove = vi.fn();
const startEditing = vi.fn();
const onDragStart = vi.fn();

const row = (id: string, rows = MIXED_ROWS): IFlattenedItem => rows.find((item) => item.id === id) as IFlattenedItem;

const renderRow = (item: IFlattenedItem, overrides: Partial<Parameters<typeof SortableNavItem>[0]> = {}) =>
  render(
    <DndContext onDragStart={onDragStart}>
      <SortableContext items={[item.id]}>
        <SortableNavItem
          item={item}
          isActivelyDragged={false}
          isSelected={false}
          isBulkDragActive={false}
          edit={inlineEdit({ editValue: item.name, startEditing })}
          onItemClick={onItemClick}
          onRequestDelete={onRequestDelete}
          onCreateThread={onCreateThread}
          onCreateFolder={onCreateFolder}
          onToggleCollapse={onToggleCollapse}
          dropIndicator={null}
          dropDepth={null}
          isDragActive={false}
          {...overrides}
        />
      </SortableContext>
    </DndContext>,
  );

const treeItem = () => screen.getByRole('treeitem');

const grip = () => screen.queryByRole('button', { name: TRANSLATIONS.platform.sidebar.dragToReorder });

const action = (title: string) => screen.queryByTitle(title);

const moreButton = (name: string) =>
  screen.getByRole('button', { name: translate('platform.sidebar.rowActions', { name }) });

const menuItems = () =>
  within(screen.getByRole('dialog'))
    .getAllByRole('button')
    .map((item) => item.textContent);

afterEach(() => {
  usePermissionsStore.getState().clearAccess();
  vi.unstubAllGlobals();
});

describe('SortableNavItem', () => {
  describe('GIVEN a resolved thread row for a structure manager', () => {
    beforeEach(() => {
      usePermissionsStore.setState({ canManageStructure: true });
      renderRow(row('t2'));
    });

    describe('WHEN it renders', () => {
      test('THEN the drag grip is a native button beside the tree item rather than inside it', () => {
        expect(grip()?.tagName).toBe('BUTTON');
        expect(treeItem()).not.toContainElement(grip());
      });

      test('THEN the resolved mark shows next to the name', () => {
        expect(treeItem()).toContainElement(screen.getByLabelText(TRANSLATIONS.platform.sidebar.resolved));
      });
    });

    describe('WHEN the row is clicked', () => {
      beforeEach(() => {
        fireEvent.click(treeItem());
      });

      test('THEN the thread is opened', () => {
        expect(onItemClick).toHaveBeenCalledExactlyOnceWith('t2', expect.anything());
        expect(onToggleCollapse).not.toHaveBeenCalled();
      });
    });

    describe('WHEN the grip is clicked with the pointer without dragging', () => {
      beforeEach(() => {
        fireEvent.click(grip()!, { detail: 1 });
      });

      test('THEN the click still opens the thread', () => {
        expect(onItemClick).toHaveBeenCalledExactlyOnceWith('t2', expect.anything());
      });
    });

    describe('WHEN the focused grip receives a keyboard click', () => {
      beforeEach(() => {
        fireEvent.click(grip()!, { detail: 0 });
      });

      test('THEN the thread is not opened', () => {
        expect(onItemClick).not.toHaveBeenCalled();
        expect(onToggleCollapse).not.toHaveBeenCalled();
      });
    });

    describe('WHEN the rename action is clicked', () => {
      beforeEach(() => {
        fireEvent.click(action(TRANSLATIONS.platform.sidebar.rename)!);
      });

      test('THEN rename starts without opening the thread', () => {
        expect(startEditing).toHaveBeenCalledExactlyOnceWith('t2', 'Thread t2');
        expect(onItemClick).not.toHaveBeenCalled();
      });
    });

    describe('WHEN the delete action is clicked', () => {
      beforeEach(() => {
        fireEvent.click(action(TRANSLATIONS.platform.sidebar.delete)!);
      });

      test('THEN deletion is requested without opening the thread', () => {
        expect(onRequestDelete).toHaveBeenCalledExactlyOnceWith('t2', 'Thread t2', 'thread');
        expect(onItemClick).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN a structure manager pressing on a thread row', () => {
    beforeEach(() => {
      vi.useFakeTimers();
      usePermissionsStore.setState({ canManageStructure: true });
      renderRow(row('t2'));
    });

    afterEach(() => {
      fireEvent.pointerUp(document);
      fireEvent.keyDown(document, { code: 'Escape' });
      vi.runOnlyPendingTimers();
      vi.useRealTimers();
    });

    describe('WHEN the press lands on the grip', () => {
      beforeEach(() => {
        fireEvent.pointerDown(grip()!, { isPrimary: true, button: 0 });
      });

      test('THEN a drag starts', () => {
        expect(onDragStart).toHaveBeenCalledOnce();
      });
    });

    describe('WHEN the focused grip is activated with the keyboard', () => {
      beforeEach(() => {
        grip()!.focus();
        fireEvent.keyDown(grip()!, { code: 'Enter', key: 'Enter' });
        fireEvent.click(grip()!, { detail: 0 });
      });

      test('THEN only the keyboard drag starts and the thread stays closed', () => {
        expect(onDragStart).toHaveBeenCalledOnce();
        expect(onItemClick).not.toHaveBeenCalled();
      });
    });

    describe('WHEN the press lands on a row action', () => {
      beforeEach(() => {
        fireEvent.pointerDown(action(TRANSLATIONS.platform.sidebar.rename)!, { isPrimary: true, button: 0 });
      });

      test('THEN no drag starts', () => {
        expect(onDragStart).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN an expanded folder row for a structure manager', () => {
    beforeEach(() => {
      usePermissionsStore.setState({ canManageStructure: true });
      renderRow(row('f1'));
    });

    describe('WHEN it renders', () => {
      test('THEN it reports its open state and offers a new thread and a new folder inside it', () => {
        expect(treeItem()).toHaveAttribute('aria-expanded', 'true');
        expect(action(TRANSLATIONS.platform.sidebar.newThread)).toBeInTheDocument();
        expect(action(TRANSLATIONS.platform.sidebar.newFolder)).toBeInTheDocument();
      });
    });

    describe('WHEN the row is clicked', () => {
      beforeEach(() => {
        fireEvent.click(treeItem());
      });

      test('THEN the folder toggles instead of opening', () => {
        expect(onToggleCollapse).toHaveBeenCalledExactlyOnceWith('f1');
        expect(onItemClick).not.toHaveBeenCalled();
      });
    });

    describe('WHEN the row is clicked with a selection modifier', () => {
      beforeEach(() => {
        fireEvent.click(treeItem(), { ctrlKey: true });
      });

      test('THEN the click goes to selection instead of toggling', () => {
        expect(onItemClick).toHaveBeenCalledExactlyOnceWith('f1', expect.anything());
        expect(onToggleCollapse).not.toHaveBeenCalled();
      });
    });

    describe('WHEN the new thread action is clicked', () => {
      beforeEach(() => {
        fireEvent.click(action(TRANSLATIONS.platform.sidebar.newThread)!);
      });

      test('THEN a thread is requested inside the folder without toggling it', () => {
        expect(onCreateThread).toHaveBeenCalledExactlyOnceWith('f1');
        expect(onToggleCollapse).not.toHaveBeenCalled();
      });
    });

    describe('WHEN the new folder action is clicked', () => {
      beforeEach(() => {
        fireEvent.click(action(TRANSLATIONS.platform.sidebar.newFolder)!);
      });

      test('THEN a folder is requested inside the folder without toggling it', () => {
        expect(onCreateFolder).toHaveBeenCalledExactlyOnceWith('f1');
        expect(onToggleCollapse).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN a folder that already lives inside another folder', () => {
    beforeEach(() => {
      usePermissionsStore.setState({ canManageStructure: true });
      renderRow(row('f2', BRANCHING_ROWS));
    });

    describe('WHEN it renders', () => {
      test('THEN it offers a new thread but no new folder', () => {
        expect(action(TRANSLATIONS.platform.sidebar.newThread)).toBeInTheDocument();
        expect(action(TRANSLATIONS.platform.sidebar.newFolder)).not.toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a folder shown at the root because its parent is hidden', () => {
    beforeEach(() => {
      usePermissionsStore.setState({ canManageStructure: true });
      renderRow(row('fX', DETACHED_ROWS));
    });

    describe('WHEN it renders', () => {
      test('THEN it offers a new thread but no new folder', () => {
        expect(action(TRANSLATIONS.platform.sidebar.newThread)).toBeInTheDocument();
        expect(action(TRANSLATIONS.platform.sidebar.newFolder)).not.toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a thread shown at the root because its folder is hidden', () => {
    beforeEach(() => {
      usePermissionsStore.setState({ canManageStructure: true });
      renderRow({ ...row('t2'), isDetached: true }, { onRequestMove });
    });

    describe('WHEN it renders', () => {
      test('THEN it can be renamed and deleted but not dragged', () => {
        expect(grip()).not.toBeInTheDocument();
        expect(action(TRANSLATIONS.platform.sidebar.rename)).toBeInTheDocument();
        expect(action(TRANSLATIONS.platform.sidebar.delete)).toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a thread of a hidden folder on a touch screen', () => {
    beforeEach(() => {
      stubMediaQueries().change(COARSE_POINTER_QUERY, true);
      usePermissionsStore.setState({ canManageStructure: true });
      renderRow({ ...row('t2'), isDetached: true }, { onRequestMove });
      fireEvent.click(moreButton('Thread t2'));
    });

    describe('WHEN its menu is open', () => {
      test('THEN it offers no move', () => {
        expect(menuItems()).toEqual([TRANSLATIONS.platform.sidebar.rename, TRANSLATIONS.platform.sidebar.delete]);
      });
    });
  });

  describe('GIVEN an empty folder row', () => {
    beforeEach(() => {
      usePermissionsStore.setState({ canManageStructure: true });
      renderRow(row('f2'));
    });

    describe('WHEN the row is clicked', () => {
      beforeEach(() => {
        fireEvent.click(treeItem());
      });

      test('THEN nothing happens', () => {
        expect(onToggleCollapse).not.toHaveBeenCalled();
        expect(onItemClick).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN a selected resolved thread', () => {
    beforeEach(() => {
      usePermissionsStore.setState({ canManageStructure: true });
      renderRow(row('t2'), { isSelected: true });
    });

    describe('WHEN it renders', () => {
      test('THEN it is marked selected and the resolved mark steps aside', () => {
        expect(treeItem()).toHaveAttribute('aria-selected', 'true');
        expect(screen.queryByLabelText(TRANSLATIONS.platform.sidebar.resolved)).not.toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a folder hovered as a drop target', () => {
    beforeEach(() => {
      usePermissionsStore.setState({ canManageStructure: true });
      renderRow(row('f1'), { dropIndicator: 'inside', dropDepth: 1 });
    });

    describe('WHEN it renders', () => {
      test('THEN the row itself is ringed instead of drawing a drop line', () => {
        expect(treeItem()).toHaveClass('!ring-2');
        expect(document.querySelector('[style*="left: 26px"]')).not.toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a thread with a drop slot projected before it', () => {
    beforeEach(() => {
      usePermissionsStore.setState({ canManageStructure: true });
      renderRow(row('t1'), { dropIndicator: 'before', dropDepth: 1 });
    });

    describe('WHEN it renders', () => {
      test('THEN a drop line marks the slot at the projected depth', () => {
        expect(document.querySelector('[style*="left: 26px"]')).toBeInTheDocument();
        expect(treeItem()).not.toHaveClass('!ring-2');
      });
    });
  });

  describe('GIVEN a viewer without structure rights', () => {
    beforeEach(() => {
      renderRow(row('t2'));
    });

    describe('WHEN it renders', () => {
      test('THEN neither the grip nor the row actions are offered', () => {
        expect(grip()).not.toBeInTheDocument();
        expect(action(TRANSLATIONS.platform.sidebar.rename)).not.toBeInTheDocument();
      });
    });

    describe('WHEN the row is clicked', () => {
      beforeEach(() => {
        fireEvent.click(treeItem());
      });

      test('THEN the thread still opens', () => {
        expect(onItemClick).toHaveBeenCalledExactlyOnceWith('t2', expect.anything());
      });
    });
  });

  describe('GIVEN a row being renamed', () => {
    beforeEach(() => {
      usePermissionsStore.setState({ canManageStructure: true });
      renderRow(row('t2'), { edit: inlineEdit({ editingId: 't2', editValue: 'Thread t2' }) });
    });

    describe('WHEN it renders', () => {
      test('THEN the name turns into an input and the grip and actions step away', () => {
        expect(screen.getByRole('textbox')).toHaveValue('Thread t2');
        expect(grip()).not.toBeInTheDocument();
        expect(action(TRANSLATIONS.platform.sidebar.rename)).not.toBeInTheDocument();
      });

      test('THEN the labelled input caps the name at the shared name length', () => {
        expect(screen.getByRole('textbox', { name: TRANSLATIONS.platform.sidebar.rename })).toHaveAttribute(
          'maxlength',
          String(MAX_NAME_LENGTH),
        );
      });
    });
  });

  describe('GIVEN a folder row on a touch screen for a structure manager', () => {
    beforeEach(() => {
      stubMediaQueries().change(COARSE_POINTER_QUERY, true);
      usePermissionsStore.setState({ canManageStructure: true });
      renderRow(row('f1'), { onRequestMove });
    });

    describe('WHEN it renders', () => {
      test('THEN one button named after the row stands for all its actions', () => {
        expect(moreButton('Folder f1')).toHaveAttribute('aria-expanded', 'false');
        expect(action(TRANSLATIONS.platform.sidebar.rename)).not.toBeInTheDocument();
      });
    });

    describe('WHEN that button is pressed', () => {
      beforeEach(() => {
        fireEvent.click(moreButton('Folder f1'));
      });

      test('THEN the menu lists every action of the row without opening it', () => {
        expect(menuItems()).toEqual([
          TRANSLATIONS.platform.sidebar.newThread,
          TRANSLATIONS.platform.sidebar.newFolder,
          TRANSLATIONS.platform.sidebar.rename,
          TRANSLATIONS.platform.sidebar.moveToFolder,
          TRANSLATIONS.platform.sidebar.delete,
        ]);
        expect(onToggleCollapse).not.toHaveBeenCalled();
      });

      test('THEN the tour can find the move in it', () => {
        expect(screen.getByRole('button', { name: TRANSLATIONS.platform.sidebar.moveToFolder })).toHaveAttribute(
          'data-tour',
          'sidebarRowMove',
        );
      });
    });

    describe('WHEN the move is picked from the menu', () => {
      beforeEach(() => {
        fireEvent.click(moreButton('Folder f1'));
        fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.sidebar.moveToFolder }));
      });

      test('THEN the move of that row is requested and the menu closes', () => {
        expect(onRequestMove).toHaveBeenCalledExactlyOnceWith('f1');
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a thread row on a touch screen where moving is off', () => {
    beforeEach(() => {
      stubMediaQueries().change(COARSE_POINTER_QUERY, true);
      usePermissionsStore.setState({ canManageStructure: true });
      renderRow(row('t2'));
      fireEvent.click(moreButton('Thread t2'));
    });

    describe('WHEN its menu is open', () => {
      test('THEN it offers only rename and delete', () => {
        expect(menuItems()).toEqual([TRANSLATIONS.platform.sidebar.rename, TRANSLATIONS.platform.sidebar.delete]);
      });
    });
  });

  describe('GIVEN a thread row on a touch screen for a member who may not manage the structure', () => {
    beforeEach(() => {
      stubMediaQueries().change(COARSE_POINTER_QUERY, true);
      usePermissionsStore.setState({ canManageStructure: false });
      renderRow(row('t2'), { onRequestMove });
    });

    describe('WHEN it renders', () => {
      test('THEN there is no button for actions', () => {
        expect(
          screen.queryByRole('button', { name: translate('platform.sidebar.rowActions', { name: 'Thread t2' }) }),
        ).not.toBeInTheDocument();
      });
    });
  });
});
