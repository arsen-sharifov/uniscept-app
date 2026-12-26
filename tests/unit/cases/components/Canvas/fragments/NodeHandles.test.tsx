import { act, render } from '@testing-library/react';
import { ReactFlowProvider } from '@xyflow/react';
import { afterEach, beforeEach, describe, expect, test } from 'vitest';

import { EDIT_ACCESS, READONLY_ACCESS } from '@mocks/roles';
import { NodeHandles } from '@/components/Canvas/fragments';
import { ECanvasTool } from '@/components/tools';
import { useCanvasStore, usePermissionsStore } from '@/lib/stores';

const handle = () => document.querySelector('.react-flow__handle');

afterEach(() => {
  useCanvasStore.getState().clearCanvas();
  usePermissionsStore.getState().clearAccess();
});

describe('NodeHandles', () => {
  describe('GIVEN an editor with a node that is not selected', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
      render(<NodeHandles type="source" revealClassName="group-hover:!opacity-100" />, { wrapper: ReactFlowProvider });
    });

    describe('WHEN the select tool is active', () => {
      test('THEN a finger passes through its handles while a mouse still reveals them', () => {
        expect(handle()).toHaveClass('pointer-coarse:!pointer-events-none', 'group-hover:!opacity-100');
        expect(handle()).not.toHaveClass('pointer-coarse:!opacity-100');
      });
    });

    describe('WHEN a connect tool is active', () => {
      beforeEach(() => {
        act(() => useCanvasStore.getState().setActiveTool(ECanvasTool.Connect));
      });

      test('THEN its handles show on touch', () => {
        expect(handle()).toHaveClass('pointer-coarse:!opacity-100');
        expect(handle()).not.toHaveClass('pointer-coarse:!pointer-events-none');
      });
    });
  });

  describe('GIVEN an editor with the selected node', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', EDIT_ACCESS);
    });

    describe('WHEN it renders', () => {
      beforeEach(() => {
        render(<NodeHandles type="source" isSelected revealClassName="" />, { wrapper: ReactFlowProvider });
      });

      test('THEN its handles show on touch', () => {
        expect(handle()).toHaveClass('pointer-coarse:!opacity-100');
      });
    });
  });

  describe('GIVEN a viewer with the selected node', () => {
    beforeEach(() => {
      usePermissionsStore.getState().setAccess('ws-1', 'user-1', READONLY_ACCESS);
    });

    describe('WHEN it renders', () => {
      beforeEach(() => {
        render(<NodeHandles type="source" isSelected revealClassName="" />, { wrapper: ReactFlowProvider });
      });

      test('THEN its handles stay hidden and out of reach', () => {
        expect(handle()).toHaveClass('!pointer-events-none');
        expect(handle()).not.toHaveClass('pointer-coarse:!opacity-100');
      });
    });
  });
});
