'use client';

import { useCallback, useState } from 'react';

import type { IToolGroup } from '@interfaces';
import { COMPACT_SCREEN_QUERY } from '@constants';
import { useMediaQuery } from '@hooks';

import { CompactToolbar, type IToolbarLayoutProps, ShortcutsHelp, ToolRail } from './fragments';
import { useToolbarShortcuts } from './hooks';

const noop = () => {};

export interface IToolbarProps {
  threadId?: string;
  threadName?: string;
  groups?: IToolGroup[];
  pendingGroups?: IToolGroup[];
  shortcutGroups?: IToolGroup[];
  activeTool?: string;
  onToolClick?: (id: string) => void;
}

export const Toolbar = ({
  groups = [],
  pendingGroups = [],
  shortcutGroups = groups,
  activeTool,
  onToolClick = noop,
  threadId,
  threadName,
}: IToolbarProps) => {
  const isCompact = useMediaQuery(COMPACT_SCREEN_QUERY);
  const [shortcutsOpen, setShortcutsOpen] = useState(false);

  const toggleShortcuts = useCallback(() => setShortcutsOpen((previous) => !previous), []);

  useToolbarShortcuts(toggleShortcuts);

  const toolsProps: IToolbarLayoutProps = {
    threadId,
    threadName,
    groups,
    pendingGroups,
    activeTool,
    onToolClick,
    onShortcuts: () => setShortcutsOpen(true),
  };

  return (
    <>
      {isCompact ? <CompactToolbar key={threadId} {...toolsProps} /> : <ToolRail {...toolsProps} />}

      <ShortcutsHelp
        open={shortcutsOpen}
        groups={shortcutGroups}
        activeTool={activeTool}
        onClose={() => setShortcutsOpen(false)}
      />
    </>
  );
};
