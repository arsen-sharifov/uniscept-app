import type { IBarLayout, IToolGroup } from '@interfaces';

import { ECanvasTool } from '@/components/tools';

import { BAR_TOOL_IDS } from '../consts';

export const splitToolsForBar = (groups: IToolGroup[]): IBarLayout => {
  const tools = groups.flatMap((group) => group.tools);
  const canAdd = tools.some((tool) => tool.id === ECanvasTool.AddNode);
  const barTools = canAdd
    ? BAR_TOOL_IDS.flatMap((id) => tools.filter((tool) => tool.id === id))
    : (groups[0]?.tools ?? []);

  return { barTools, sheetGroups: groups.filter((group) => !group.tools.every((tool) => barTools.includes(tool))) };
};
