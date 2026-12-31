'use client';

import { type RefObject, useEffect } from 'react';

import { FOCUSABLE_SELECTOR, TOUR_CARD_SELECTOR } from '@constants';

const activeTraps: ((event: KeyboardEvent) => void)[] = [];

export const useFocusTrap = (containerRef: RefObject<HTMLElement | null>, active: boolean): void => {
  useEffect(() => {
    if (!active) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      const container = containerRef.current;
      const current = document.activeElement;
      if (event.key !== 'Tab' || !container || !current || activeTraps.at(-1) !== handleKeyDown) return;

      const groups = [container, ...document.querySelectorAll<HTMLElement>(TOUR_CARD_SELECTOR)]
        .map((root) => ({ root, focusable: [...root.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)] }))
        .filter(({ focusable }) => focusable.length > 0);
      const groupIndex = groups.findIndex(({ root }) => root.contains(current));
      const direction = event.shiftKey ? Node.DOCUMENT_POSITION_PRECEDING : Node.DOCUMENT_POSITION_FOLLOWING;
      const hasNext = groups[groupIndex]?.focusable.some(
        (element) => current.compareDocumentPosition(element) & direction,
      );
      if (groupIndex === -1 || hasNext) return;

      event.preventDefault();
      const nextGroup = groups.at((groupIndex + (event.shiftKey ? -1 : 1)) % groups.length);
      nextGroup?.focusable.at(event.shiftKey ? -1 : 0)?.focus();
    };

    activeTraps.push(handleKeyDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      activeTraps.splice(activeTraps.indexOf(handleKeyDown), 1);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [containerRef, active]);
};
