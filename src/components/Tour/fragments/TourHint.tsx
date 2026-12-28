'use client';

import { useRef } from 'react';

import type { TTourHint } from '@interfaces';
import { NARROW_SCREEN_QUERY, SPOTLIGHT_RADIUS } from '@constants';
import { useMediaQuery } from '@hooks';
import { Mascot } from '@/components/Mascot';
import { useTranslations } from '@/i18n';
import { useOnboardingStore } from '@/lib/onboarding';

import { TourButton } from './TourButton';
import { HINT_ANCHOR } from '../consts';
import { useAnchorInView, useCardPosition, useTourGeometry } from '../hooks';
import { inflate } from '../utils';

interface ITourHintProps {
  hint: TTourHint;
}

export const TourHint = ({ hint }: ITourHintProps) => {
  const t = useTranslations();
  const openPicker = useOnboardingStore((state) => state.openPicker);
  const dismissHint = useOnboardingStore((state) => state.dismissHint);

  const cardRef = useRef<HTMLDialogElement>(null);
  const isToolbarAtBottom = useMediaQuery(NARROW_SCREEN_QUERY);
  const { rect, anchor, blocked } = useTourGeometry(HINT_ANCHOR, '');
  const { top, left, measured } = useCardPosition(cardRef, rect, isToolbarAtBottom ? 'top' : 'left');
  useAnchorInView(anchor);

  const ring = rect && !blocked ? inflate(rect) : null;

  return (
    <>
      {ring && (
        <span
          aria-hidden
          style={{
            top: ring.top,
            left: ring.left,
            width: ring.width,
            height: ring.height,
            borderRadius: SPOTLIGHT_RADIUS,
          }}
          className="pointer-events-none fixed z-70 animate-hint-ring border-2 border-[color:var(--accent)] motion-reduce:animate-none"
        />
      )}

      <dialog
        open
        ref={cardRef}
        data-tour-hint
        aria-label={t.platform.onboarding.continueHint[hint].title}
        style={{ top, left, visibility: measured && ring ? undefined : 'hidden' }}
        className="fixed inset-auto z-70 m-0 flex items-end gap-1 border-0 bg-transparent p-0 text-inherit"
      >
        <div className="max-h-[calc(var(--usable-height)-1.5rem)] w-[min(284px,42vw)] overflow-y-auto rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] px-4 py-4 text-[color:var(--text)] shadow-[var(--shadow-modal)] compact:w-[min(284px,calc(100vw-5.75rem-var(--safe-left)-var(--safe-right)))]">
          <h3 className="font-grotesk text-[15px] leading-snug font-semibold tracking-tight text-[color:var(--text-strong)]">
            {t.platform.onboarding.continueHint[hint].title}
          </h3>

          <p className="mt-1.5 font-grotesk text-[13px] leading-relaxed text-pretty text-[color:var(--text-muted)]">
            {t.platform.onboarding.continueHint[hint].body}
          </p>

          <div className="mt-3.5 flex justify-end gap-2">
            <TourButton variant="secondary" onClick={dismissHint}>
              {t.platform.onboarding.continueHint.dismiss}
            </TourButton>
            <TourButton variant="primary" onClick={openPicker}>
              {t.platform.onboarding.continueHint.open}
            </TourButton>
          </div>
        </div>

        <Mascot
          pose={hint === 'afterTour' ? 'cheer' : 'point'}
          label={t.platform.onboarding.nodiAlt}
          className="-mb-2"
        />
      </dialog>
    </>
  );
};
