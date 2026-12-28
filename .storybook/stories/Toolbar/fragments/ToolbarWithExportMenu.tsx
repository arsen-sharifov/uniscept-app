import type { IToolbarProps } from '@/components';

import { ToolbarWithState } from './ToolbarWithState';
import { useOpenMenu } from '../hooks';

export const ToolbarWithExportMenu = ({ threadId, threadName }: IToolbarProps) => {
  const rootRef = useOpenMenu(threadId);

  return (
    <div className="flex h-full justify-end p-3">
      <div ref={rootRef} data-visual-target className="inline-flex">
        <ToolbarWithState threadId={threadId} threadName={threadName} />
      </div>
    </div>
  );
};
