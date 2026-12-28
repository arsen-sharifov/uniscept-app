import type { MouseEvent, SyntheticEvent } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { REDUCED_MOTION_QUERY } from '@constants';
import { stubMediaQueries } from '@mocks/browser';
import { keepEditorFocus, prefersReducedMotion, stopPropagation } from '@/lib/utils';

const onStop = vi.fn();
const onPrevent = vi.fn();

const pressOn = (tagName: 'button' | 'input') =>
  keepEditorFocus({
    target: document.createElement(tagName),
    stopPropagation: onStop,
    preventDefault: onPrevent,
  } as unknown as MouseEvent);

let media: ReturnType<typeof stubMediaQueries>;

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('stopPropagation', () => {
  describe('GIVEN an event bubbling up from a nested control', () => {
    describe('WHEN it is handled', () => {
      beforeEach(() => {
        stopPropagation({ stopPropagation: onStop } as unknown as SyntheticEvent);
      });

      test('THEN it stops at that element', () => {
        expect(onStop).toHaveBeenCalledOnce();
      });
    });
  });
});

describe('keepEditorFocus', () => {
  describe('GIVEN controls beside an open editor', () => {
    describe('WHEN a button is pressed', () => {
      beforeEach(() => {
        pressOn('button');
      });

      test('THEN the focus stays in the editor and the press goes no further', () => {
        expect(onPrevent).toHaveBeenCalledOnce();
        expect(onStop).toHaveBeenCalledOnce();
      });
    });

    describe('WHEN a text field is pressed', () => {
      beforeEach(() => {
        pressOn('input');
      });

      test('THEN the field may take the focus', () => {
        expect(onPrevent).not.toHaveBeenCalled();
        expect(onStop).toHaveBeenCalledOnce();
      });
    });
  });
});

describe('prefersReducedMotion', () => {
  describe('GIVEN a system without the reduced motion setting', () => {
    beforeEach(() => {
      media = stubMediaQueries();
    });

    describe('WHEN it is read', () => {
      test('THEN motion is welcome', () => {
        expect(prefersReducedMotion()).toBe(false);
      });
    });

    describe('WHEN the setting is turned on', () => {
      beforeEach(() => {
        media.change(REDUCED_MOTION_QUERY, true);
      });

      test('THEN motion is unwelcome', () => {
        expect(prefersReducedMotion()).toBe(true);
      });
    });
  });
});
