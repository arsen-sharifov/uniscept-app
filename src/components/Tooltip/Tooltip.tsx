'use client';

import { clsx } from 'clsx';
import { Info } from 'lucide-react';
import {
  cloneElement,
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactElement,
} from 'react';

import { useEscapeKey, useViewportChange } from '@hooks';
import { useTranslations } from '@/i18n';

import { keepPanelInView } from './utils';

interface ITooltipProps {
  text: string;
  children?: ReactElement<HTMLAttributes<HTMLElement>>;
  position?: 'top' | 'bottom';
}

export const Tooltip = ({ text, children, position = 'top' }: ITooltipProps) => {
  const t = useTranslations();
  const isTop = position === 'top';
  const tooltipId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const [dismissed, setDismissed] = useState(false);
  const dismiss = useCallback(() => setDismissed(true), []);
  const place = useCallback(() => keepPanelInView(panelRef.current), []);
  const restore = () => {
    setDismissed(false);
    place();
  };

  useLayoutEffect(place, [place, text]);

  useEscapeKey(dismiss, !dismissed);
  useViewportChange({ onResize: place });

  const trigger = children ?? (
    <button
      type="button"
      aria-label={t.common.moreInfo}
      onClick={(event) => event.currentTarget.focus()}
      className="touch-target flex cursor-help rounded-full text-[color:var(--text-subtle)] focus-visible:ring-2 focus-visible:ring-[color:var(--ring-focus)] focus-visible:outline-none"
    >
      <Info aria-hidden className="h-3.5 w-3.5" />
    </button>
  );

  return (
    <div className="group relative" onMouseEnter={restore} onFocus={restore}>
      {cloneElement(trigger, { 'aria-describedby': tooltipId })}
      <div
        ref={panelRef}
        role="tooltip"
        id={tooltipId}
        className={clsx(
          'pointer-events-none absolute left-1/2 w-max max-w-64 translate-x-[calc(-50%+var(--tooltip-shift,0px))] rounded-md bg-[color:var(--text-strong)] px-2 py-1 font-grotesk text-xs text-[color:var(--surface)] opacity-0 shadow-[var(--shadow-pip)] transition-opacity duration-200 motion-reduce:transition-none',
          !dismissed && 'group-focus-within:opacity-100 group-hover:opacity-100',
          isTop ? 'bottom-full mb-1.5' : 'top-full mt-1.5',
        )}
      >
        {text}
        <div
          className={clsx(
            'absolute left-1/2 translate-x-[calc(-50%-var(--tooltip-shift,0px))] border-4 border-transparent',
            isTop ? 'top-full border-t-[color:var(--text-strong)]' : 'bottom-full border-b-[color:var(--text-strong)]',
          )}
        />
      </div>
    </div>
  );
};
