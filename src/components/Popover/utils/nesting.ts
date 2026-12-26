'use client';

import { POPOVER_PANEL_SELECTOR } from '../consts';

const findPanelTrigger = (panel: Element): HTMLElement | null =>
  document.getElementById(panel.getAttribute('aria-labelledby') ?? '');

export const isWithinPopover = (panel: HTMLElement | null, target: Node): boolean => {
  if (!panel) return false;
  if (panel.contains(target)) return true;

  const element = target instanceof Element ? target : target.parentElement;
  const nestedPanel = element?.closest(POPOVER_PANEL_SELECTOR);
  const trigger = nestedPanel ? findPanelTrigger(nestedPanel) : null;

  return trigger !== null && isWithinPopover(panel, trigger);
};

export const hasNestedPopover = (panel: HTMLElement | null): boolean =>
  Array.from(document.querySelectorAll(POPOVER_PANEL_SELECTOR)).some(
    (candidate) => candidate !== panel && isWithinPopover(panel, candidate),
  );

export const isNestedTrigger = (trigger: HTMLElement | null): boolean =>
  Boolean(trigger?.closest(POPOVER_PANEL_SELECTOR));
