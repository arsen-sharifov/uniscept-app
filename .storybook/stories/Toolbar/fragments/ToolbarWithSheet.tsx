import type { IToolbarProps } from '@/components';

import { ToolbarWithState } from './ToolbarWithState';
import { useOpenMenu } from '../hooks';

export const ToolbarWithSheet = (args: IToolbarProps) => {
  const rootRef = useOpenMenu(args.threadId);

  return (
    <div ref={rootRef} className="contents">
      <ToolbarWithState {...args} />
    </div>
  );
};
