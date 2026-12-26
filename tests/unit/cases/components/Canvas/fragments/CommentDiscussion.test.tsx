import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { IComment } from '@interfaces';

import { CANVAS_AUTHORS, CROWDED_DISCUSSION, OPEN_DISCUSSION, QUIET_DISCUSSION, THREAD_ID } from '@mocks/canvas';
import { TRANSLATIONS, translate } from '@mocks/i18n';
import { CommentDiscussion } from '@/components/Canvas/fragments';
import { useCanvasStore } from '@/lib/stores';

vi.mock('@/i18n', () => import('@mocks/i18n'));

const onToggle = vi.fn();
const onReply = vi.fn();

const renderComment = (comment: IComment, _isReply: boolean, repliesToggle?: ReactNode) => (
  <article key={comment.id}>
    <p>{comment.text}</p>
    {repliesToggle}
  </article>
);

const getRepliesToggle = (count: number) =>
  screen.getByRole('button', { name: translate('platform.canvas.comments.showReplies', { count }) });

beforeEach(() => {
  useCanvasStore.getState().loadCanvas(THREAD_ID, { nodes: [], edges: [], authors: CANVAS_AUTHORS });
});

afterEach(() => {
  useCanvasStore.getState().clearCanvas();
});

describe('CommentDiscussion', () => {
  describe('GIVEN a comment with two replies kept closed', () => {
    beforeEach(() => {
      render(
        <CommentDiscussion
          discussion={OPEN_DISCUSSION}
          isExpanded={false}
          onToggle={onToggle}
          renderComment={renderComment}
          composer={null}
        />,
      );
    });

    describe('WHEN it renders', () => {
      test('THEN the comment shows with the number of its replies and the replies stay hidden', () => {
        expect(screen.getByText('Open question')).toBeInTheDocument();
        expect(screen.queryByText('First answer')).not.toBeInTheDocument();
        expect(getRepliesToggle(2)).toHaveAttribute('aria-expanded', 'false');
      });

      test('THEN the avatars of the people who replied show beside the count', () => {
        expect(within(getRepliesToggle(2)).getByText('D')).toHaveAttribute('aria-hidden', 'true');
        expect(getRepliesToggle(2).lastElementChild?.childElementCount).toBe(2);
      });
    });

    describe('WHEN the count is clicked', () => {
      beforeEach(() => {
        fireEvent.click(getRepliesToggle(2));
      });

      test('THEN it asks to open the replies', () => {
        expect(onToggle).toHaveBeenCalledOnce();
      });
    });
  });

  describe('GIVEN a comment with two replies opened and a reply box', () => {
    beforeEach(() => {
      render(
        <CommentDiscussion
          discussion={OPEN_DISCUSSION}
          isExpanded
          onToggle={onToggle}
          renderComment={renderComment}
          composer={<div role="form" aria-label="Reply box" />}
          onReply={onReply}
        />,
      );
    });

    describe('WHEN it renders', () => {
      test('THEN the replies show in order with the reply box after them instead of the reply prompt', () => {
        expect(screen.getAllByText(/answer$/).map((element) => element.textContent)).toEqual([
          'First answer',
          'Second answer',
        ]);
        expect(screen.getByRole('form', { name: 'Reply box' })).toBeInTheDocument();
        expect(
          screen.queryByRole('button', { name: TRANSLATIONS.platform.canvas.comments.replyPlaceholder }),
        ).not.toBeInTheDocument();
      });

      test('THEN the toggle offers to hide them without the avatars', () => {
        const toggle = screen.getByRole('button', { name: TRANSLATIONS.platform.canvas.comments.hideReplies });

        expect(toggle).toHaveAttribute('aria-expanded', 'true');
        expect(within(toggle).queryByText('D')).not.toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a comment with two replies opened for someone who can reply', () => {
    beforeEach(() => {
      render(
        <CommentDiscussion
          discussion={OPEN_DISCUSSION}
          isExpanded
          onToggle={onToggle}
          renderComment={renderComment}
          composer={null}
          onReply={onReply}
        />,
      );
    });

    describe('WHEN the reply prompt under the replies is clicked', () => {
      beforeEach(() => {
        fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.canvas.comments.replyPlaceholder }));
      });

      test('THEN it asks to open the reply box', () => {
        expect(onReply).toHaveBeenCalledOnce();
      });
    });
  });

  describe('GIVEN a comment that four people answered in five replies', () => {
    beforeEach(() => {
      render(
        <CommentDiscussion
          discussion={CROWDED_DISCUSSION}
          isExpanded={false}
          onToggle={onToggle}
          renderComment={renderComment}
          composer={null}
        />,
      );
    });

    describe('WHEN it renders', () => {
      test('THEN the toggle shows three avatars and each person only once', () => {
        expect(getRepliesToggle(5).lastElementChild?.childElementCount).toBe(3);
        expect(within(getRepliesToggle(5)).getAllByText('D')).toHaveLength(1);
      });
    });
  });

  describe('GIVEN a comment without replies', () => {
    beforeEach(() => {
      render(
        <CommentDiscussion
          discussion={QUIET_DISCUSSION}
          isExpanded={false}
          onToggle={onToggle}
          renderComment={renderComment}
          composer={null}
        />,
      );
    });

    describe('WHEN it renders', () => {
      test('THEN no reply count is shown', () => {
        expect(screen.getByText('Mine')).toBeInTheDocument();
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
      });
    });
  });
});
