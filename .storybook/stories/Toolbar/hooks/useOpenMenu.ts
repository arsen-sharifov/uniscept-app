import { type RefObject, useEffect, useRef } from 'react';

import { useCanvasStore } from '@/lib/stores';

export const useOpenMenu = (threadId?: string): RefObject<HTMLDivElement | null> => {
  const isReady = useCanvasStore((state) => state.hydrated && state.threadId === threadId && state.nodes.length > 0);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isReady) return;

    rootRef.current
      ?.querySelector<HTMLButtonElement>('[aria-haspopup="menu"][aria-expanded="false"]')
      ?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
  }, [isReady]);

  return rootRef;
};
