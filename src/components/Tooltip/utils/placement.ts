import type { IScreenPoint, ISize, ITooltipPosition, TTooltipPlacement } from '@interfaces';

import { clampToArea, readUsableArea } from '@/lib/utils';

import { PLACEMENT_FALLBACK_ORDER, TRIGGER_GAP, VIEWPORT_MARGIN } from '../consts';

export const getOppositePlacement = (placement: TTooltipPlacement): TTooltipPlacement => {
  if (placement === 'top') return 'bottom';
  if (placement === 'bottom') return 'top';
  if (placement === 'left') return 'right';

  return 'left';
};

export const fitsInViewport = (placement: TTooltipPlacement, trigger: DOMRect, tooltip: ISize): boolean => {
  const { x, y, width, height } = readUsableArea();

  if (placement === 'top') return trigger.top - TRIGGER_GAP - tooltip.height >= y + VIEWPORT_MARGIN;

  if (placement === 'bottom') return trigger.bottom + TRIGGER_GAP + tooltip.height <= y + height - VIEWPORT_MARGIN;

  if (placement === 'left') return trigger.left - TRIGGER_GAP - tooltip.width >= x + VIEWPORT_MARGIN;

  return trigger.right + TRIGGER_GAP + tooltip.width <= x + width - VIEWPORT_MARGIN;
};

export const choosePlacement = (preferred: TTooltipPlacement, trigger: DOMRect, tooltip: ISize): TTooltipPlacement => {
  const candidates = [preferred, getOppositePlacement(preferred), ...PLACEMENT_FALLBACK_ORDER];

  return candidates.find((candidate) => fitsInViewport(candidate, trigger, tooltip)) ?? preferred;
};

const computeBeforeClamp = (placement: TTooltipPlacement, trigger: DOMRect, tooltip: ISize): IScreenPoint => {
  if (placement === 'top') {
    return {
      y: trigger.top - TRIGGER_GAP - tooltip.height,
      x: trigger.left + trigger.width / 2 - tooltip.width / 2,
    };
  }
  if (placement === 'bottom') {
    return {
      y: trigger.bottom + TRIGGER_GAP,
      x: trigger.left + trigger.width / 2 - tooltip.width / 2,
    };
  }
  if (placement === 'left') {
    return {
      y: trigger.top + trigger.height / 2 - tooltip.height / 2,
      x: trigger.left - TRIGGER_GAP - tooltip.width,
    };
  }

  return {
    y: trigger.top + trigger.height / 2 - tooltip.height / 2,
    x: trigger.right + TRIGGER_GAP,
  };
};

export const computeTooltipPosition = (
  placement: TTooltipPlacement,
  trigger: DOMRect,
  tooltip: ISize,
): ITooltipPosition => {
  const { x: left, y: top } = clampToArea(
    computeBeforeClamp(placement, trigger, tooltip),
    tooltip,
    readUsableArea(),
    VIEWPORT_MARGIN,
  );

  return {
    top,
    left,
    placement,
    arrowLeft: trigger.left + trigger.width / 2 - left,
    arrowTop: trigger.top + trigger.height / 2 - top,
  };
};

export const keepPanelInView = (panel: HTMLElement | null): void => {
  if (!panel) return;

  const { left, top, width, height } = panel.getBoundingClientRect();
  const currentShift = Number.parseFloat(panel.style.getPropertyValue('--tooltip-shift')) || 0;
  const start = left - currentShift;
  const { x } = clampToArea({ x: start, y: top }, { width, height }, readUsableArea(), VIEWPORT_MARGIN);

  const shift = x - start;
  if (shift !== currentShift) panel.style.setProperty('--tooltip-shift', `${shift}px`);
};
