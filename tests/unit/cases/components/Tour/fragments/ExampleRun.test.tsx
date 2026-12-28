import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { type ReactNode, StrictMode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { TTourStepKey } from '@interfaces';
import { COMPACT_SCREEN_QUERY, EXAMPLE_CANVAS_TIMEOUT_MS } from '@constants';
import {
  elementAt,
  scrollerAt,
  stubAnimationFrame,
  stubMediaQueries,
  stubProperty,
  stubResizeObserver,
  stubScrollIntoView,
} from '@mocks/browser';
import { THREAD_ID, questionNode } from '@mocks/canvas';
import { event } from '@mocks/events';
import { LANDSCAPE_COMMENTS_RECT, LANDSCAPE_PHONE_SCREEN, LANDSCAPE_STEP_CARD_SIZE } from '@mocks/geometry';
import { TRANSLATIONS } from '@mocks/i18n';
import {
  snapshot,
  EXAMPLE_CREATE_ERROR,
  HIDDEN_RESOLVED_THREAD_RECT,
  RESOLVED_THREAD_RECT,
  SIDEBAR_TREE_RECT,
} from '@mocks/onboarding';
import { FULL_ACCESS } from '@mocks/roles';
import { ECanvasTool } from '@/components/tools';
import { ExampleRun } from '@/components/Tour';
import { EXAMPLE_GUIDE_ID, findGuide, useOnboardingStore } from '@/lib/onboarding';
import { useCanvasStore, usePermissionsStore } from '@/lib/stores';

vi.mock('@/i18n', () => import('@mocks/i18n'));
vi.mock('@/lib/events', () => import('@mocks/events'));

const guide = findGuide(EXAMPLE_GUIDE_ID)!;
const lastIndex = guide.steps.length - 1;
const onCreateExample = vi.fn<(name: string) => Promise<string | null>>();
const onDeleteExample = vi.fn<(id: string) => Promise<void>>();

const indexOf = (copyKey: TTourStepKey) => guide.steps.findIndex((step) => step.copyKey === copyKey);

const threadStep = indexOf('exampleThread');
const capsuleStep = indexOf('exampleCapsule');
const doubtStep = indexOf('exampleDoubt');
const resolvedStep = indexOf('exampleResolved');

const exampleRun = (stepIndex: number, state = snapshot()) => (
  <ExampleRun
    guide={guide}
    stepIndex={stepIndex}
    snapshot={state}
    onCreateExample={onCreateExample}
    onDeleteExample={onDeleteExample}
  />
);

const button = (name: string) => screen.queryByRole('button', { name });

let frames: ReturnType<typeof stubAnimationFrame>;
let observer: ReturnType<typeof stubResizeObserver>;
let rerender: (ui: ReactNode) => void;

beforeEach(() => {
  vi.useFakeTimers();
  frames = stubAnimationFrame();
  observer = stubResizeObserver();
  vi.spyOn(HTMLDialogElement.prototype, 'offsetWidth', 'get').mockReturnValue(400);
  vi.spyOn(HTMLDialogElement.prototype, 'offsetHeight', 'get').mockReturnValue(220);
  usePermissionsStore.getState().setAccess('ws-1', 'user-1', FULL_ACCESS);
  onCreateExample.mockResolvedValue(THREAD_ID);
  onDeleteExample.mockResolvedValue();
});

afterEach(() => {
  document.body.replaceChildren();
  useOnboardingStore.getState().forget();
  useCanvasStore.getState().clearCanvas();
  usePermissionsStore.getState().clearAccess();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('ExampleRun', () => {
  describe('GIVEN the scene that creates the example thread', () => {
    beforeEach(() => {
      useOnboardingStore.setState({ run: { guideId: EXAMPLE_GUIDE_ID, stepIndex: threadStep } });
    });

    describe('WHEN it starts and the canvas is still on its way', () => {
      beforeEach(async () => {
        render(exampleRun(threadStep));
        act(() => observer.resize());
        await act(() => vi.advanceTimersByTimeAsync(0));
      });

      test('THEN the thread is created under the example name and next waits for it', () => {
        expect(onCreateExample).toHaveBeenCalledExactlyOnceWith(TRANSLATIONS.platform.onboarding.example.threadName);
        expect(button(TRANSLATIONS.platform.onboarding.stepNext)).toBeDisabled();
      });
    });

    describe('WHEN the canvas of the new thread opens', () => {
      beforeEach(async () => {
        render(exampleRun(threadStep));
        act(() => observer.resize());
        await act(() => vi.advanceTimersByTimeAsync(0));
        act(() =>
          useCanvasStore.getState().loadCanvas(THREAD_ID, { nodes: [questionNode('q')], edges: [], authors: {} }),
        );
        await act(() => vi.runAllTimersAsync());
      });

      test('THEN the opener writes the question and next is offered', () => {
        expect(useCanvasStore.getState().nodes.at(0)?.data.label).toBe(
          TRANSLATIONS.platform.onboarding.example.question,
        );
        expect(button(TRANSLATIONS.platform.onboarding.stepNext)).toBeEnabled();
      });
    });

    describe('WHEN the thread cannot be created', () => {
      beforeEach(async () => {
        onCreateExample.mockResolvedValue(null);
        render(exampleRun(threadStep));
        await act(() => vi.advanceTimersByTimeAsync(0));
      });

      test('THEN the tour steps out', () => {
        expect(useOnboardingStore.getState().run).toBeNull();
      });
    });

    describe('WHEN the example closes while the thread is created and creation then fails', () => {
      beforeEach(async () => {
        const creation = Promise.withResolvers<string | null>();
        onCreateExample.mockReturnValue(creation.promise);
        render(exampleRun(threadStep));
        cleanup();
        creation.reject(EXAMPLE_CREATE_ERROR);
        await act(() => vi.advanceTimersByTimeAsync(0));
      });

      test('THEN the failure is only logged and the run is left to whoever closed it', () => {
        expect(event.error).toHaveBeenCalledExactlyOnceWith(EXAMPLE_CREATE_ERROR, {
          toast: false,
          context: 'onboarding.example',
        });
        expect(useOnboardingStore.getState().run).not.toBeNull();
      });
    });

    describe('WHEN the canvas never opens', () => {
      beforeEach(async () => {
        render(exampleRun(threadStep));
        await act(() => vi.advanceTimersByTimeAsync(EXAMPLE_CANVAS_TIMEOUT_MS));
      });

      test('THEN the failure is reported and the tour steps out', () => {
        expect(event.error).toHaveBeenCalledExactlyOnceWith(expect.any(Error), {
          title: TRANSLATIONS.common.errorTitles.loadFailed,
          context: 'onboarding.example',
        });
        expect(useOnboardingStore.getState().run).toBeNull();
      });
    });
  });

  describe('GIVEN the example canvas is open', () => {
    beforeEach(async () => {
      useOnboardingStore.setState({ run: { guideId: EXAMPLE_GUIDE_ID, stepIndex: threadStep } });
      rerender = render(exampleRun(threadStep)).rerender;
      act(() => observer.resize());
      await act(() => vi.advanceTimersByTimeAsync(0));
      act(() =>
        useCanvasStore.getState().loadCanvas(THREAD_ID, { nodes: [questionNode('q')], edges: [], authors: {} }),
      );
      await act(() => vi.runAllTimersAsync());
    });

    describe('WHEN the other user takes their turn', () => {
      beforeEach(async () => {
        useOnboardingStore.setState({ run: { guideId: EXAMPLE_GUIDE_ID, stepIndex: capsuleStep } });
        rerender(exampleRun(capsuleStep));
        await act(() => vi.runAllTimersAsync());
      });

      test('THEN their answer and the reason under it are placed, written and linked by themselves', () => {
        const { nodes, edges } = useCanvasStore.getState();

        expect(nodes.map((node) => node.data.label)).toEqual(
          expect.arrayContaining([
            TRANSLATIONS.platform.onboarding.example.nodes.capsule,
            TRANSLATIONS.platform.onboarding.example.nodes.oneButton,
          ]),
        );
        expect(edges).toHaveLength(2);
      });
    });

    describe('WHEN another thread is opened in the middle of a turn', () => {
      beforeEach(async () => {
        useOnboardingStore.setState({ run: { guideId: EXAMPLE_GUIDE_ID, stepIndex: capsuleStep } });
        rerender(exampleRun(capsuleStep));
        await act(() => vi.advanceTimersByTimeAsync(0));
        act(() =>
          useCanvasStore
            .getState()
            .loadCanvas('other-thread', { nodes: [questionNode('other-q')], edges: [], authors: {} }),
        );
        await act(() => vi.runAllTimersAsync());
      });

      test('THEN the tour steps out and nothing is written into the other thread', () => {
        const { threadId, nodes, edges } = useCanvasStore.getState();

        expect(useOnboardingStore.getState().run).toBeNull();
        expect({ threadId, nodeIds: nodes.map((node) => node.id), edges }).toEqual({
          threadId: 'other-thread',
          nodeIds: ['other-q'],
          edges: [],
        });
      });
    });

    describe('WHEN the example closes with a tool still picked and comments open', () => {
      beforeEach(() => {
        act(() => {
          useCanvasStore.getState().setActiveTool(ECanvasTool.AddNode);
          useCanvasStore.getState().setOpenCommentsNodeId('q');
        });
        cleanup();
      });

      test('THEN the tool is handed back and the comments panel is closed', () => {
        expect(useCanvasStore.getState()).toMatchObject({ activeTool: ECanvasTool.Select, openCommentsNodeId: null });
      });
    });

    describe('WHEN the last scene asks what to do with the example', () => {
      beforeEach(() => {
        useOnboardingStore.setState({ run: { guideId: EXAMPLE_GUIDE_ID, stepIndex: lastIndex } });
        rerender(exampleRun(lastIndex));
      });

      test('THEN it offers to keep or delete it instead of next', () => {
        expect(button(TRANSLATIONS.platform.onboarding.example.keep)).toBeInTheDocument();
        expect(button(TRANSLATIONS.platform.onboarding.example.remove)).toBeInTheDocument();
        expect(button(TRANSLATIONS.platform.onboarding.stepNext)).not.toBeInTheDocument();
      });
    });

    describe('WHEN the user keeps the example', () => {
      beforeEach(() => {
        useOnboardingStore.setState({ run: { guideId: EXAMPLE_GUIDE_ID, stepIndex: lastIndex } });
        rerender(exampleRun(lastIndex));
        fireEvent.click(button(TRANSLATIONS.platform.onboarding.example.keep)!);
      });

      test('THEN the guide finishes and the thread stays', () => {
        expect(useOnboardingStore.getState().completedGuides).toContain(EXAMPLE_GUIDE_ID);
        expect(onDeleteExample).not.toHaveBeenCalled();
      });
    });

    describe('WHEN the user deletes the example and its canvas closes on the way', () => {
      beforeEach(async () => {
        onDeleteExample.mockImplementation(async () => useCanvasStore.getState().clearCanvas());
        useOnboardingStore.setState({ run: { guideId: EXAMPLE_GUIDE_ID, stepIndex: lastIndex } });
        rerender(exampleRun(lastIndex));
        fireEvent.click(button(TRANSLATIONS.platform.onboarding.example.remove)!);
        await act(() => vi.advanceTimersByTimeAsync(0));
      });

      test('THEN the example thread is deleted and the guide finishes', () => {
        expect(onDeleteExample).toHaveBeenCalledExactlyOnceWith(THREAD_ID);
        expect(useOnboardingStore.getState().completedGuides).toContain(EXAMPLE_GUIDE_ID);
      });
    });
  });

  describe('GIVEN the app renders in strict mode', () => {
    beforeEach(() => {
      useOnboardingStore.setState({ run: { guideId: EXAMPLE_GUIDE_ID, stepIndex: threadStep } });
    });

    describe('WHEN the thread scene mounts and its effects run twice', () => {
      beforeEach(async () => {
        render(<StrictMode>{exampleRun(threadStep)}</StrictMode>);
        await act(() => vi.advanceTimersByTimeAsync(0));
      });

      test('THEN the example thread is still created only once', () => {
        expect(onCreateExample).toHaveBeenCalledOnce();
      });
    });
  });

  describe('GIVEN a scene one of the speakers plays on the canvas', () => {
    beforeEach(() => {
      useOnboardingStore.setState({ run: { guideId: EXAMPLE_GUIDE_ID, stepIndex: capsuleStep } });
    });

    describe('WHEN its card is measured', () => {
      beforeEach(() => {
        render(exampleRun(capsuleStep));
        act(() => observer.resize());
      });

      test('THEN the card docks in the bottom-left corner, clear of the middle of the canvas', () => {
        expect(screen.getByRole('dialog')).toHaveStyle({ left: '12px', top: '536px' });
      });
    });
  });

  describe('GIVEN the scene that leaves a comment on a phone held sideways', () => {
    beforeEach(() => {
      stubProperty(window, 'innerWidth', LANDSCAPE_PHONE_SCREEN.width);
      stubProperty(window, 'innerHeight', LANDSCAPE_PHONE_SCREEN.height);
      stubProperty(document, 'elementsFromPoint', () => []);
      vi.spyOn(HTMLDialogElement.prototype, 'offsetWidth', 'get').mockReturnValue(LANDSCAPE_STEP_CARD_SIZE.width);
      vi.spyOn(HTMLDialogElement.prototype, 'offsetHeight', 'get').mockReturnValue(LANDSCAPE_STEP_CARD_SIZE.height);
      stubMediaQueries().change(COMPACT_SCREEN_QUERY, true);
      document.body.append(elementAt({ 'data-tour': 'canvasCommentsPanel' }, LANDSCAPE_COMMENTS_RECT));
      useOnboardingStore.setState({ run: { guideId: EXAMPLE_GUIDE_ID, stepIndex: doubtStep } });
    });

    describe('WHEN the comments open along the bottom', () => {
      beforeEach(() => {
        render(exampleRun(doubtStep, snapshot({ openCommentsNodeId: 'bean' })));
        act(() => observer.resize());
        act(() => frames.flush());
      });

      test('THEN the card moves up and leaves the comment readable', () => {
        expect(screen.getByRole('dialog')).toHaveStyle({ left: '432px', top: '12px' });
      });
    });
  });

  describe('GIVEN the scene that points at the resolved thread in the sidebar', () => {
    beforeEach(() => {
      stubProperty(document, 'elementsFromPoint', () => []);
      document.body.append(elementAt({ 'data-tour': 'sidebarThreadResolved' }, RESOLVED_THREAD_RECT));
      useOnboardingStore.setState({ run: { guideId: EXAMPLE_GUIDE_ID, stepIndex: resolvedStep } });
    });

    describe('WHEN its card is measured', () => {
      beforeEach(() => {
        render(exampleRun(resolvedStep));
        act(() => observer.resize());
        act(() => frames.flush());
      });

      test('THEN the card sits beside the thread instead of covering it', () => {
        expect(screen.getByRole('dialog')).toHaveStyle({ left: '262px', top: '206px' });
      });
    });
  });

  describe('GIVEN the scene that points at a resolved thread scrolled out of the sidebar list', () => {
    let scrollIntoView: ReturnType<typeof stubScrollIntoView>;

    beforeEach(() => {
      stubMediaQueries();
      scrollIntoView = stubScrollIntoView();
      stubProperty(document, 'elementsFromPoint', () => []);
      document.body.append(
        scrollerAt(SIDEBAR_TREE_RECT, elementAt({ 'data-tour': 'sidebarThreadResolved' }, HIDDEN_RESOLVED_THREAD_RECT)),
      );
      useOnboardingStore.setState({ run: { guideId: EXAMPLE_GUIDE_ID, stepIndex: resolvedStep } });
    });

    describe('WHEN the scene starts', () => {
      beforeEach(() => {
        render(exampleRun(resolvedStep));
        act(() => observer.resize());
        act(() => frames.flush());
      });

      test('THEN the sidebar list scrolls the thread into view', () => {
        expect(scrollIntoView).toHaveBeenCalledExactlyOnceWith({ block: 'nearest', behavior: 'smooth' });
      });
    });
  });

  describe('GIVEN a running example', () => {
    beforeEach(() => {
      useOnboardingStore.setState({ run: { guideId: EXAMPLE_GUIDE_ID, stepIndex: indexOf('exampleIntro') } });
      render(exampleRun(indexOf('exampleIntro')));
    });

    describe('WHEN the user leaves it', () => {
      beforeEach(() => {
        fireEvent.click(screen.getByTitle(TRANSLATIONS.platform.onboarding.quit));
      });

      test('THEN the run is dropped', () => {
        expect(useOnboardingStore.getState().run).toBeNull();
      });
    });
  });
});
