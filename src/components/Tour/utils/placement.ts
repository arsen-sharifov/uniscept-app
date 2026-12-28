import type { IAnchorRect, IRect, ISize, ITourCardPosition, TTourCardSide, TTourPlacement } from '@interfaces';
import { TOUR_CARD_GAP, TOUR_VIEWPORT_MARGIN, TOUR_WIDE_CARD_MIN_SHARE } from '@constants';

import { OPPOSITE_PLACEMENT } from '../consts';

const clamp = (value: number, size: number, extent: number): number =>
  Math.min(Math.max(value, TOUR_VIEWPORT_MARGIN), Math.max(TOUR_VIEWPORT_MARGIN, extent - size - TOUR_VIEWPORT_MARGIN));

const clampPosition = ({ top, left }: ITourCardPosition, size: ISize, viewport: ISize): ITourCardPosition => ({
  left: clamp(left, size.width, viewport.width),
  top: clamp(top, size.height, viewport.height),
});

const unanchored = ({ width, height }: ISize, viewport: ISize): ITourCardPosition => ({
  left: clamp((viewport.width - width) / 2, width, viewport.width),
  top: clamp(viewport.height - height - TOUR_CARD_GAP * 3, height, viewport.height),
});

const centered = ({ width, height }: ISize, viewport: ISize): ITourCardPosition => ({
  left: clamp((viewport.width - width) / 2, width, viewport.width),
  top: clamp((viewport.height - height) / 2, height, viewport.height),
});

const isWideCard = ({ width }: ISize, viewport: ISize): boolean => width >= viewport.width * TOUR_WIDE_CARD_MIN_SHARE;

const readCorners = ({ width, height }: ISize, viewport: ISize) => {
  const right = clamp(viewport.width, width, viewport.width);
  const bottom = clamp(viewport.height, height, viewport.height);

  return {
    topLeft: { top: TOUR_VIEWPORT_MARGIN, left: TOUR_VIEWPORT_MARGIN },
    topRight: { top: TOUR_VIEWPORT_MARGIN, left: right },
    bottomLeft: { top: bottom, left: TOUR_VIEWPORT_MARGIN },
    bottomRight: { top: bottom, left: right },
  };
};

const measureCoverage = ({ top, left }: ITourCardPosition, size: ISize, rect: IAnchorRect): number =>
  Math.max(0, Math.min(left + size.width, rect.left + rect.width) - Math.max(left, rect.left)) *
  Math.max(0, Math.min(top + size.height, rect.top + rect.height) - Math.max(top, rect.top));

const pickLeastCovering = (
  candidates: readonly ITourCardPosition[],
  fallback: ITourCardPosition,
  size: ISize,
  rect: IAnchorRect,
): ITourCardPosition => {
  const [leastCovering = fallback] = candidates.toSorted(
    (first, second) => measureCoverage(first, size, rect) - measureCoverage(second, size, rect),
  );

  return leastCovering;
};

const docked = (rect: IAnchorRect | null, size: ISize, viewport: ISize): ITourCardPosition => {
  const { topLeft, topRight, bottomLeft, bottomRight } = readCorners(size, viewport);
  const candidates = isWideCard(size, viewport) ? [topLeft, bottomLeft] : [bottomLeft, topLeft, bottomRight, topRight];
  const [preferred = topLeft] = candidates;

  return rect ? pickLeastCovering(candidates, preferred, size, rect) : preferred;
};

const placeAwayFrom = (rect: IAnchorRect, size: ISize, viewport: ISize): ITourCardPosition => {
  const roomLeft = rect.left;
  const roomRight = viewport.width - rect.left - rect.width;
  const rightmost = clamp(viewport.width, size.width, viewport.width);
  const [roomier, tighter] =
    roomLeft > roomRight ? [TOUR_VIEWPORT_MARGIN, rightmost] : [rightmost, TOUR_VIEWPORT_MARGIN];
  const bottom = unanchored(size, viewport);
  const corners = [
    { ...bottom, left: roomier },
    { ...bottom, left: tighter },
    { top: TOUR_VIEWPORT_MARGIN, left: roomier },
    { top: TOUR_VIEWPORT_MARGIN, left: tighter },
  ];
  const candidates = roomLeft === roomRight ? [bottom, ...corners] : [...corners, bottom];

  return pickLeastCovering(candidates, bottom, size, rect);
};

const beside = (rect: IAnchorRect, placement: TTourPlacement, { width, height }: ISize): ITourCardPosition => {
  if (placement === 'left') {
    return { left: rect.left - TOUR_CARD_GAP - width, top: rect.top + rect.height / 2 - height / 2 };
  }

  if (placement === 'right') {
    return { left: rect.left + rect.width + TOUR_CARD_GAP, top: rect.top + rect.height / 2 - height / 2 };
  }

  if (placement === 'top') {
    return { left: rect.left + rect.width / 2 - width / 2, top: rect.top - TOUR_CARD_GAP - height };
  }

  return { left: rect.left + rect.width / 2 - width / 2, top: rect.top + rect.height + TOUR_CARD_GAP };
};

const hasRoom = (position: ITourCardPosition, placement: TTourPlacement, size: ISize, viewport: ISize): boolean => {
  if (placement === 'left' || placement === 'right') {
    return position.left >= TOUR_VIEWPORT_MARGIN && position.left + size.width <= viewport.width - TOUR_VIEWPORT_MARGIN;
  }

  return position.top >= TOUR_VIEWPORT_MARGIN && position.top + size.height <= viewport.height - TOUR_VIEWPORT_MARGIN;
};

export const placeCard = (
  rect: IAnchorRect | null,
  placement: TTourPlacement,
  size: ISize,
  viewport: ISize,
): ITourCardPosition => {
  if (placement === 'center') return centered(size, viewport);

  if (placement === 'corner') return docked(null, size, viewport);

  if (placement === 'dock') return docked(rect, size, viewport);

  if (!rect || size.width === 0) return unanchored(size, viewport);

  const preferred = beside(rect, placement, size);
  if (hasRoom(preferred, placement, size, viewport)) return clampPosition(preferred, size, viewport);

  const opposite = OPPOSITE_PLACEMENT[placement];
  const flipped = beside(rect, opposite, size);
  if (hasRoom(flipped, opposite, size, viewport)) return clampPosition(flipped, size, viewport);

  return placeAwayFrom(rect, size, viewport);
};

export const placeCardInArea = (
  rect: IAnchorRect | null,
  placement: TTourPlacement,
  size: ISize,
  area: IRect,
): ITourCardPosition => {
  const localRect = rect && { ...rect, top: rect.top - area.y, left: rect.left - area.x };
  const { top, left } = placeCard(localRect, placement, size, area);

  return { top: top + area.y, left: left + area.x };
};

export const readCardSide = (top: number, { height }: ISize, area: IRect): TTourCardSide =>
  top + height / 2 < area.y + area.height / 2 ? 'top' : 'bottom';
