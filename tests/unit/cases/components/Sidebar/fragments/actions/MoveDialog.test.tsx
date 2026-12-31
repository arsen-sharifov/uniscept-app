import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { TRANSLATIONS } from '@mocks/i18n';
import { DETACHED_FOLDER_TREE, MOVE_TARGET_NAMES, NESTED_FOLDER_TREE } from '@mocks/sidebar';
import { MoveDialog } from '@/components/Sidebar/fragments/actions';

vi.mock('@/i18n', () => import('@mocks/i18n'));

const onMove = vi.fn();
const onCancel = vi.fn();

const renderDialog = (selectedIds: string[], items = NESTED_FOLDER_TREE) =>
  render(<MoveDialog open items={items} selectedIds={new Set(selectedIds)} onMove={onMove} onCancel={onCancel} />);

const offeredTargets = () => MOVE_TARGET_NAMES.filter((name) => screen.queryByRole('button', { name }) !== null);

describe('MoveDialog', () => {
  describe('GIVEN a selected folder holding a nested folder', () => {
    beforeEach(() => {
      renderDialog(['f1']);
    });

    describe('WHEN the targets are listed', () => {
      test('THEN only the root level is offered, so neither its own subtree nor a too deep nesting is possible', () => {
        expect(offeredTargets()).toEqual([TRANSLATIONS.platform.sidebar.rootLevel]);
      });
    });
  });

  describe('GIVEN a selected empty folder', () => {
    beforeEach(() => {
      renderDialog(['f3']);
    });

    describe('WHEN the targets are listed', () => {
      test('THEN the nested folder is left out because the folder could not hold content there', () => {
        expect(offeredTargets()).toEqual([TRANSLATIONS.platform.sidebar.rootLevel, 'Folder f1']);
      });
    });

    describe('WHEN a root folder is picked', () => {
      beforeEach(() => {
        fireEvent.click(screen.getByRole('button', { name: 'Folder f1' }));
      });

      test('THEN only the picked target reads as pressed', () => {
        expect(screen.getByRole('button', { name: 'Folder f1' })).toHaveAttribute('aria-pressed', 'true');
        expect(screen.getByRole('button', { name: TRANSLATIONS.platform.sidebar.rootLevel })).toHaveAttribute(
          'aria-pressed',
          'false',
        );
      });
    });

    describe('WHEN a root folder is picked and the move is confirmed', () => {
      beforeEach(() => {
        fireEvent.click(screen.getByRole('button', { name: 'Folder f1' }));
        fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.sidebar.move }));
      });

      test('THEN the move targets that folder', () => {
        expect(onMove).toHaveBeenCalledExactlyOnceWith('f1');
      });
    });
  });

  describe('GIVEN a selected thread deep inside the tree', () => {
    beforeEach(() => {
      renderDialog(['t1']);
    });

    describe('WHEN the targets are listed', () => {
      test('THEN every folder is offered', () => {
        expect(offeredTargets()).toEqual(MOVE_TARGET_NAMES);
      });

      test('THEN the dialog is named by its heading', () => {
        expect(screen.getByRole('dialog', { name: TRANSLATIONS.platform.sidebar.moveToFolder })).toBeInTheDocument();
      });

      test('THEN the tour can find it', () => {
        expect(screen.getByRole('dialog').querySelector('[data-tour="sidebarMoveDialog"]')).toBeInTheDocument();
      });
    });

    describe('WHEN the move is confirmed without picking a folder', () => {
      beforeEach(() => {
        fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.sidebar.move }));
      });

      test('THEN the move targets the root level', () => {
        expect(onMove).toHaveBeenCalledExactlyOnceWith(null);
      });
    });
  });

  describe('GIVEN a tree with a folder whose parent is hidden', () => {
    describe('WHEN the targets for another folder are listed', () => {
      beforeEach(() => {
        renderDialog(['fY'], DETACHED_FOLDER_TREE);
      });

      test('THEN that folder is left out, because it is nested already', () => {
        expect(screen.queryByRole('button', { name: 'Folder fX' })).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: TRANSLATIONS.platform.sidebar.rootLevel })).toBeInTheDocument();
      });
    });

    describe('WHEN the targets for a thread are listed', () => {
      beforeEach(() => {
        renderDialog(['tX'], DETACHED_FOLDER_TREE);
      });

      test('THEN that folder is offered', () => {
        expect(screen.getByRole('button', { name: 'Folder fX' })).toBeInTheDocument();
      });
    });
  });
});
