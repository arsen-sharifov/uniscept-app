import { act, fireEvent, render, screen } from '@testing-library/react';
import { ReactFlowProvider } from '@xyflow/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { TReferenceNode } from '@interfaces';

import { listenOnPage, stubResizeObserver } from '@mocks/browser';
import {
  AUTHORSHIP_TIMES,
  CANVAS_AUTHORS,
  THREAD_ID,
  hiddenReferenceNode,
  nodeProps,
  overflowLabels,
  referenceNode,
  REFERENCE_TARGET_URL,
  resetLabelOverflow,
} from '@mocks/canvas';
import { event } from '@mocks/events';
import { TRANSLATIONS, translate } from '@mocks/i18n';
import { router } from '@mocks/navigation';
import { FORMATTED_DOCUMENT, FORMATTED_TEXT } from '@mocks/richText';
import { FULL_ACCESS } from '@mocks/roles';
import { SMART_TOOLTIP_DELAY_MS } from '@mocks/tooltip';
import { HANDLE_POSITIONS } from '@/components/Canvas/consts';
import { ReferenceNode } from '@/components/Canvas/fragments';
import { useCanvasStore, usePermissionsStore } from '@/lib/stores';

vi.mock('@/i18n', () => import('@mocks/i18n'));
vi.mock('@/lib/events', () => import('@mocks/events'));
vi.mock('next/navigation', () => import('@mocks/navigation'));

const onPagePress = vi.fn();
const onLeave = vi.fn();

const renderReference = (node: TReferenceNode) =>
  render(
    <ReactFlowProvider>
      <ReferenceNode {...nodeProps(node)} />
    </ReactFlowProvider>,
  );

const openButton = () =>
  screen.queryByRole('button', {
    name: translate('platform.canvas.reference.openLabel', { name: referenceNode('ref').data.sourceNodeLabel }),
  });

const blockedButton = () => screen.getByRole('button', { name: TRANSLATIONS.platform.canvas.reference.noAccess });

const toggle = (name: string) => screen.queryByRole('button', { name });

const restPointerOn = (element: HTMLElement) => {
  fireEvent.mouseEnter(element);
  act(() => vi.advanceTimersByTime(SMART_TOOLTIP_DELAY_MS));
};

beforeEach(() => {
  stubResizeObserver();
  listenOnPage({ mousedown: onPagePress });
});

afterEach(() => {
  vi.useRealTimers();
  resetLabelOverflow();
  useCanvasStore.getState().clearCanvas();
  usePermissionsStore.getState().clearAccess();
});

describe('ReferenceNode', () => {
  describe('GIVEN a reference a member added last year', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', FULL_ACCESS);
      useCanvasStore.getState().loadCanvas(THREAD_ID, { nodes: [], edges: [], authors: CANVAS_AUTHORS });
      renderReference(referenceNode('ref', { createdBy: 'user-2', createdAt: AUTHORSHIP_TIMES.lastYear }));
    });

    describe('WHEN it renders', () => {
      test('THEN the member who added it and the date show', () => {
        expect(screen.getByText(CANVAS_AUTHORS['user-2'].name)).toBeInTheDocument();
        expect(screen.getByText('Mar 1, 2025')).toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a reference to a node in another thread', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', FULL_ACCESS);
      renderReference(referenceNode('ref'));
    });

    describe('WHEN it renders', () => {
      test('THEN every handle can start a line from the reference as well as end one on it', () => {
        expect(document.querySelectorAll('.react-flow__handle.source')).toHaveLength(HANDLE_POSITIONS.length);
        expect(document.querySelectorAll('.react-flow__handle.target')).toHaveLength(0);
      });

      test('THEN the source node, its workspace and thread show under the reference band', () => {
        expect(screen.getByText(TRANSLATIONS.platform.canvas.reference.badge)).toBeInTheDocument();
        expect(screen.getByText('Origin node')).toBeInTheDocument();
        expect(screen.getByText('Other workspace')).toBeInTheDocument();
        expect(screen.getByText('Other thread')).toBeInTheDocument();
        expect(openButton()).toHaveAttribute('aria-disabled', 'false');
      });
    });

    describe('WHEN the pointer rests on the open button', () => {
      beforeEach(() => {
        vi.useFakeTimers();
        restPointerOn(openButton()!);
      });

      test('THEN no tooltip speaks of missing access', () => {
        expect(screen.queryByRole('tooltip')).not.toBeInTheDocument();
      });
    });

    describe('WHEN the open button is tapped while a text field keeps the focus', () => {
      beforeEach(() => {
        render(<textarea onBlur={() => onLeave(router.push.mock.calls.length)} />);
        screen.getByRole('textbox').focus();
        fireEvent.click(openButton()!);
      });

      test('THEN the field is left before the other thread opens', () => {
        expect(onLeave).toHaveBeenCalledExactlyOnceWith(0);
        expect(router.push).toHaveBeenCalledExactlyOnceWith(REFERENCE_TARGET_URL);
      });
    });

    describe('WHEN the open button is clicked', () => {
      beforeEach(() => {
        fireEvent.click(openButton()!);
      });

      test('THEN the referenced node opens in its thread', () => {
        expect(router.push).toHaveBeenCalledExactlyOnceWith(REFERENCE_TARGET_URL);
      });
    });

    describe('WHEN the pointer goes down on the open button', () => {
      beforeEach(() => {
        fireEvent.mouseDown(openButton()!);
      });

      test('THEN the press stays on the button instead of reaching the canvas', () => {
        expect(onPagePress).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN a reference to a node with a long formatted text', () => {
    beforeEach(() => {
      overflowLabels();
      renderReference(
        referenceNode('ref', { sourceNodeLabel: FORMATTED_TEXT, sourceNodeRichLabel: FORMATTED_DOCUMENT }),
      );
    });

    describe('WHEN it renders', () => {
      test('THEN the text keeps its formatting and is cut with an offer to show more', () => {
        expect(screen.getByText('now').tagName).toBe('STRONG');
        expect(screen.getByText('now').closest('[data-rich-text]')).toHaveClass('line-clamp-10');
        expect(toggle(TRANSLATIONS.platform.canvas.node.showMore)).toBeInTheDocument();
      });
    });

    describe('WHEN the rest of the text is asked for', () => {
      beforeEach(() => {
        fireEvent.click(toggle(TRANSLATIONS.platform.canvas.node.showMore)!);
      });

      test('THEN the whole text shows with an offer to show less', () => {
        expect(screen.getByText('now').closest('[data-rich-text]')).not.toHaveClass('line-clamp-10');
        expect(toggle(TRANSLATIONS.platform.canvas.node.showLess)).toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a reference to a node in a thread the member cannot see', () => {
    beforeEach(() => {
      renderReference(hiddenReferenceNode('ref'));
    });

    describe('WHEN it renders', () => {
      test('THEN the text stays without the place of the node and the usual arrow is blocked', () => {
        expect(screen.getByText('Origin node')).toHaveClass('text-[color:var(--text-strong)]');
        expect(screen.queryByText(TRANSLATIONS.platform.canvas.reference.workspaceFallback)).not.toBeInTheDocument();
        expect(openButton()).not.toBeInTheDocument();
        expect(blockedButton()).toHaveAttribute('aria-disabled', 'true');
        expect(blockedButton().querySelector('.lucide-arrow-up-right')).toHaveClass('opacity-40');
      });
    });

    describe('WHEN the pointer rests on the blocked arrow', () => {
      beforeEach(() => {
        vi.useFakeTimers();
        restPointerOn(blockedButton());
      });

      test('THEN a tooltip says that there is no access', () => {
        expect(screen.getByRole('tooltip')).toHaveTextContent(TRANSLATIONS.platform.canvas.reference.noAccess);
      });
    });

    describe('WHEN the blocked arrow is pressed', () => {
      beforeEach(() => {
        fireEvent.click(blockedButton());
      });

      test('THEN a message says that there is no access and nothing opens', () => {
        expect(event.info).toHaveBeenCalledExactlyOnceWith(TRANSLATIONS.platform.canvas.reference.noAccess);
        expect(router.push).not.toHaveBeenCalled();
      });
    });

    describe('WHEN the blocked arrow is pressed twice in a row', () => {
      beforeEach(() => {
        fireEvent.click(blockedButton(), { detail: 1 });
        fireEvent.click(blockedButton(), { detail: 2 });
      });

      test('THEN the message shows once', () => {
        expect(event.info).toHaveBeenCalledOnce();
      });
    });
  });

  describe('GIVEN a reference whose workspace name did not arrive', () => {
    beforeEach(() => {
      renderReference(referenceNode('ref', { sourceWorkspaceName: '' }));
    });

    describe('WHEN it renders', () => {
      test('THEN the workspace falls back to the generic name', () => {
        expect(screen.getByText(TRANSLATIONS.platform.canvas.reference.workspaceFallback)).toBeInTheDocument();
        expect(openButton()).toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a reference to a node that has no text yet', () => {
    beforeEach(() => {
      renderReference(referenceNode('ref', { sourceNodeLabel: '' }));
    });

    describe('WHEN it renders', () => {
      test('THEN a muted placeholder names the node, also for the open button', () => {
        expect(screen.getByText(TRANSLATIONS.platform.canvas.node.placeholder)).toHaveClass(
          'text-[color:var(--text-subtle)]',
        );
        expect(
          screen.getByRole('button', {
            name: translate('platform.canvas.reference.openLabel', {
              name: TRANSLATIONS.platform.canvas.node.placeholder,
            }),
          }),
        ).toBeInTheDocument();
      });
    });
  });
});
