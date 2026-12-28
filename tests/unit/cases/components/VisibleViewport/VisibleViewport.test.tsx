import { render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { stubProperty, stubVisualViewport } from '@mocks/browser';
import { VisibleViewport } from '@/components/VisibleViewport';

afterEach(() => {
  document.documentElement.removeAttribute('style');
  vi.unstubAllGlobals();
});

describe('VisibleViewport', () => {
  describe('GIVEN a phone with an open keyboard', () => {
    let container: HTMLElement;

    beforeEach(() => {
      stubProperty(window, 'innerHeight', 800);
      stubVisualViewport().resize({ height: 500 });
    });

    describe('WHEN it renders', () => {
      beforeEach(() => {
        container = render(<VisibleViewport />).container;
      });

      test('THEN it shows nothing and publishes the keyboard to the page styles', () => {
        expect(container).toBeEmptyDOMElement();
        expect(document.documentElement.style.getPropertyValue('--keyboard-inset')).toBe('300px');
      });
    });
  });
});
