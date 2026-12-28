import { act, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { ITourSnapshot, TGuideId, TTourStepKey } from '@interfaces';
import { COMPACT_SCREEN_QUERY, LOST_TARGET_MS, SPOTLIGHT_PADDING, TOUR_VIEWPORT_MARGIN } from '@constants';
import {
  elementAt,
  stubAnimationFrame,
  stubMediaQueries,
  stubPerformanceNow,
  stubProperty,
  stubResizeObserver,
} from '@mocks/browser';
import {
  PHONE_FOCUSED_FIELD_RECT,
  PHONE_MOVE_DIALOG_RECT,
  PHONE_NODE_UNDER_CARD_RECT,
  PHONE_ROW_MENU_RECT,
  PHONE_SCREEN,
  PHONE_STEP_CARD_SIZE,
  PHONE_TREE_RECT,
  RUN_SWITCHER_RECT,
} from '@mocks/geometry';
import { TRANSLATIONS } from '@mocks/i18n';
import { NO_TOUR_ACCESS, snapshot } from '@mocks/onboarding';
import { TourRun } from '@/components/Tour';
import { findGuide, useOnboardingStore } from '@/lib/onboarding';

vi.mock('@/i18n', () => import('@mocks/i18n'));

const stepIndexOf = (guideId: TGuideId, copyKey: TTourStepKey) =>
  findGuide(guideId)?.steps.findIndex((step) => step.copyKey === copyKey) ?? -1;

const tourRun = (guideId: TGuideId, copyKey: TTourStepKey, state: ITourSnapshot) => (
  <TourRun guide={findGuide(guideId)!} stepIndex={stepIndexOf(guideId, copyKey)} snapshot={state} />
);

const spotlightRing = () => document.querySelector('[data-tour-scrim] rect');

let ring: Element | null;
let observer: ReturnType<typeof stubResizeObserver>;

beforeEach(() => {
  observer = stubResizeObserver();
});

afterEach(() => useOnboardingStore.getState().forget());

describe('TourRun', () => {
  describe('GIVEN a step that waits for a workspace', () => {
    beforeEach(() => {
      useOnboardingStore.setState({ run: { guideId: 'base', stepIndex: stepIndexOf('base', 'baseWorkspace') } });
    });

    describe('WHEN the workspace appears while the step is open', () => {
      beforeEach(() => {
        const { rerender } = render(tourRun('base', 'baseWorkspace', snapshot()));
        rerender(tourRun('base', 'baseWorkspace', snapshot({ workspaceCount: 1 })));
      });

      test('THEN the run moves on by itself', () => {
        expect(useOnboardingStore.getState().run?.stepIndex).toBe(stepIndexOf('base', 'baseWorkspace') + 1);
      });
    });

    describe('WHEN the workspace already exists on arrival', () => {
      beforeEach(() => {
        render(tourRun('base', 'baseWorkspace', snapshot({ workspaceCount: 1 })));
      });

      test('THEN the step waits to be read and offers next', () => {
        expect(useOnboardingStore.getState().run?.stepIndex).toBe(stepIndexOf('base', 'baseWorkspace'));
        expect(screen.getByText(TRANSLATIONS.platform.onboarding.stepNext)).toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a step that waits for an open thread', () => {
    let rerender: (ui: ReactNode) => void;

    beforeEach(() => {
      useOnboardingStore.setState({ run: { guideId: 'base', stepIndex: stepIndexOf('base', 'baseThread') } });
      rerender = render(tourRun('base', 'baseThread', snapshot({ workspaceCount: 1, threadId: 'thread-1' }))).rerender;
    });

    describe('WHEN the thread that was open on arrival closes', () => {
      beforeEach(() => {
        rerender(tourRun('base', 'baseThread', snapshot({ workspaceCount: 1 })));
      });

      test('THEN it waits for the action again instead of offering next', () => {
        expect(useOnboardingStore.getState().run?.stepIndex).toBe(stepIndexOf('base', 'baseThread'));
        expect(screen.queryByText(TRANSLATIONS.platform.onboarding.stepNext)).not.toBeInTheDocument();
        expect(screen.getByText(TRANSLATIONS.platform.onboarding.stepWaiting)).toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a step the account has no right to perform', () => {
    beforeEach(() => {
      useOnboardingStore.setState({ run: { guideId: 'canvas', stepIndex: stepIndexOf('canvas', 'commentsOpen') } });
    });

    describe('WHEN the run reaches it', () => {
      beforeEach(() => {
        render(tourRun('canvas', 'commentsOpen', snapshot({ threadId: 'thread-1', permissions: NO_TOUR_ACCESS })));
      });

      test('THEN it is skipped', () => {
        expect(useOnboardingStore.getState().run?.stepIndex).toBe(stepIndexOf('canvas', 'commentsOpen') + 1);
      });
    });
  });

  describe('GIVEN a step whose target is on screen', () => {
    beforeEach(() => {
      const frames = stubAnimationFrame();
      document.body.append(elementAt({ 'data-tour': 'sidebarWorkspaceSwitcher' }, RUN_SWITCHER_RECT));
      useOnboardingStore.setState({ run: { guideId: 'base', stepIndex: stepIndexOf('base', 'baseWorkspace') } });
      render(tourRun('base', 'baseWorkspace', snapshot()));
      act(() => frames.flush());
      ring = spotlightRing();
    });

    afterEach(() => {
      document.querySelector('[data-tour="sidebarWorkspaceSwitcher"]')?.remove();
      vi.unstubAllGlobals();
    });

    describe('WHEN the dimmed area around it is pressed', () => {
      beforeEach(() => {
        fireEvent.pointerDown(document.querySelector('[data-tour-scrim]')!);
      });

      test('THEN the ring around the target pulses again', () => {
        expect(spotlightRing()).toBeInTheDocument();
        expect(spotlightRing()).not.toBe(ring);
      });
    });
  });

  describe('GIVEN the step that files a thread, on a touch screen', () => {
    let frames: ReturnType<typeof stubAnimationFrame>;
    let tree: HTMLElement;
    let overlay: HTMLElement;

    const cover = (anchor: string, rect: Partial<DOMRect>) => {
      overlay = elementAt({ open: '' }, rect, 'dialog');
      overlay.append(elementAt({ 'data-tour': anchor }, rect));
      document.body.append(overlay);
      stubProperty(document, 'elementsFromPoint', () => [overlay]);
    };

    beforeEach(() => {
      frames = stubAnimationFrame();
      tree = elementAt({ 'data-tour': 'sidebarTree' }, PHONE_TREE_RECT);
      document.body.append(tree);
      useOnboardingStore.setState({
        run: { guideId: 'workspace', stepIndex: stepIndexOf('workspace', 'structureNest') },
      });
    });

    afterEach(() => {
      tree.remove();
      overlay.remove();
      vi.unstubAllGlobals();
    });

    describe('WHEN the row menu covers the tree', () => {
      beforeEach(() => {
        cover('sidebarRowMove', PHONE_ROW_MENU_RECT);
        render(tourRun('workspace', 'structureNest', snapshot({ workspaceCount: 1, folderCount: 1 })));
        act(() => frames.flush());
      });

      test('THEN the step keeps its instruction instead of calling the menu an obstacle', () => {
        expect(screen.getByText(TRANSLATIONS.platform.onboarding.steps.structureNest.title)).toBeInTheDocument();
        expect(screen.queryByText(TRANSLATIONS.platform.onboarding.blockedTitle)).not.toBeInTheDocument();
      });
    });

    describe('WHEN the move dialog covers the tree', () => {
      beforeEach(() => {
        cover('sidebarMoveDialog', PHONE_MOVE_DIALOG_RECT);
        render(tourRun('workspace', 'structureNest', snapshot({ workspaceCount: 1, folderCount: 1 })));
        act(() => frames.flush());
      });

      test('THEN the step keeps its instruction and lights the dialog', () => {
        expect(screen.getByText(TRANSLATIONS.platform.onboarding.steps.structureNest.title)).toBeInTheDocument();
        expect(screen.queryByText(TRANSLATIONS.platform.onboarding.blockedTitle)).not.toBeInTheDocument();
        expect(spotlightRing()).toHaveAttribute('y', String(PHONE_MOVE_DIALOG_RECT.top - SPOTLIGHT_PADDING));
      });
    });
  });

  describe('GIVEN a phone', () => {
    let target: HTMLElement;

    const openStep = (copyKey: TTourStepKey, state: ITourSnapshot) => {
      const frames = stubAnimationFrame();
      useOnboardingStore.setState({ run: { guideId: 'base', stepIndex: stepIndexOf('base', copyKey) } });
      render(tourRun('base', copyKey, state));
      act(() => observer.resize());
      act(() => frames.flush());
    };

    beforeEach(() => {
      stubProperty(window, 'innerWidth', PHONE_SCREEN.width);
      stubProperty(window, 'innerHeight', PHONE_SCREEN.height);
      vi.spyOn(HTMLDialogElement.prototype, 'offsetWidth', 'get').mockReturnValue(PHONE_STEP_CARD_SIZE.width);
      vi.spyOn(HTMLDialogElement.prototype, 'offsetHeight', 'get').mockReturnValue(PHONE_STEP_CARD_SIZE.height);
      stubMediaQueries().change(COMPACT_SCREEN_QUERY, true);
    });

    afterEach(() => {
      target.remove();
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    });

    describe('WHEN a step about a node high on the canvas opens', () => {
      beforeEach(() => {
        stubProperty(document, 'elementsFromPoint', () => []);
        target = elementAt({ 'data-tour': 'canvasNode' }, PHONE_NODE_UNDER_CARD_RECT);
        document.body.append(target);
        openStep('baseNodeText', snapshot({ workspaceCount: 1, threadId: 'thread-1' }));
      });

      test('THEN the card keeps its place at the top and leaves the node to the canvas', () => {
        expect(screen.getByRole('dialog', { hidden: true })).toHaveStyle({ left: '12px', top: '12px' });
      });
    });

    describe('WHEN a step about the sidebar opens while a name is being typed there', () => {
      beforeEach(() => {
        target = elementAt({}, PHONE_FOCUSED_FIELD_RECT, 'input');
        document.body.append(target);
        target.focus();
        openStep('baseThread', snapshot({ workspaceCount: 1 }));
      });

      test('THEN the card moves to the bottom, off the field', () => {
        expect(screen.getByRole('dialog', { hidden: true })).toHaveStyle({
          left: '12px',
          top: `${PHONE_SCREEN.height - PHONE_STEP_CARD_SIZE.height - TOUR_VIEWPORT_MARGIN}px`,
        });
      });
    });
  });

  describe('GIVEN a canvas step whose thread was closed behind the tour', () => {
    let frames: ReturnType<typeof stubAnimationFrame>;
    let clock: ReturnType<typeof stubPerformanceNow>;

    beforeEach(() => {
      frames = stubAnimationFrame();
      clock = stubPerformanceNow();
      clock.advance(1);
      useOnboardingStore.setState({ run: { guideId: 'base', stepIndex: stepIndexOf('base', 'baseQuestion') } });
      render(tourRun('base', 'baseQuestion', snapshot({ workspaceCount: 1 })));
      act(() => frames.flush());
    });

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    describe('WHEN its target stays missing past the lost delay', () => {
      beforeEach(() => {
        clock.advance(LOST_TARGET_MS);
        act(() => frames.flush());
      });

      test('THEN the run steps back to the step that opens a thread', () => {
        expect(useOnboardingStore.getState().run?.stepIndex).toBe(stepIndexOf('base', 'baseThread'));
      });
    });
  });

  describe('GIVEN a run whose step index is past the end of its guide', () => {
    describe('WHEN it renders', () => {
      beforeEach(() => {
        const guide = findGuide('base')!;
        render(<TourRun guide={guide} stepIndex={guide.steps.length} snapshot={snapshot()} />);
      });

      test('THEN nothing is shown and the run is left alone', () => {
        expect(screen.queryByRole('dialog', { hidden: true })).not.toBeInTheDocument();
        expect(useOnboardingStore.getState().run).toBeNull();
      });
    });
  });

  describe('GIVEN a running step', () => {
    beforeEach(() => {
      useOnboardingStore.setState({ run: { guideId: 'base', stepIndex: stepIndexOf('base', 'baseIntro') } });
      render(tourRun('base', 'baseIntro', snapshot()));
    });

    describe('WHEN the user leaves the tour', () => {
      beforeEach(() => {
        act(() => screen.getByTitle(TRANSLATIONS.platform.onboarding.quit).click());
      });

      test('THEN the run is dropped and the offer counts as answered', () => {
        expect(useOnboardingStore.getState()).toMatchObject({ run: null, offerAnswered: true });
      });
    });
  });
});
