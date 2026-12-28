'use client';

import { clsx } from 'clsx';
import { type ReactNode, useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

import type { IPopoverTrigger, TPopoverPlacement } from '@interfaces';
import { useClickOutside, useEscapeKey, useMounted, useViewportChange } from '@hooks';
import { clampToArea, readUsableArea, readVisibleViewport, revealFocusedField } from '@/lib/utils';

import { POPOVER_VIEWPORT_MARGIN_PX } from './consts';
import { hasNestedPopover, isNestedTrigger, isWithinPopover } from './utils';

export interface IPopoverProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  renderTrigger: (trigger: IPopoverTrigger) => ReactNode;
  placement?: TPopoverPlacement;
  offset?: number;
  panelClassName?: string;
  children: ReactNode;
}

export const Popover = ({
  open,
  onOpenChange,
  renderTrigger,
  placement = 'bottom-start',
  offset = 8,
  panelClassName,
  children,
}: IPopoverProps) => {
  const [triggerElement, setTriggerElement] = useState<HTMLButtonElement | null>(null);
  const panelRef = useRef<HTMLDialogElement>(null);
  const openedWidthRef = useRef(0);
  const triggerId = useId();

  const mounted = useMounted();

  const place = useCallback(() => {
    const panelElement = panelRef.current;
    if (!triggerElement || !panelElement) return;
    const rect = triggerElement.getBoundingClientRect();
    const panelWidth = panelElement.offsetWidth || rect.width;

    panelElement.style.position = 'fixed';
    panelElement.style.zIndex = '50';
    panelElement.style.minWidth = `${rect.width}px`;

    const area = readUsableArea();
    const { y, height, keyboardInset } = readVisibleViewport();
    const layoutHeight = y + height + keyboardInset;
    const areaBottom = area.y + area.height - POPOVER_VIEWPORT_MARGIN_PX;

    const top = rect.bottom + offset;
    const bottom = Math.min(rect.top - offset, areaBottom);
    const spaceBelow = areaBottom - top;
    const spaceAbove = bottom - area.y - POPOVER_VIEWPORT_MARGIN_PX;
    const prefersBelow = placement.startsWith('bottom');
    const preferredSpace = prefersBelow ? spaceBelow : spaceAbove;
    const oppositeSpace = prefersBelow ? spaceAbove : spaceBelow;
    const isFlipped = panelElement.scrollHeight > preferredSpace && oppositeSpace > preferredSpace;

    const isBelow = prefersBelow !== isFlipped;

    panelElement.style.setProperty('--popover-space', `${Math.max(isBelow ? spaceBelow : spaceAbove, 0)}px`);
    panelElement.style.top = isBelow ? `${top}px` : '';
    panelElement.style.bottom = isBelow ? '' : `${layoutHeight - bottom}px`;

    const left = placement.endsWith('start') ? rect.left : rect.right - panelWidth;
    const position = clampToArea(
      { x: left, y: rect.top },
      { width: panelWidth, height: 0 },
      area,
      POPOVER_VIEWPORT_MARGIN_PX,
    );
    panelElement.style.left = `${position.x}px`;
  }, [triggerElement, placement, offset]);

  useLayoutEffect(() => {
    if (!open) return;
    openedWidthRef.current = readVisibleViewport().width;
    place();
  }, [open, place]);

  const handleResize = useCallback(() => {
    if (readVisibleViewport().width !== openedWidthRef.current) {
      onOpenChange(false);

      return;
    }

    place();
    revealFocusedField(panelRef.current);
  }, [onOpenChange, place]);

  const handleEscape = useCallback(
    (event: KeyboardEvent) => {
      if (hasNestedPopover(panelRef.current)) return;

      if (isNestedTrigger(triggerElement)) event.stopImmediatePropagation();
      onOpenChange(false);
      triggerElement?.focus();
    },
    [onOpenChange, triggerElement],
  );

  const handleOutside = useCallback(
    ({ target }: PointerEvent) => {
      if (!(target instanceof Node) || isWithinPopover(panelRef.current, target)) return;
      if (triggerElement?.contains(target)) return;

      onOpenChange(false);
    },
    [onOpenChange, triggerElement],
  );

  useClickOutside(panelRef, handleOutside, open);
  useEscapeKey(handleEscape, open);
  useViewportChange({ onScroll: place, onResize: handleResize, enabled: open, capture: true });

  useEffect(() => {
    const panel = panelRef.current;
    if (!open || !panel || panel.contains(document.activeElement)) return;

    panel.focus();
  }, [open]);

  return (
    <>
      {renderTrigger({
        ref: setTriggerElement,
        id: triggerId,
        onClick: () => onOpenChange(!open),
        'aria-expanded': open,
        'aria-haspopup': 'dialog',
      })}
      {mounted &&
        open &&
        createPortal(
          <dialog
            open
            ref={panelRef}
            aria-modal="false"
            aria-labelledby={triggerId}
            tabIndex={-1}
            data-popover-panel
            className={clsx(
              'inset-auto max-h-[min(var(--popover-space,100dvh),var(--popover-cap,100dvh))] overflow-x-hidden overflow-y-auto rounded-xl border border-[color:var(--border)] bg-[color:var(--surface)] text-[color:var(--text)] shadow-[var(--shadow-modal)] outline-none',
              panelClassName,
            )}
          >
            {children}
          </dialog>,
          document.body,
        )}
    </>
  );
};
