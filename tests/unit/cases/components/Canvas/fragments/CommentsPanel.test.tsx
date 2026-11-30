import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';

import { CANVAS_AUTHORS, REPLIED_THREAD, THREAD_ID, canvasNode } from '@mocks/canvas';
import { TRANSLATIONS, translate } from '@mocks/i18n';
import { stubEditorLayout } from '@mocks/richText';
import { COMMENT_ACCESS } from '@mocks/roles';
import { CommentsPanel } from '@/components/Canvas/fragments';
import { preloadRichTextEditor } from '@/components/RichTextEditor';
import { useCanvasStore, usePermissionsStore } from '@/lib/stores';

vi.mock('@/i18n', () => import('@mocks/i18n'));

const onPageClick = vi.fn();

const header = () => screen.queryByText(TRANSLATIONS.platform.canvas.node.commentsHeader);

const replyBox = () => screen.queryByRole('textbox', { name: TRANSLATIONS.platform.canvas.comments.replyPlaceholder });

const firstReplyButton = () => screen.getAllByRole('button', { name: TRANSLATIONS.platform.canvas.comments.reply })[0]!;

beforeAll(async () => {
  await preloadRichTextEditor();
});

beforeEach(() => {
  stubEditorLayout();
  usePermissionsStore.getState().setAccess('ws-1', 'user-1', COMMENT_ACCESS);
  useCanvasStore.getState().loadCanvas(THREAD_ID, {
    nodes: [canvasNode('n1', { comments: REPLIED_THREAD })],
    edges: [],
    authors: CANVAS_AUTHORS,
  });
});

afterEach(() => {
  useCanvasStore.getState().clearCanvas();
  usePermissionsStore.getState().clearAccess();
});

describe('CommentsPanel', () => {
  describe('GIVEN the comments of the node are closed', () => {
    beforeEach(() => {
      render(<CommentsPanel nodeId="n1" comments={REPLIED_THREAD} />);
    });

    describe('WHEN it renders', () => {
      test('THEN nothing is shown', () => {
        expect(header()).not.toBeInTheDocument();
      });
    });
  });

  describe('GIVEN the comments of the node are open', () => {
    beforeEach(() => {
      useCanvasStore.getState().setOpenCommentsNodeId('n1');
      render(
        <div onClick={onPageClick}>
          <CommentsPanel nodeId="n1" comments={REPLIED_THREAD} />
        </div>,
      );
    });

    describe('WHEN a click lands inside the panel', () => {
      beforeEach(() => {
        fireEvent.click(screen.getByText('Open question'));
      });

      test('THEN the discussions show, stay out of the export and keep the click to themselves', () => {
        expect(header()?.closest('[data-export-omit]')).not.toBeNull();
        expect(onPageClick).not.toHaveBeenCalled();
      });
    });

    describe('WHEN a reply is started from the keyboard and cancelled with Escape', () => {
      beforeEach(async () => {
        firstReplyButton().focus();
        fireEvent.click(firstReplyButton());
        fireEvent.keyDown(
          await screen.findByRole('textbox', { name: TRANSLATIONS.platform.canvas.comments.replyPlaceholder }),
          { key: 'Escape' },
        );
      });

      test('THEN the reply box closes and the focus is back on Reply', () => {
        expect(replyBox()).not.toBeInTheDocument();
        expect(document.activeElement).toBe(firstReplyButton());
      });
    });

    describe('WHEN a reply is started and the replies are hidden', () => {
      beforeEach(async () => {
        fireEvent.click(firstReplyButton());
        await screen.findByRole('textbox', { name: TRANSLATIONS.platform.canvas.comments.replyPlaceholder });
        fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.canvas.comments.hideReplies }));
      });

      test('THEN the reply box closes with the replies', () => {
        expect(replyBox()).not.toBeInTheDocument();
        expect(screen.queryByText('First answer')).not.toBeInTheDocument();
        expect(
          screen.getByRole('button', { name: translate('platform.canvas.comments.showReplies', { count: 2 }) }),
        ).toHaveAttribute('aria-expanded', 'false');
      });
    });
  });
});
