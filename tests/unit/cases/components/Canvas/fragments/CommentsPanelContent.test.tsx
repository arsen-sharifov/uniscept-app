import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeAll, beforeEach, describe, expect, test, vi } from 'vitest';

import type { IComment } from '@interfaces';

import {
  CANVAS_AUTHORS,
  DELETED_MARK_THREAD,
  FIRST_COMMENT_EDIT,
  FIRST_COMMENT_REPLY,
  MIXED_COMMENT_THREAD,
  OWN_COMMENT_PAIR,
  REPLIED_THREAD,
  THREAD_ID,
  TYPED_COMMENT_REPLY,
  UNFINISHED_COMMENT_EDIT,
  VANISHED_COMMENT_EDIT,
  canvasNode,
} from '@mocks/canvas';
import { TRANSLATIONS, translate } from '@mocks/i18n';
import {
  BLANK_DRAFT_DOCUMENT,
  FORMATTED_DOCUMENT,
  FORMATTED_TEXT,
  PADDED_DRAFT_DOCUMENT,
  TYPED_DRAFT_DOCUMENT,
  editorOf,
  stubEditorLayout,
} from '@mocks/richText';
import { COMMENT_ACCESS, READONLY_ACCESS } from '@mocks/roles';
import { CommentsPanelContent } from '@/components/Canvas/fragments';
import { preloadRichTextEditor } from '@/components/RichTextEditor';
import { MAX_COMMENT_LENGTH } from '@/lib/canvas';
import { useCanvasStore, usePermissionsStore } from '@/lib/stores';

vi.mock('@/i18n', () => import('@mocks/i18n'));

const onDraftChange = vi.fn();

const onEditChange = vi.fn();

const onReplyChange = vi.fn();

const onReplyDraftChange = vi.fn();

const storedComments = () =>
  useCanvasStore.getState().nodes.find((node) => node.id === 'n1')?.data.comments as IComment[] | undefined;

const composer = () => screen.getByRole('textbox', { name: TRANSLATIONS.platform.canvas.node.addCommentPlaceholder });

const commentEditor = () =>
  screen.getByRole('textbox', { name: TRANSLATIONS.platform.canvas.comments.editorAriaLabel });

const editButtons = () =>
  screen.queryAllByRole('button', { name: TRANSLATIONS.platform.canvas.comments.editAriaLabel });

const replyButtons = () => screen.queryAllByRole('button', { name: TRANSLATIONS.platform.canvas.comments.reply });

const replyBox = () => screen.getByRole('textbox', { name: TRANSLATIONS.platform.canvas.comments.replyPlaceholder });

const deleteButtons = () =>
  screen.queryAllByRole('button', { name: TRANSLATIONS.platform.canvas.comments.deleteAriaLabel });

beforeAll(async () => {
  await preloadRichTextEditor();
});

beforeEach(() => {
  stubEditorLayout();
});

afterEach(() => {
  useCanvasStore.getState().clearCanvas();
  usePermissionsStore.getState().clearAccess();
});

describe('CommentsPanelContent', () => {
  describe('GIVEN a commenter reading a thread with their own and a formatted foreign comment', () => {
    beforeEach(async () => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', COMMENT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('n1', { comments: MIXED_COMMENT_THREAD })],
        edges: [],
        authors: CANVAS_AUTHORS,
      });
      useCanvasStore.getState().setOpenCommentsNodeId('n1');
      render(
        <CommentsPanelContent
          nodeId="n1"
          comments={MIXED_COMMENT_THREAD}
          draft={null}
          onDraftChange={onDraftChange}
          edit={null}
          onEditChange={onEditChange}
          reply={null}
          onReplyChange={onReplyChange}
          onReplyDraftChange={onReplyDraftChange}
        />,
      );
      await screen.findByRole('textbox', { name: TRANSLATIONS.platform.canvas.node.addCommentPlaceholder });
    });

    describe('WHEN the panel renders', () => {
      test('THEN both comments are listed under a counted header with delete offered only on their own', () => {
        expect(screen.getByText(TRANSLATIONS.platform.canvas.node.commentsHeader)).toHaveTextContent(
          `${TRANSLATIONS.platform.canvas.node.commentsHeader}2`,
        );
        expect(screen.getByText('Mine')).toBeInTheDocument();
        expect(screen.getByText('now').tagName).toBe('STRONG');
        expect(deleteButtons()).toHaveLength(1);
      });

      test('THEN each comment names its author and editing is offered only on their own', () => {
        expect(screen.getByText(CANVAS_AUTHORS['user-1'].name)).toBeInTheDocument();
        expect(screen.getByText(CANVAS_AUTHORS['user-2'].name)).toBeInTheDocument();
        expect(editButtons()).toHaveLength(1);
      });

      test('THEN the composer is empty, prompts for a comment and cannot send yet', () => {
        expect(composer()).toHaveTextContent(/^$/);
        expect(composer().querySelector('p')).toHaveAttribute(
          'data-placeholder',
          TRANSLATIONS.platform.canvas.node.addCommentPlaceholder,
        );
        expect(screen.getByRole('button', { name: TRANSLATIONS.platform.canvas.node.sendComment })).toBeDisabled();
      });

      test('THEN the list and the composer keep wheel and drag gestures away from the canvas', () => {
        expect(screen.getByText('Mine').closest('.nowheel')).toHaveClass('nopan');
        expect(composer().closest('.nowheel')).toHaveClass('nopan');
        expect(composer().closest('.nodrag')).toBeInTheDocument();
      });
    });

    describe('WHEN more text than the canvas stores is inserted', () => {
      beforeEach(() => {
        act(() => {
          editorOf(composer()).commands.insertContent('x'.repeat(MAX_COMMENT_LENGTH + 1));
        });
      });

      test('THEN the composer refuses the insertion', () => {
        expect(composer()).toHaveTextContent(/^$/);
      });
    });

    describe('WHEN they type into the composer', () => {
      beforeEach(() => {
        act(() => {
          editorOf(composer()).commands.insertContent('Draft');
        });
      });

      test('THEN the draft is handed to the owner and sending becomes possible', () => {
        expect(onDraftChange).toHaveBeenLastCalledWith(TYPED_DRAFT_DOCUMENT);
        expect(screen.getByRole('button', { name: TRANSLATIONS.platform.canvas.node.sendComment })).toBeEnabled();
      });
    });

    describe('WHEN they open their own comment for editing', () => {
      beforeEach(() => {
        fireEvent.click(editButtons()[0]!);
      });

      test('THEN the edit is handed to the owner', () => {
        expect(onEditChange).toHaveBeenCalledExactlyOnceWith(FIRST_COMMENT_EDIT);
      });
    });

    describe('WHEN they delete their own comment', () => {
      beforeEach(() => {
        fireEvent.click(deleteButtons()[0]!);
      });

      test('THEN only the foreign comment remains on the node', () => {
        expect(storedComments()?.map((entry) => entry.id)).toEqual(['c2']);
      });
    });

    describe('WHEN they close the panel', () => {
      beforeEach(() => {
        fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.canvas.node.closeComments }));
      });

      test('THEN the node comments are no longer open', () => {
        expect(useCanvasStore.getState().openCommentsNodeId).toBeNull();
      });
    });
  });

  describe('GIVEN a commenter editing their own comment', () => {
    beforeEach(async () => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', COMMENT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('n1', { comments: MIXED_COMMENT_THREAD })],
        edges: [],
        authors: CANVAS_AUTHORS,
      });
      render(
        <CommentsPanelContent
          nodeId="n1"
          comments={MIXED_COMMENT_THREAD}
          draft={null}
          onDraftChange={onDraftChange}
          edit={FIRST_COMMENT_EDIT}
          onEditChange={onEditChange}
          reply={null}
          onReplyChange={onReplyChange}
          onReplyDraftChange={onReplyDraftChange}
        />,
      );
      await screen.findByRole('textbox', { name: TRANSLATIONS.platform.canvas.comments.editorAriaLabel });
    });

    describe('WHEN the editor opens', () => {
      test('THEN it holds the comment text while the actions step aside but stay in place for focus to return', () => {
        expect(commentEditor()).toHaveTextContent('Mine');
        expect(editButtons()[0]?.parentElement).toHaveClass('invisible');
      });
    });

    describe('WHEN the text is retyped', () => {
      beforeEach(() => {
        act(() => {
          editorOf(commentEditor()).chain().selectAll().insertContent('Draft').run();
        });
      });

      test('THEN the unfinished text is handed to the owner', () => {
        expect(onEditChange).toHaveBeenLastCalledWith(UNFINISHED_COMMENT_EDIT);
      });
    });

    describe('WHEN the rewritten text is saved with Enter', () => {
      beforeEach(() => {
        act(() => {
          editorOf(commentEditor()).chain().selectAll().insertContent('Mine, reworded').run();
        });
        fireEvent.keyDown(commentEditor(), { key: 'Enter' });
      });

      test('THEN the comment takes the new text, is marked edited and the edit ends', () => {
        expect(storedComments()?.[0]).toMatchObject({ text: 'Mine, reworded', editedAt: expect.any(String) });
        expect(onEditChange).toHaveBeenLastCalledWith(null);
      });
    });

    describe('WHEN the rewritten text is saved with the save button', () => {
      beforeEach(() => {
        act(() => {
          editorOf(commentEditor()).chain().selectAll().insertContent('Saved by button').run();
        });
        fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.canvas.comments.saveEdit }));
      });

      test('THEN the comment takes the new text', () => {
        expect(storedComments()?.[0]).toMatchObject({ text: 'Saved by button' });
      });
    });

    describe('WHEN the text is saved unchanged', () => {
      beforeEach(() => {
        fireEvent.keyDown(commentEditor(), { key: 'Enter' });
      });

      test('THEN the edit ends and the comment is not marked edited', () => {
        expect(storedComments()?.[0]?.editedAt).toBeUndefined();
        expect(onEditChange).toHaveBeenLastCalledWith(null);
      });
    });

    describe('WHEN the edit is cancelled with the cancel button after typing', () => {
      beforeEach(() => {
        act(() => {
          editorOf(commentEditor()).chain().selectAll().insertContent('Discarded').run();
        });
        fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.canvas.comments.cancelEdit }));
      });

      test('THEN the comment keeps its text and the edit ends', () => {
        expect(storedComments()?.[0]).toMatchObject({ text: 'Mine' });
        expect(onEditChange).toHaveBeenLastCalledWith(null);
      });
    });

    describe('WHEN the edit is cancelled with Escape after typing', () => {
      beforeEach(() => {
        act(() => {
          editorOf(commentEditor()).chain().selectAll().insertContent('Discarded').run();
        });
        fireEvent.keyDown(commentEditor(), { key: 'Escape' });
      });

      test('THEN the comment keeps its text and the edit ends', () => {
        expect(storedComments()?.[0]).toMatchObject({ text: 'Mine' });
        expect(onEditChange).toHaveBeenLastCalledWith(null);
      });
    });
  });

  describe('GIVEN a commenter editing one of their two comments', () => {
    beforeEach(async () => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', COMMENT_ACCESS);
      render(
        <CommentsPanelContent
          nodeId="n1"
          comments={OWN_COMMENT_PAIR}
          draft={null}
          onDraftChange={onDraftChange}
          edit={FIRST_COMMENT_EDIT}
          onEditChange={onEditChange}
          reply={null}
          onReplyChange={onReplyChange}
          onReplyDraftChange={onReplyDraftChange}
        />,
      );
      await screen.findByRole('textbox', { name: TRANSLATIONS.platform.canvas.comments.editorAriaLabel });
    });

    describe('WHEN the panel renders', () => {
      test('THEN the other comment offers no actions until the edit ends', () => {
        expect(editButtons()).toHaveLength(1);
        expect(deleteButtons()).toHaveLength(1);
        expect(screen.getByText('Mine too').closest('article')?.querySelector('button')).toBeNull();
      });
    });
  });

  describe('GIVEN a commenter coming back to an unfinished edit', () => {
    beforeEach(async () => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', COMMENT_ACCESS);
      render(
        <CommentsPanelContent
          nodeId="n1"
          comments={MIXED_COMMENT_THREAD}
          draft={null}
          onDraftChange={onDraftChange}
          edit={UNFINISHED_COMMENT_EDIT}
          onEditChange={onEditChange}
          reply={null}
          onReplyChange={onReplyChange}
          onReplyDraftChange={onReplyDraftChange}
        />,
      );
      await screen.findByRole('textbox', { name: TRANSLATIONS.platform.canvas.comments.editorAriaLabel });
    });

    describe('WHEN the editor opens', () => {
      test('THEN it holds the unfinished text instead of the saved one', () => {
        expect(commentEditor()).toHaveTextContent('Draft');
      });
    });
  });

  describe('GIVEN a commenter whose unfinished edit belongs to a comment that is gone', () => {
    beforeEach(async () => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', COMMENT_ACCESS);
      render(
        <CommentsPanelContent
          nodeId="n1"
          comments={OWN_COMMENT_PAIR}
          draft={null}
          onDraftChange={onDraftChange}
          edit={VANISHED_COMMENT_EDIT}
          onEditChange={onEditChange}
          reply={null}
          onReplyChange={onReplyChange}
          onReplyDraftChange={onReplyDraftChange}
        />,
      );
      await screen.findByRole('textbox', { name: TRANSLATIONS.platform.canvas.node.addCommentPlaceholder });
    });

    describe('WHEN the panel renders', () => {
      test('THEN no editor opens and every own comment offers its actions', () => {
        expect(
          screen.queryByRole('textbox', { name: TRANSLATIONS.platform.canvas.comments.editorAriaLabel }),
        ).not.toBeInTheDocument();
        expect(editButtons()).toHaveLength(2);
      });
    });
  });

  describe('GIVEN a commenter with a padded draft', () => {
    beforeEach(async () => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', COMMENT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, { nodes: [canvasNode('n1')], edges: [], authors: {} });
      render(
        <CommentsPanelContent
          nodeId="n1"
          comments={[]}
          draft={PADDED_DRAFT_DOCUMENT}
          onDraftChange={onDraftChange}
          edit={null}
          onEditChange={onEditChange}
          reply={null}
          onReplyChange={onReplyChange}
          onReplyDraftChange={onReplyDraftChange}
        />,
      );
      await screen.findByRole('textbox', { name: TRANSLATIONS.platform.canvas.node.addCommentPlaceholder });
    });

    describe('WHEN the draft is sent with the button', () => {
      beforeEach(() => {
        fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.canvas.node.sendComment }));
      });

      test('THEN the trimmed comment is added and the composer is cleared', () => {
        expect(storedComments()).toEqual([expect.objectContaining({ text: 'Ship it', authorId: 'user-1' })]);
        expect(onDraftChange).toHaveBeenLastCalledWith(null);
        expect(composer()).toHaveTextContent(/^$/);
      });
    });
  });

  describe('GIVEN a commenter with a formatted draft', () => {
    beforeEach(async () => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', COMMENT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, { nodes: [canvasNode('n1')], edges: [], authors: {} });
      render(
        <CommentsPanelContent
          nodeId="n1"
          comments={[]}
          draft={FORMATTED_DOCUMENT}
          onDraftChange={onDraftChange}
          edit={null}
          onEditChange={onEditChange}
          reply={null}
          onReplyChange={onReplyChange}
          onReplyDraftChange={onReplyDraftChange}
        />,
      );
      await screen.findByRole('textbox', { name: TRANSLATIONS.platform.canvas.node.addCommentPlaceholder });
    });

    describe('WHEN the draft is sent with Enter', () => {
      beforeEach(() => {
        fireEvent.keyDown(composer(), { key: 'Enter' });
      });

      test('THEN the comment keeps its formatting', () => {
        expect(storedComments()).toEqual([
          expect.objectContaining({ text: FORMATTED_TEXT, richText: FORMATTED_DOCUMENT, authorId: 'user-1' }),
        ]);
      });
    });
  });

  describe('GIVEN a commenter with a blank draft', () => {
    beforeEach(async () => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', COMMENT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, { nodes: [canvasNode('n1')], edges: [], authors: {} });
      render(
        <CommentsPanelContent
          nodeId="n1"
          comments={[]}
          draft={BLANK_DRAFT_DOCUMENT}
          onDraftChange={onDraftChange}
          edit={null}
          onEditChange={onEditChange}
          reply={null}
          onReplyChange={onReplyChange}
          onReplyDraftChange={onReplyDraftChange}
        />,
      );
      await screen.findByRole('textbox', { name: TRANSLATIONS.platform.canvas.node.addCommentPlaceholder });
    });

    describe('WHEN Enter is pressed anyway', () => {
      beforeEach(() => {
        fireEvent.keyDown(composer(), { key: 'Enter' });
      });

      test('THEN nothing is added and the draft is left alone', () => {
        expect(storedComments()).toEqual([]);
        expect(onDraftChange).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN a node without comments', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', COMMENT_ACCESS);
    });

    describe('WHEN the panel renders', () => {
      beforeEach(() => {
        render(
          <CommentsPanelContent
            nodeId="n1"
            comments={[]}
            draft={null}
            onDraftChange={onDraftChange}
            edit={null}
            onEditChange={onEditChange}
            reply={null}
            onReplyChange={onReplyChange}
            onReplyDraftChange={onReplyDraftChange}
          />,
        );
      });

      test('THEN the empty note shows and the header carries no count', () => {
        expect(screen.getByText(TRANSLATIONS.platform.canvas.node.noComments)).toBeInTheDocument();
        expect(screen.getByText(TRANSLATIONS.platform.canvas.node.commentsHeader)).toHaveTextContent(
          new RegExp(`^${TRANSLATIONS.platform.canvas.node.commentsHeader}$`),
        );
      });
    });
  });

  describe('GIVEN a viewer reading comments', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', READONLY_ACCESS);
    });

    describe('WHEN the panel renders', () => {
      beforeEach(() => {
        render(
          <CommentsPanelContent
            nodeId="n1"
            comments={MIXED_COMMENT_THREAD}
            draft={null}
            onDraftChange={onDraftChange}
            edit={null}
            onEditChange={onEditChange}
            reply={null}
            onReplyChange={onReplyChange}
            onReplyDraftChange={onReplyDraftChange}
          />,
        );
      });

      test('THEN the comments are readable without a composer, edit or delete actions', () => {
        expect(screen.getByText('Mine')).toBeInTheDocument();
        expect(screen.queryByRole('textbox')).not.toBeInTheDocument();
        expect(editButtons()).toHaveLength(0);
        expect(deleteButtons()).toHaveLength(0);
      });
    });
  });

  describe('GIVEN a commenter reading a discussion with two replies', () => {
    beforeEach(async () => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', COMMENT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('n1', { comments: REPLIED_THREAD })],
        edges: [],
        authors: CANVAS_AUTHORS,
      });
      render(
        <CommentsPanelContent
          nodeId="n1"
          comments={REPLIED_THREAD}
          draft={null}
          onDraftChange={onDraftChange}
          edit={null}
          onEditChange={onEditChange}
          reply={null}
          onReplyChange={onReplyChange}
          onReplyDraftChange={onReplyDraftChange}
        />,
      );
      await screen.findByRole('textbox', { name: TRANSLATIONS.platform.canvas.node.addCommentPlaceholder });
    });

    describe('WHEN the panel renders', () => {
      test('THEN the header counts the discussions and the replies wait behind their count', () => {
        expect(screen.getByText(TRANSLATIONS.platform.canvas.node.commentsHeader)).toHaveTextContent(
          `${TRANSLATIONS.platform.canvas.node.commentsHeader}2`,
        );
        expect(
          screen.getByRole('button', { name: translate('platform.canvas.comments.showReplies', { count: 2 }) }),
        ).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByText('First answer')).not.toBeInTheDocument();
      });

      test('THEN a reply is offered on each opening comment only', () => {
        expect(replyButtons()).toHaveLength(2);
      });
    });

    describe('WHEN the replies are opened', () => {
      beforeEach(() => {
        fireEvent.click(
          screen.getByRole('button', { name: translate('platform.canvas.comments.showReplies', { count: 2 }) }),
        );
      });

      test('THEN both replies show under the comment and the toggle hides them again', () => {
        expect(screen.getByText('First answer')).toBeInTheDocument();
        expect(screen.getByText('Second answer')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: TRANSLATIONS.platform.canvas.comments.hideReplies })).toHaveAttribute(
          'aria-expanded',
          'true',
        );
        expect(replyButtons()).toHaveLength(2);
      });
    });

    describe('WHEN a reply to the opening comment is started', () => {
      beforeEach(() => {
        fireEvent.click(replyButtons()[0]!);
      });

      test('THEN the panel asks to reply to that comment', () => {
        expect(onReplyChange).toHaveBeenCalledExactlyOnceWith({ parentId: 'c1' });
      });
    });
  });

  describe('GIVEN a commenter in the middle of a reply', () => {
    beforeEach(async () => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', COMMENT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('n1', { comments: REPLIED_THREAD })],
        edges: [],
        authors: CANVAS_AUTHORS,
      });
      render(
        <CommentsPanelContent
          nodeId="n1"
          comments={REPLIED_THREAD}
          draft={null}
          onDraftChange={onDraftChange}
          edit={null}
          onEditChange={onEditChange}
          reply={TYPED_COMMENT_REPLY}
          onReplyChange={onReplyChange}
          onReplyDraftChange={onReplyDraftChange}
        />,
      );
      await screen.findByRole('textbox', { name: TRANSLATIONS.platform.canvas.comments.replyPlaceholder });
    });

    describe('WHEN the panel renders', () => {
      test('THEN the replies are open and the reply box under them holds the draft', () => {
        expect(screen.getByText('First answer')).toBeInTheDocument();
        expect(replyBox()).toHaveTextContent('Draft');
      });
    });

    describe('WHEN the reply is sent with Enter', () => {
      beforeEach(() => {
        fireEvent.keyDown(replyBox(), { key: 'Enter' });
      });

      test('THEN the reply is added under the comment and the reply box closes', () => {
        expect(storedComments()?.at(-1)).toMatchObject({ text: 'Draft', authorId: 'user-1', parentId: 'c1' });
        expect(onReplyChange).toHaveBeenCalledExactlyOnceWith(null);
      });
    });

    describe('WHEN the reply is cancelled', () => {
      beforeEach(() => {
        fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.canvas.comments.cancelReply }));
      });

      test('THEN the reply box closes and nothing is added', () => {
        expect(onReplyChange).toHaveBeenCalledExactlyOnceWith(null);
        expect(storedComments()).toEqual(REPLIED_THREAD);
      });
    });
  });

  describe('GIVEN a commenter reading a thread with deleted comments', () => {
    beforeEach(async () => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', COMMENT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('n1', { comments: DELETED_MARK_THREAD })],
        edges: [],
        authors: CANVAS_AUTHORS,
      });
      render(
        <CommentsPanelContent
          nodeId="n1"
          comments={DELETED_MARK_THREAD}
          draft={null}
          onDraftChange={onDraftChange}
          edit={null}
          onEditChange={onEditChange}
          reply={null}
          onReplyChange={onReplyChange}
          onReplyDraftChange={onReplyDraftChange}
        />,
      );
      await screen.findByRole('textbox', { name: TRANSLATIONS.platform.canvas.node.addCommentPlaceholder });
    });

    describe('WHEN the panel renders', () => {
      test('THEN only the deleted comment with a reply shows its mark, without an author, and can still be answered', () => {
        expect(screen.getAllByText(TRANSLATIONS.platform.canvas.comments.deleted)).toHaveLength(1);
        expect(screen.getByText(TRANSLATIONS.platform.canvas.node.commentsHeader)).toHaveTextContent(
          `${TRANSLATIONS.platform.canvas.node.commentsHeader}2`,
        );
        expect(screen.queryByText(CANVAS_AUTHORS['user-1'].name)).not.toBeInTheDocument();
        expect(replyButtons()).toHaveLength(2);
        expect(editButtons()).toHaveLength(0);
        expect(deleteButtons()).toHaveLength(0);
      });
    });
  });

  describe('GIVEN a viewer reading a discussion with two replies', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', READONLY_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('n1', { comments: REPLIED_THREAD })],
        edges: [],
        authors: CANVAS_AUTHORS,
      });
      render(
        <CommentsPanelContent
          nodeId="n1"
          comments={REPLIED_THREAD}
          draft={null}
          onDraftChange={onDraftChange}
          edit={null}
          onEditChange={onEditChange}
          reply={FIRST_COMMENT_REPLY}
          onReplyChange={onReplyChange}
          onReplyDraftChange={onReplyDraftChange}
        />,
      );
    });

    describe('WHEN the panel renders', () => {
      test('THEN the replies can be opened but nobody can reply', () => {
        expect(
          screen.getByRole('button', { name: translate('platform.canvas.comments.showReplies', { count: 2 }) }),
        ).toBeInTheDocument();
        expect(replyButtons()).toHaveLength(0);
        expect(
          screen.queryByRole('textbox', { name: TRANSLATIONS.platform.canvas.comments.replyPlaceholder }),
        ).not.toBeInTheDocument();
      });
    });
  });
});
