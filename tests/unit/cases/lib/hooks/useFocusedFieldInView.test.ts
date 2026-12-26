import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { useFocusedFieldInView } from '@hooks';
import { stubScrollIntoView, stubVisualViewport } from '@mocks/browser';

let visualViewport: ReturnType<typeof stubVisualViewport>;
let scrollIntoView: ReturnType<typeof stubScrollIntoView>;
let container: HTMLElement;
let field: HTMLElement;

beforeEach(() => {
  visualViewport = stubVisualViewport();
  scrollIntoView = stubScrollIntoView();
  container = document.createElement('div');
  field = document.createElement('input');
  container.append(field);
  document.body.append(container);
  field.focus();
});

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

describe('useFocusedFieldInView', () => {
  describe('GIVEN an open container with a focused field', () => {
    beforeEach(() => {
      renderHook(() => useFocusedFieldInView({ current: container }));
    });

    describe('WHEN the keyboard opens', () => {
      beforeEach(() => {
        visualViewport.resize({ height: window.innerHeight / 2 });
      });

      test('THEN the field scrolls into view', () => {
        expect(scrollIntoView.mock.contexts).toEqual([field]);
      });
    });
  });

  describe('GIVEN a closed container', () => {
    beforeEach(() => {
      renderHook(() => useFocusedFieldInView({ current: container }, false));
    });

    describe('WHEN the keyboard opens', () => {
      beforeEach(() => {
        visualViewport.resize({ height: window.innerHeight / 2 });
      });

      test('THEN nothing scrolls', () => {
        expect(scrollIntoView).not.toHaveBeenCalled();
      });
    });
  });
});
