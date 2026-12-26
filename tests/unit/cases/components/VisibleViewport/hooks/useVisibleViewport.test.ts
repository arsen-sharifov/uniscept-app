import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { stubProperty, stubVisualViewport } from '@mocks/browser';
import { useVisibleViewport } from '@/components/VisibleViewport/hooks';

let visualViewport: ReturnType<typeof stubVisualViewport>;

const publishedProperty = (property: string) => document.documentElement.style.getPropertyValue(property);

beforeEach(() => {
  stubProperty(window, 'innerHeight', 800);
  visualViewport = stubVisualViewport();
});

afterEach(() => {
  document.documentElement.removeAttribute('style');
  vi.unstubAllGlobals();
});

describe('useVisibleViewport', () => {
  describe('GIVEN a page without a keyboard', () => {
    beforeEach(() => {
      renderHook(() => useVisibleViewport());
    });

    describe('WHEN it renders', () => {
      test('THEN the root keeps the stylesheet defaults', () => {
        expect(document.documentElement.style).toHaveLength(0);
      });
    });

    describe('WHEN the keyboard opens', () => {
      beforeEach(() => {
        visualViewport.resize({ height: 500 });
      });

      test('THEN the root carries the keyboard and the visible height', () => {
        expect(publishedProperty('--keyboard-inset')).toBe('300px');
        expect(publishedProperty('--visible-height')).toBe('500px');
        expect(publishedProperty('--visible-top')).toBe('0px');
      });
    });

    describe('WHEN the keyboard opens and the browser moves the page behind it', () => {
      beforeEach(() => {
        visualViewport.resize({ height: 500 });
        visualViewport.scroll({ offsetTop: 120 });
      });

      test('THEN the visible part starts lower and the keyboard covers less of the page', () => {
        expect(publishedProperty('--visible-top')).toBe('120px');
        expect(publishedProperty('--keyboard-inset')).toBe('180px');
      });
    });

    describe('WHEN the keyboard opens and closes again', () => {
      beforeEach(() => {
        visualViewport.resize({ height: 500 });
        visualViewport.resize({ height: 800 });
      });

      test('THEN the root goes back to the stylesheet defaults', () => {
        expect(document.documentElement.style).toHaveLength(0);
      });
    });
  });
});
