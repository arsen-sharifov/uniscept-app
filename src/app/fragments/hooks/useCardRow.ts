'use client';

import { type RefObject, useCallback, useEffect, useState } from 'react';

import { CARD_CENTER_LINE_MARGIN } from '../consts';

export const useCardRow = (rowRef: RefObject<HTMLElement | null>) => {
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    const row = rowRef.current;
    if (!row) return;

    const cards = [...row.children];
    const observer = new IntersectionObserver(
      (entries) =>
        entries.filter((entry) => entry.isIntersecting).forEach((entry) => setActiveIndex(cards.indexOf(entry.target))),
      { root: row, rootMargin: CARD_CENTER_LINE_MARGIN },
    );
    cards.forEach((card) => observer.observe(card));

    return () => observer.disconnect();
  }, [rowRef]);

  const showCard = useCallback(
    (index: number) => {
      const cards = [...(rowRef.current?.children ?? [])].filter((card) => card instanceof HTMLElement);
      const [first] = cards;
      const card = cards[index];
      if (!first || !card) return;

      rowRef.current?.scrollTo({ left: card.offsetLeft - first.offsetLeft });
    },
    [rowRef],
  );

  return { activeIndex, showCard };
};
