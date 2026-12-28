import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';

import { TOUCH_LAYOUT_QUERY } from '@constants';
import { stubMediaQueries, stubScrollIntoView, stubVisualViewport } from '@mocks/browser';
import { CANVAS_AUTHORS, REPLIED_THREAD, THREAD_ID, canvasNode } from '@mocks/canvas';
import { TRANSLATIONS, translate } from '@mocks/i18n';
import { editorOf, stubEditorLayout } from '@mocks/richText';
import { COMMENT_ACCESS } from '@mocks/roles';
import { CommentsPanel } from '@/components/Canvas/fragments';
import { preloadRichTextEditor } from '@/components/RichTextEditor';
import { useCanvasStore, usePermissionsStore } from '@/lib/stores';

vi.mock('@/i18n', () => import('@mocks/i18n'));

const onPageClick = vi.fn();

let media: ReturnType<typeof stubMediaQueries>;
let visualViewport: ReturnType<typeof stubVisualViewport>;
let scrollIntoView: ReturnType<typeof stubScrollIntoView>;

const composer = () => screen.getByRole('textbox', { name: TRANSLATIONS.platform.canvas.node.addCommentPlaceholder });
const header = () => screen.queryByText(TRANSLATIONS.platform.canvas.node.commentsHeader);

const replyBox = () => screen.queryByRole('textbox', { name: TRANSLATIONS.platform.canvas.comments.replyPlaceholder });

const firstReplyButton = () => screen.getAllByRole('button', { name: TRANSLATIONS.platform.canvas.comments.reply })[0]!;

beforeAll(async () => {
  await preloadRichTextEditor();
});

beforeEach(() => {
  stubEditorLayout();
  media = stubMediaQueries();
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
  vi.unstubAllGlobals();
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

  describe('GIVEN the comments of the node open on a touch screen', () => {
    let container: HTMLElement;

    beforeEach(async () => {
      visualViewport = stubVisualViewport();
      scrollIntoView = stubScrollIntoView();
      media.change(TOUCH_LAYOUT_QUERY, true);
      useCanvasStore.getState().setOpenCommentsNodeId('n1');
      container = render(
        <div onClick={onPageClick}>
          <CommentsPanel nodeId="n1" comments={REPLIED_THREAD} />
        </div>,
      ).container;
      await screen.findByRole('textbox', { name: TRANSLATIONS.platform.canvas.node.addCommentPlaceholder });
    });

    describe('WHEN they show', () => {
      test('THEN the focus moves into a region named after them', () => {
        expect(screen.getByRole('region', { name: TRANSLATIONS.platform.canvas.node.commentsHeader })).toHaveFocus();
      });
    });

    describe('WHEN a click lands inside the comments', () => {
      beforeEach(() => {
        fireEvent.click(screen.getByText('Open question'));
      });

      test('THEN they show in a sheet outside the canvas and keep the click to themselves', () => {
        expect(container).not.toHaveTextContent('Open question');
        expect(screen.getByRole('region')).toHaveTextContent('Open question');
        expect(container).not.toContainElement(screen.getByRole('region'));
        expect(onPageClick).not.toHaveBeenCalled();
      });
    });

    describe('WHEN the keyboard opens for the comment being written', () => {
      beforeEach(() => {
        composer().focus();
        act(() => visualViewport.resize({ height: 300 }));
      });

      test('THEN the field stays in view', () => {
        expect(scrollIntoView.mock.contexts).toContain(composer());
      });
    });

    describe('WHEN a draft is left, the comments close and open again', () => {
      beforeEach(async () => {
        act(() => {
          editorOf(composer()).commands.insertContent('Half a thought');
        });
        fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.canvas.node.closeComments }));
        act(() => useCanvasStore.getState().setOpenCommentsNodeId('n1'));
        await screen.findByRole('textbox', { name: TRANSLATIONS.platform.canvas.node.addCommentPlaceholder });
      });

      test('THEN the draft is still there', () => {
        expect(composer()).toHaveTextContent('Half a thought');
      });
    });

    describe('WHEN the screen turns wide with a draft', () => {
      beforeEach(async () => {
        act(() => {
          editorOf(composer()).commands.insertContent('Half a thought');
        });
        act(() => media.change(TOUCH_LAYOUT_QUERY, false));
        await screen.findByRole('textbox', { name: TRANSLATIONS.platform.canvas.node.addCommentPlaceholder });
      });

      test('THEN the comments move back beside the node with the draft', () => {
        expect(container).toContainElement(composer());
        expect(composer()).toHaveTextContent('Half a thought');
      });
    });
  });
});
