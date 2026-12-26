import { act, renderHook, type RenderHookResult } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { COMPACT_SCREEN_QUERY } from '@constants';
import { stubMediaQueries } from '@mocks/browser';
import { useSidebarDrawer } from '@/app/platform/hooks';

let media: ReturnType<typeof stubMediaQueries>;
let view: RenderHookResult<ReturnType<typeof useSidebarDrawer>, unknown>;

beforeEach(() => {
  media = stubMediaQueries();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('useSidebarDrawer', () => {
  describe('GIVEN a wide screen', () => {
    beforeEach(() => {
      view = renderHook(() => useSidebarDrawer());
    });

    describe('WHEN something asks for the drawer', () => {
      beforeEach(() => {
        act(() => view.result.current.setIsDrawerOpen(true));
      });

      test('THEN the sidebar stays in the layout and no drawer opens', () => {
        expect(view.result.current).toMatchObject({ isCompact: false, isDrawerOpen: false, isSidebarHidden: false });
      });
    });
  });

  describe('GIVEN a compact screen', () => {
    beforeEach(() => {
      media.change(COMPACT_SCREEN_QUERY, true);
      view = renderHook(() => useSidebarDrawer());
    });

    describe('WHEN it renders', () => {
      test('THEN the sidebar waits hidden', () => {
        expect(view.result.current).toMatchObject({ isCompact: true, isDrawerOpen: false, isSidebarHidden: true });
      });
    });

    describe('WHEN the drawer is opened', () => {
      beforeEach(() => {
        act(() => view.result.current.setIsDrawerOpen(true));
      });

      test('THEN the sidebar shows', () => {
        expect(view.result.current).toMatchObject({ isDrawerOpen: true, isSidebarHidden: false });
      });
    });

    describe('WHEN the screen grows and shrinks again with the drawer open', () => {
      beforeEach(() => {
        act(() => view.result.current.setIsDrawerOpen(true));
        act(() => media.change(COMPACT_SCREEN_QUERY, false));
        act(() => media.change(COMPACT_SCREEN_QUERY, true));
      });

      test('THEN the drawer does not come back by itself', () => {
        expect(view.result.current).toMatchObject({ isCompact: true, isDrawerOpen: false });
      });
    });
  });
});
