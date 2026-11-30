import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { CANVAS_AUTHORS, THREAD_ID } from '@mocks/canvas';
import { AuthorAvatar } from '@/components/Canvas/fragments';
import { useCanvasStore } from '@/lib/stores';

vi.mock('@/i18n', () => import('@mocks/i18n'));

let avatar: Element | null;

beforeEach(() => {
  useCanvasStore.getState().loadCanvas(THREAD_ID, { nodes: [], edges: [], authors: CANVAS_AUTHORS });
});

afterEach(() => {
  useCanvasStore.getState().clearCanvas();
});

describe('AuthorAvatar', () => {
  describe('GIVEN a member without an avatar icon', () => {
    beforeEach(() => {
      render(<AuthorAvatar authorId="user-1" />);
    });

    describe('WHEN it renders', () => {
      test('THEN the first letter of the name shows, hidden from screen readers', () => {
        expect(screen.getByText('D')).toHaveAttribute('aria-hidden', 'true');
      });
    });
  });

  describe('GIVEN a member with an avatar icon', () => {
    beforeEach(() => {
      avatar = render(<AuthorAvatar authorId="user-2" />).container.firstElementChild;
    });

    describe('WHEN it renders', () => {
      test('THEN the icon shows instead of a letter on the accent tint', () => {
        expect(avatar?.querySelector('svg')).toBeInTheDocument();
        expect(avatar).toHaveTextContent(/^$/);
        expect(avatar).toHaveClass('bg-[color:var(--accent-soft)]');
      });
    });
  });

  describe('GIVEN someone who is no longer a member', () => {
    beforeEach(() => {
      avatar = render(<AuthorAvatar authorId="user-9" />).container.firstElementChild;
    });

    describe('WHEN it renders', () => {
      test('THEN a dashed placeholder with a person icon shows', () => {
        expect(avatar).toHaveClass('border-dashed');
        expect(avatar?.querySelector('svg')).toBeInTheDocument();
      });
    });
  });
});
