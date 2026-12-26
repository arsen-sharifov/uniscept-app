import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { listenOnPage } from '@mocks/browser';
import { TRANSLATIONS } from '@mocks/i18n';
import { COMMENT_ACCESS, READONLY_ACCESS } from '@mocks/roles';
import { CommentsButton } from '@/components/Canvas/fragments';
import { useCanvasStore, usePermissionsStore } from '@/lib/stores';

vi.mock('@/i18n', () => import('@mocks/i18n'));

const onPageClick = vi.fn();
const onPagePress = vi.fn();
const onLeave = vi.fn();

beforeEach(() => {
  listenOnPage({ click: onPageClick, mousedown: onPagePress });
});

afterEach(() => {
  useCanvasStore.getState().clearCanvas();
  usePermissionsStore.getState().clearAccess();
});

describe('CommentsButton', () => {
  describe('GIVEN a viewer on a node without comments', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', READONLY_ACCESS);
    });

    describe('WHEN the button would render', () => {
      beforeEach(() => {
        render(<CommentsButton nodeId="n1" count={0} revealClassName="group-hover/node:opacity-100" />);
      });

      test('THEN nothing is shown', () => {
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a commenter on a node without comments', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', COMMENT_ACCESS);
      render(<CommentsButton nodeId="n1" count={0} revealClassName="group-hover/node:opacity-100" />);
    });

    describe('WHEN the button renders', () => {
      test('THEN it invites a first comment without a count and shows on the hover of its node', () => {
        expect(screen.getByRole('button', { name: TRANSLATIONS.platform.canvas.node.addComment }).textContent).toBe('');
        expect(screen.getByRole('button', { name: TRANSLATIONS.platform.canvas.node.addComment })).toHaveClass(
          'group-hover/node:opacity-100',
        );
      });

      test('THEN it stays out of an exported picture', () => {
        expect(screen.getByRole('button')).toHaveAttribute('data-export-omit');
      });
    });

    describe('WHEN the button is clicked', () => {
      beforeEach(() => {
        fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.canvas.node.addComment }));
      });

      test('THEN the node comments open without the click reaching the canvas', () => {
        expect(useCanvasStore.getState().openCommentsNodeId).toBe('n1');
        expect(onPageClick).not.toHaveBeenCalled();
      });
    });

    describe('WHEN the pointer goes down on the button', () => {
      beforeEach(() => {
        fireEvent.mouseDown(screen.getByRole('button', { name: TRANSLATIONS.platform.canvas.node.addComment }));
      });

      test('THEN the press does not reach the canvas', () => {
        expect(onPagePress).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN another node whose text field keeps the focus when a button is tapped', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', COMMENT_ACCESS);
      useCanvasStore.getState().setEditingNodeId('n2');
      render(
        <>
          <textarea onBlur={() => onLeave(useCanvasStore.getState().editingNodeId)} />
          <CommentsButton nodeId="n1" count={0} revealClassName="group-hover/node:opacity-100" />
        </>,
      );
      screen.getByRole('textbox').focus();
    });

    describe('WHEN the button is tapped', () => {
      beforeEach(() => {
        fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.canvas.node.addComment }));
      });

      test('THEN the field is left while its node is still being edited and the comments open', () => {
        expect(onLeave).toHaveBeenCalledExactlyOnceWith('n2');
        expect(useCanvasStore.getState().openCommentsNodeId).toBe('n1');
      });
    });
  });

  describe('GIVEN a viewer on a node whose two comments are open', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', READONLY_ACCESS);
      useCanvasStore.getState().setOpenCommentsNodeId('n1');
      render(<CommentsButton nodeId="n1" count={2} revealClassName="group-hover/node:opacity-100" />);
    });

    describe('WHEN the button renders', () => {
      test('THEN it shows the comment count', () => {
        expect(screen.getByRole('button', { name: TRANSLATIONS.platform.canvas.node.viewComments })).toHaveTextContent(
          '2',
        );
      });
    });

    describe('WHEN the button is clicked', () => {
      beforeEach(() => {
        fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.canvas.node.viewComments }));
      });

      test('THEN the comments close', () => {
        expect(useCanvasStore.getState().openCommentsNodeId).toBeNull();
      });
    });
  });
});
