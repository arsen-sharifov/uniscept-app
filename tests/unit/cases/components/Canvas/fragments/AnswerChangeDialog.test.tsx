import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { THREAD_ID, canvasNode } from '@mocks/canvas';
import { TRANSLATIONS } from '@mocks/i18n';
import { EDIT_ACCESS } from '@mocks/roles';
import { AnswerChangeDialog } from '@/components/Canvas/fragments';
import { useCanvasStore, usePermissionsStore } from '@/lib/stores';

vi.mock('@/i18n', () => import('@mocks/i18n'));

const storedAnswer = () => useCanvasStore.getState().nodes.find((node) => node.id === 'answer');

afterEach(() => {
  useCanvasStore.getState().clearCanvas();
  usePermissionsStore.getState().clearAccess();
});

describe('AnswerChangeDialog', () => {
  describe('GIVEN an editor on a canvas with an answer', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [canvasNode('answer', { isAnswer: true })],
        edges: [],
        authors: {},
      });
      render(<AnswerChangeDialog />);
    });

    describe('WHEN nothing is pending', () => {
      test('THEN no dialog is shown', () => {
        expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument();
      });
    });

    describe('WHEN they ask to mark the answer valid', () => {
      beforeEach(() => {
        act(() => useCanvasStore.getState().markNodeStatus('answer', 'valid'));
      });

      test('THEN the dialog asks about marking the answer valid and warns that it stops being the answer', () => {
        const dialog = screen.getByRole('alertdialog', { name: TRANSLATIONS.platform.canvas.answerChange.validTitle });

        expect(dialog).toHaveAccessibleDescription(TRANSLATIONS.platform.canvas.answerChange.message);
        expect(
          screen.getByRole('button', { name: TRANSLATIONS.platform.canvas.context.markValid }),
        ).toBeInTheDocument();
      });
    });

    describe('WHEN marking the answer valid is confirmed', () => {
      beforeEach(() => {
        act(() => useCanvasStore.getState().markNodeStatus('answer', 'valid'));
        fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.canvas.context.markValid }));
      });

      test('THEN the node is valid and no longer the answer', () => {
        expect(storedAnswer()).toMatchObject({ data: { status: 'valid', isAnswer: false } });
        expect(useCanvasStore.getState().pendingAnswerChange).toBeNull();
      });
    });

    describe('WHEN marking the answer invalid is confirmed', () => {
      beforeEach(() => {
        act(() => useCanvasStore.getState().markNodeStatus('answer', 'invalid'));
        fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.canvas.context.markInvalid }));
      });

      test('THEN the node is invalid and no longer the answer', () => {
        expect(storedAnswer()).toMatchObject({ data: { status: 'invalid', isAnswer: false } });
      });
    });

    describe('WHEN they ask to unmark the answer', () => {
      beforeEach(() => {
        act(() => useCanvasStore.getState().markNodeAnswer('answer'));
      });

      test('THEN the dialog asks about unmarking the answer', () => {
        expect(
          screen.getByRole('alertdialog', { name: TRANSLATIONS.platform.canvas.answerChange.unmarkTitle }),
        ).toBeInTheDocument();
      });
    });

    describe('WHEN unmarking the answer is confirmed', () => {
      beforeEach(() => {
        act(() => useCanvasStore.getState().markNodeAnswer('answer'));
        fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.canvas.context.unmarkAnswer }));
      });

      test('THEN the node is no longer the answer and has no verdict', () => {
        expect(storedAnswer()).toMatchObject({ data: { status: null, isAnswer: false } });
      });
    });

    describe('WHEN they cancel', () => {
      beforeEach(() => {
        act(() => useCanvasStore.getState().markNodeStatus('answer', 'invalid'));
        fireEvent.click(screen.getByRole('button', { name: TRANSLATIONS.platform.canvas.answerChange.cancel }));
      });

      test('THEN the answer stays as it was and nothing is pending', () => {
        expect(storedAnswer()).toMatchObject({ data: { status: null, isAnswer: true } });
        expect(useCanvasStore.getState().pendingAnswerChange).toBeNull();
      });
    });

    describe('WHEN they press Escape', () => {
      beforeEach(() => {
        act(() => useCanvasStore.getState().markNodeAnswer('answer'));
        fireEvent.keyDown(document, { key: 'Escape' });
      });

      test('THEN the answer stays as it was and nothing is pending', () => {
        expect(storedAnswer()).toMatchObject({ data: { status: null, isAnswer: true } });
        expect(useCanvasStore.getState().pendingAnswerChange).toBeNull();
      });
    });
  });
});
