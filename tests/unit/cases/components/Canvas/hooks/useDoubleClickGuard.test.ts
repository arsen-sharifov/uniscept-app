import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import type { IUseDoubleClickGuardResult } from '@interfaces';

import { elementAt, reactClick } from '@mocks/browser';
import { useDoubleClickGuard } from '@/components/Canvas/hooks';

const onStop = vi.fn();

let guard: { current: IUseDoubleClickGuardResult };
let buttonIcon: HTMLElement;
let text: HTMLElement;

const doubleClick = (first: HTMLElement, second: HTMLElement) => {
  guard.current.trackClick(reactClick(first, 1));
  guard.current.trackClick(reactClick(second, 2));
  guard.current.guardDoubleClick(reactClick(second, 2, onStop));
};

beforeEach(() => {
  guard = renderHook(() => useDoubleClickGuard()).result;
  buttonIcon = elementAt({}, {}, 'button').appendChild(elementAt({}, {}, 'span'));
  text = elementAt({}, {}, 'p');
});

describe('useDoubleClickGuard', () => {
  describe('GIVEN a canvas with a button and a text', () => {
    describe('WHEN a double click starts on the button and ends on the text that moved under the pointer', () => {
      beforeEach(() => {
        doubleClick(buttonIcon, text);
      });

      test('THEN the canvas never gets it', () => {
        expect(onStop).toHaveBeenCalledOnce();
      });
    });

    describe('WHEN both presses land on the button', () => {
      beforeEach(() => {
        doubleClick(buttonIcon, buttonIcon);
      });

      test('THEN the canvas never gets it', () => {
        expect(onStop).toHaveBeenCalledOnce();
      });
    });

    describe('WHEN both presses land on the text', () => {
      beforeEach(() => {
        doubleClick(text, text);
      });

      test('THEN the double click goes on to the canvas', () => {
        expect(onStop).not.toHaveBeenCalled();
      });
    });

    describe('WHEN the text is double-clicked after a press on the button', () => {
      beforeEach(() => {
        guard.current.trackClick(reactClick(buttonIcon, 1));
        doubleClick(text, text);
      });

      test('THEN the earlier press does not hold the double click back', () => {
        expect(onStop).not.toHaveBeenCalled();
      });
    });
  });
});
