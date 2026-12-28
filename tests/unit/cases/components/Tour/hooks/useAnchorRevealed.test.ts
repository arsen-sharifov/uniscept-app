import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { elementAt, stubAnimationFrame } from '@mocks/browser';
import { TOOL_IN_RAIL_RECT } from '@mocks/geometry';
import { useAnchorRevealed } from '@/components/Tour/hooks';

const SHEET_TOOLS = ['toolbarPan', 'toolbarDelete'];

const onPress = vi.fn();

let opener: HTMLElement;
let frames: ReturnType<typeof stubAnimationFrame>;
let rerender: (props: { anchorKey: string; stepIndex: number }) => void;

const mountTools = () =>
  document.body.append(...SHEET_TOOLS.map((anchor) => elementAt({ 'data-tour': anchor }, TOOL_IN_RAIL_RECT)));

const startStep = (anchorKey: string) => {
  ({ rerender } = renderHook((step) => useAnchorRevealed(step.anchorKey, step.stepIndex, false), {
    initialProps: { anchorKey, stepIndex: 0 },
  }));
};

beforeEach(() => {
  frames = stubAnimationFrame();
  opener = document.createElement('button');
  opener.dataset.tourOpens = SHEET_TOOLS.join(' ');
  opener.setAttribute('aria-expanded', 'false');
  opener.addEventListener('click', () => {
    onPress();
    const isOpen = opener.getAttribute('aria-expanded') === 'true';
    opener.setAttribute('aria-expanded', String(!isOpen));
    if (isOpen) document.querySelectorAll('[data-tour]').forEach((tool) => tool.remove());
    else mountTools();
  });
  document.body.append(opener);
});

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

describe('useAnchorRevealed', () => {
  describe('GIVEN a step about a tool hidden in a closed sheet', () => {
    beforeEach(() => {
      startStep('toolbarPan');
      frames.flush();
    });

    describe('WHEN the step starts', () => {
      test('THEN the sheet with the tool opens once', () => {
        expect(onPress).toHaveBeenCalledOnce();
        expect(opener).toHaveAttribute('aria-expanded', 'true');
      });
    });

    describe('WHEN the next step is about a tool of the same sheet', () => {
      beforeEach(() => {
        rerender({ anchorKey: 'toolbarDelete', stepIndex: 1 });
      });

      test('THEN the sheet stays open', () => {
        expect(opener).toHaveAttribute('aria-expanded', 'true');
      });
    });

    describe('WHEN the next step is about something else', () => {
      beforeEach(() => {
        rerender({ anchorKey: 'canvas', stepIndex: 1 });
      });

      test('THEN the sheet closes', () => {
        expect(opener).toHaveAttribute('aria-expanded', 'false');
      });
    });

    describe('WHEN the user closed the sheet before the next step', () => {
      beforeEach(() => {
        opener.click();
        rerender({ anchorKey: 'canvas', stepIndex: 1 });
      });

      test('THEN it is not opened again', () => {
        expect(opener).toHaveAttribute('aria-expanded', 'false');
      });
    });
  });

  describe('GIVEN a step about a tool that already shows', () => {
    beforeEach(() => {
      mountTools();
      startStep('toolbarPan');
    });

    describe('WHEN the step starts', () => {
      test('THEN nothing is pressed', () => {
        expect(onPress).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN a step about something no button opens', () => {
    beforeEach(() => {
      startStep('canvas');
    });

    describe('WHEN the step starts', () => {
      test('THEN nothing is pressed', () => {
        expect(onPress).not.toHaveBeenCalled();
      });
    });
  });
});
