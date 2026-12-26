import { describe, expect, test } from 'vitest';

import { CANVAS_TOOL_GROUPS, VIEWER_TOOL_GROUPS } from '@mocks/toolbar';
import { splitToolsForBar } from '@/components/Toolbar/utils';

describe('splitToolsForBar', () => {
  describe('GIVEN every tool of the canvas', () => {
    describe('WHEN they are split', () => {
      test('THEN the bar holds the frequent ones and the sheet keeps the groups that have more to offer', () => {
        const { barTools, sheetGroups } = splitToolsForBar(CANVAS_TOOL_GROUPS);

        expect(barTools.map((tool) => tool.id)).toEqual(['undo', 'redo', 'add-node', 'connect']);
        expect(sheetGroups.map((group) => group.id)).toEqual(['navigate', 'build', 'decide', 'link']);
      });

      test('THEN no tool is lost', () => {
        const { barTools, sheetGroups } = splitToolsForBar(CANVAS_TOOL_GROUPS);
        const offered = new Set([...barTools, ...sheetGroups.flatMap((group) => group.tools)]);

        expect(offered).toEqual(new Set(CANVAS_TOOL_GROUPS.flatMap((group) => group.tools)));
      });
    });
  });

  describe('GIVEN the tools of a viewer', () => {
    describe('WHEN they are split', () => {
      test('THEN the bar holds the ways to move around and the sheet the rest', () => {
        const { barTools, sheetGroups } = splitToolsForBar(VIEWER_TOOL_GROUPS);

        expect(barTools.map((tool) => tool.id)).toEqual(['select', 'pan', 'zoom-in', 'zoom-out']);
        expect(sheetGroups.map((group) => group.id)).toEqual(['history']);
      });
    });
  });

  describe('GIVEN no tools', () => {
    describe('WHEN they are split', () => {
      test('THEN both parts are empty', () => {
        expect(splitToolsForBar([])).toEqual({ barTools: [], sheetGroups: [] });
      });
    });
  });
});
