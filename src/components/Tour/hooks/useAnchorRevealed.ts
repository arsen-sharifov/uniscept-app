'use client';

import { useEffect, useRef } from 'react';

import { findAnchorElement, findAnchorOpener, parseAnchors } from '@/lib/onboarding';

import { MAX_OPENERS_TO_PRESS } from '../consts';

const press = (opener: HTMLElement) =>
  opener.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));

export const useAnchorRevealed = (anchorKey: string, stepIndex: number, lost: boolean) => {
  const pressedRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const anchors = parseAnchors(anchorKey);
    const pressed = pressedRef.current;
    let frame = 0;

    const reveal = (openersLeft: number) => {
      if (openersLeft === 0 || anchors.some((anchor) => findAnchorElement(anchor) !== null)) return;

      const opener = anchors.map(findAnchorOpener).find((element) => element !== null);
      if (!opener) return;

      pressedRef.current = opener;
      press(opener);
      frame = requestAnimationFrame(() => reveal(openersLeft - 1));
    };

    if (pressed && !anchors.some((anchor) => findAnchorOpener(anchor) === pressed)) {
      pressedRef.current = null;
      if (pressed.isConnected && pressed.getAttribute('aria-expanded') === 'true') press(pressed);
    }

    reveal(MAX_OPENERS_TO_PRESS);

    return () => cancelAnimationFrame(frame);
  }, [anchorKey, stepIndex, lost]);
};
