import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { elementAt, setElementLayout, stubProperty, stubResizeObserver, stubVisualViewport } from '@mocks/browser';
import { BOTTOM_BAR_RECT, KEYBOARD_VIEW, PANEL_HEIGHT, PANEL_WIDTH, PHONE_VIEW, SIDE_BAR_RECT } from '@mocks/geometry';
import { OVERLAY_VIEWPORT_MARGIN } from '@/components/Canvas/consts';
import { useViewportClamp } from '@/components/Canvas/hooks';

let panel: HTMLElement;
let visualViewport: ReturnType<typeof stubVisualViewport>;

beforeEach(() => {
  stubProperty(window, 'innerWidth', PHONE_VIEW.width);
  stubProperty(window, 'innerHeight', PHONE_VIEW.height);
  visualViewport = stubVisualViewport();
  stubResizeObserver();
  panel = document.createElement('div');
  setElementLayout(panel, { offsetWidth: PANEL_WIDTH, offsetHeight: PANEL_HEIGHT });
});

afterEach(() => {
  document.body.replaceChildren();
  vi.unstubAllGlobals();
});

describe('useViewportClamp', () => {
  describe('GIVEN a panel opened where the tools are', () => {
    describe('WHEN the tools lie along the bottom', () => {
      beforeEach(() => {
        document.body.append(elementAt({ 'data-toolbar': '' }, BOTTOM_BAR_RECT));
        renderHook(() => useViewportClamp({ current: panel }, { x: 20, y: 700 }));
      });

      test('THEN it stays above them', () => {
        expect(panel).toHaveStyle({
          top: `${BOTTOM_BAR_RECT.top - PANEL_HEIGHT - OVERLAY_VIEWPORT_MARGIN}px`,
        });
      });
    });

    describe('WHEN the tools stand at the side', () => {
      beforeEach(() => {
        document.body.append(elementAt({ 'data-toolbar': '' }, SIDE_BAR_RECT));
        renderHook(() => useViewportClamp({ current: panel }, { x: 300, y: 100 }));
      });

      test('THEN it stays next to them', () => {
        expect(panel).toHaveStyle({
          left: `${SIDE_BAR_RECT.left - PANEL_WIDTH - OVERLAY_VIEWPORT_MARGIN}px`,
          top: '100px',
        });
      });
    });
  });

  describe('GIVEN a panel opened low on a phone screen', () => {
    beforeEach(() => {
      renderHook(() => useViewportClamp({ current: panel }, { x: 20, y: 560 }));
    });

    describe('WHEN there is room for it', () => {
      test('THEN it opens at the point', () => {
        expect(panel).toHaveStyle({ left: '20px', top: '560px' });
      });
    });

    describe('WHEN the keyboard opens', () => {
      beforeEach(() => {
        act(() => visualViewport.resize(KEYBOARD_VIEW));
      });

      test('THEN it moves above the keyboard', () => {
        expect(panel).toHaveStyle({
          top: `${KEYBOARD_VIEW.height - PANEL_HEIGHT - OVERLAY_VIEWPORT_MARGIN}px`,
        });
      });
    });

    describe('WHEN the browser moves the page while the keyboard is open', () => {
      beforeEach(() => {
        act(() => visualViewport.resize(KEYBOARD_VIEW));
        act(() => visualViewport.scroll({ offsetTop: 100 }));
      });

      test('THEN it follows the visible part of the page', () => {
        expect(panel).toHaveStyle({
          top: `${KEYBOARD_VIEW.height + 100 - PANEL_HEIGHT - OVERLAY_VIEWPORT_MARGIN}px`,
        });
      });
    });
  });
});
