import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { THREAD_ID, canvasEdge, canvasNode, questionNode } from '@mocks/canvas';
import { TRANSLATIONS } from '@mocks/i18n';
import { EDIT_ACCESS } from '@mocks/roles';
import { ResolutionBar } from '@/components/Canvas/fragments';
import { useCanvasStore, usePermissionsStore } from '@/lib/stores';

vi.mock('@/i18n', () => import('@mocks/i18n'));

afterEach(() => {
  useCanvasStore.getState().clearCanvas();
  usePermissionsStore.getState().clearAccess();
});

describe('ResolutionBar', () => {
  describe('GIVEN a thread whose answer is validated under the question', () => {
    beforeEach(() => {
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [questionNode('q'), canvasNode('n1', { status: 'valid', isAnswer: true })],
        edges: [canvasEdge('e1', 'q', 'n1')],
        authors: {},
      });
      render(<ResolutionBar />);
    });

    describe('WHEN the bar renders', () => {
      test('THEN the thread is announced as resolved', () => {
        expect(screen.getByText(TRANSLATIONS.platform.canvas.resolution.resolved)).toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a resolved thread and a place for the mark in a row', () => {
    beforeEach(() => {
      useCanvasStore.setState({ nodes: [canvasNode('n1', { isAnswer: true })] });
      render(<ResolutionBar isInline />);
    });

    describe('WHEN the mark renders', () => {
      test('THEN it stands in the row instead of over the canvas', () => {
        const mark = screen.getByText(TRANSLATIONS.platform.canvas.resolution.resolved).parentElement;

        expect(mark).toHaveClass('ml-auto');
        expect(mark).not.toHaveClass('absolute');
      });
    });
  });

  describe('GIVEN a thread whose answer was saved as invalid earlier', () => {
    beforeEach(() => {
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [questionNode('q'), canvasNode('n1', { isAnswer: true, status: 'invalid' })],
        edges: [canvasEdge('e1', 'q', 'n1')],
        authors: {},
      });
      render(<ResolutionBar />);
    });

    describe('WHEN the bar renders', () => {
      test('THEN nothing is announced', () => {
        expect(screen.queryByText(TRANSLATIONS.platform.canvas.resolution.resolved)).not.toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a thread whose answer has no verdict and no line leads to it', () => {
    beforeEach(() => {
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [questionNode('q'), canvasNode('n1', { isAnswer: true })],
        edges: [],
        authors: {},
      });
      render(<ResolutionBar />);
    });

    describe('WHEN the bar renders', () => {
      test('THEN the thread is announced as resolved', () => {
        expect(screen.getByText(TRANSLATIONS.platform.canvas.resolution.resolved)).toBeInTheDocument();
      });
    });
  });

  describe('GIVEN an editor on a resolved thread', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, {
        nodes: [questionNode('q'), canvasNode('n1', { isAnswer: true })],
        edges: [],
        authors: {},
      });
      render(<ResolutionBar />);
    });

    describe('WHEN the answer is marked invalid', () => {
      beforeEach(() => {
        act(() => useCanvasStore.getState().setNodeStatus('n1', 'invalid'));
      });

      test('THEN the announcement disappears', () => {
        expect(screen.queryByText(TRANSLATIONS.platform.canvas.resolution.resolved)).not.toBeInTheDocument();
      });
    });
  });
});
