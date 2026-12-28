import { renderHook, type RenderHookResult } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { useTourArea } from '@/components/Tour/hooks';

import type { IUnitTourStep } from '../../../../interfaces';

const onSidebarChange = vi.fn();

let view: RenderHookResult<void, IUnitTourStep>;

const openStep = (anchorKey: string, isDrawerOpen = false) => {
  const initialProps: IUnitTourStep = { anchorKey, stepIndex: 0, lost: false, isDrawerOpen };
  view = renderHook(
    ({ anchorKey: key, stepIndex, lost, isDrawerOpen: isOpen = false }: IUnitTourStep) =>
      useTourArea({ anchorKey: key, openKey: '', stepIndex, lost, isDrawerOpen: isOpen, onSidebarChange }),
    { initialProps },
  );
};

describe('useTourArea', () => {
  describe('GIVEN a step that points into the sidebar', () => {
    beforeEach(() => {
      openStep('sidebarWorkspaceSwitcher');
    });

    describe('WHEN it opens', () => {
      test('THEN the sidebar is asked to show', () => {
        expect(onSidebarChange).toHaveBeenCalledExactlyOnceWith(true);
      });
    });

    describe('WHEN its target goes missing', () => {
      beforeEach(() => {
        onSidebarChange.mockClear();
        view.rerender({ anchorKey: 'sidebarWorkspaceSwitcher', stepIndex: 0, lost: true });
      });

      test('THEN the sidebar is asked to show again', () => {
        expect(onSidebarChange).toHaveBeenCalledExactlyOnceWith(true);
      });
    });

    describe('WHEN the next step points at the canvas', () => {
      beforeEach(() => {
        onSidebarChange.mockClear();
        view.rerender({ anchorKey: 'canvasNode', stepIndex: 1, lost: false });
      });

      test('THEN the sidebar is asked to hide', () => {
        expect(onSidebarChange).toHaveBeenCalledExactlyOnceWith(false);
      });
    });
  });

  describe('GIVEN a last step in the sidebar that opened the drawer', () => {
    beforeEach(() => {
      openStep('sidebarThreadResolved');
      view.rerender({ anchorKey: 'sidebarThreadResolved', stepIndex: 0, lost: false, isDrawerOpen: true });
      onSidebarChange.mockClear();
    });

    describe('WHEN the tour ends', () => {
      beforeEach(() => {
        view.unmount();
      });

      test('THEN the drawer closes with it', () => {
        expect(onSidebarChange).toHaveBeenCalledExactlyOnceWith(false);
      });
    });

    describe('WHEN the drawer is closed and opened by hand before the tour ends', () => {
      beforeEach(() => {
        view.rerender({ anchorKey: 'sidebarThreadResolved', stepIndex: 0, lost: false, isDrawerOpen: false });
        view.rerender({ anchorKey: 'sidebarThreadResolved', stepIndex: 0, lost: false, isDrawerOpen: true });
        view.unmount();
      });

      test('THEN the drawer stays open', () => {
        expect(onSidebarChange).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN a step in a drawer that was already open', () => {
    beforeEach(() => {
      openStep('sidebarWorkspaceSwitcher', true);
      onSidebarChange.mockClear();
    });

    describe('WHEN the tour ends', () => {
      beforeEach(() => {
        view.unmount();
      });

      test('THEN the drawer is left as it was', () => {
        expect(onSidebarChange).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN a step that points at the canvas', () => {
    beforeEach(() => {
      openStep('canvasNode');
    });

    describe('WHEN its target goes missing for a while', () => {
      beforeEach(() => {
        onSidebarChange.mockClear();
        view.rerender({ anchorKey: 'canvasNode', stepIndex: 0, lost: true });
        view.rerender({ anchorKey: 'canvasNode', stepIndex: 0, lost: false });
      });

      test('THEN a sidebar in use is left open', () => {
        expect(onSidebarChange).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN a step that points into a dialog', () => {
    beforeEach(() => {
      openStep('settingsModal');
    });

    describe('WHEN it opens', () => {
      test('THEN the sidebar is left as it is', () => {
        expect(onSidebarChange).not.toHaveBeenCalled();
      });
    });
  });
});
