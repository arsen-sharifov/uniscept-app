import { act, renderHook } from '@testing-library/react';
import { ReactFlowProvider, useStoreApi } from '@xyflow/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { COARSE_POINTER_QUERY } from '@constants';
import { stubMediaQueries } from '@mocks/browser';
import { TOUCH_SCALE_PROPERTY } from '@/components/Canvas/consts';
import { useTouchScale } from '@/components/Canvas/hooks';

let surface: HTMLElement;
let media: ReturnType<typeof stubMediaQueries>;
let hook: ReturnType<typeof mountHook>;

const mountHook = () =>
  renderHook(
    () => {
      useTouchScale({ current: surface });

      return useStoreApi();
    },
    { wrapper: ReactFlowProvider },
  );

const publishedScale = () => surface.style.getPropertyValue(TOUCH_SCALE_PROPERTY);

beforeEach(() => {
  surface = document.createElement('div');
  media = stubMediaQueries();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useTouchScale', () => {
  describe('GIVEN a touch screen', () => {
    beforeEach(() => {
      media.change(COARSE_POINTER_QUERY, true);
      hook = mountHook();
    });

    describe('WHEN the canvas is zoomed out', () => {
      beforeEach(() => {
        act(() => hook.result.current.setState({ transform: [0, 0, 0.5] }));
      });

      test('THEN touch targets are told to grow', () => {
        expect(publishedScale()).toBe('2');
      });
    });

    describe('WHEN the canvas goes away', () => {
      beforeEach(() => {
        hook.unmount();
      });

      test('THEN the scale is cleared', () => {
        expect(publishedScale()).toBe('');
      });
    });
  });

  describe('GIVEN a mouse', () => {
    beforeEach(() => {
      hook = mountHook();
    });

    describe('WHEN the canvas is zoomed out', () => {
      beforeEach(() => {
        act(() => hook.result.current.setState({ transform: [0, 0, 0.5] }));
      });

      test('THEN nothing is published', () => {
        expect(publishedScale()).toBe('');
      });
    });
  });
});
