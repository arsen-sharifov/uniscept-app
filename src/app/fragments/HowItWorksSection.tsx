'use client';

import { clsx } from 'clsx';
import { type CSSProperties, useState } from 'react';

import type { IHowItWorksStep } from '@interfaces';
import { NARROW_SCREEN_QUERY } from '@constants';
import { useMediaQuery } from '@hooks';
import { useTranslations } from '@/i18n';

import { CanvasVignette, MiniNode, Section, SectionHeading, TiltPanel } from './components';
import {
  ARGUE_VIGNETTE_EDGES,
  DECIDE_VIGNETTE_EDGES,
  DECIDE_VIGNETTE_TONES,
  HOW_IT_WORKS_STEP_DELAY_MS,
  HOW_IT_WORKS_STEP_INTERVAL_MS,
  LANDING_SURFACE_CLASSES,
} from './consts';
import { useVignettePhase } from './hooks';

export const HowItWorksSection = () => {
  const t = useTranslations();
  const isNarrow = useMediaQuery(NARROW_SCREEN_QUERY);
  const [pickedIndex, setPickedIndex] = useState<number | null>(null);

  const steps: IHowItWorksStep[] = [
    {
      id: 'ask',
      vignette: (
        <CanvasVignette className="h-48 lg:max-xl:h-56 narrow:h-full">
          <MiniNode
            tone="question"
            label={t.landing.howItWorks.vignettes.question}
            className="absolute top-1/2 left-1/2 w-44 -translate-x-1/2 -translate-y-1/2 narrow:w-56"
          />
        </CanvasVignette>
      ),
    },
    {
      id: 'argue',
      vignette: (
        <CanvasVignette edges={ARGUE_VIGNETTE_EDGES} className="h-48 lg:max-xl:h-56 narrow:h-full">
          <MiniNode
            nodeId="hv2-q"
            tone="question"
            label={t.landing.howItWorks.vignettes.question}
            className="absolute top-3 left-1/2 w-44 -translate-x-1/2"
          />
          <MiniNode
            nodeId="hv2-a"
            tone="open"
            label={t.landing.howItWorks.vignettes.pro}
            className="absolute bottom-3 left-2 w-[min(9rem,calc(50%-0.75rem))]"
          />
          <MiniNode
            nodeId="hv2-b"
            tone="open"
            label={t.landing.howItWorks.vignettes.con}
            className="absolute right-2 bottom-3 w-[min(9rem,calc(50%-0.75rem))]"
          />
        </CanvasVignette>
      ),
    },
    {
      id: 'decide',
      vignette: (
        <CanvasVignette
          edges={DECIDE_VIGNETTE_EDGES}
          tones={DECIDE_VIGNETTE_TONES}
          className="h-48 lg:max-xl:h-56 narrow:h-full"
        >
          <MiniNode
            nodeId="hv3-a"
            tone="valid"
            label={t.landing.howItWorks.vignettes.pro}
            className="absolute top-2 left-2 w-[min(9rem,calc(50%-0.75rem))]"
          />
          <MiniNode
            nodeId="hv3-b"
            tone="refuted"
            label={t.landing.howItWorks.vignettes.con}
            className="absolute top-2 right-2 w-[min(9rem,calc(50%-0.75rem))]"
          />
          <MiniNode
            nodeId="hv3-c"
            tone="answer"
            label={t.landing.howItWorks.vignettes.answer}
            className="absolute bottom-2 left-1/2 w-44 -translate-x-1/2"
          />
        </CanvasVignette>
      ),
    },
  ];

  const phase = useVignettePhase(steps.length, HOW_IT_WORKS_STEP_INTERVAL_MS, isNarrow && pickedIndex === null);
  const activeIndex = pickedIndex ?? phase;

  return (
    <Section>
      <div className="mb-10 max-w-2xl narrow:mb-(--landing-page-gap)">
        <SectionHeading title={t.landing.howItWorks.title} subtitle={t.landing.howItWorks.subtitle} />
      </div>

      <div className="grid gap-5 lg:grid-cols-3 narrow:flex narrow:flex-col narrow:gap-0">
        {steps.map((step, index) => (
          <TiltPanel key={step.id}>
            <article
              style={{ '--act-delay': `${index * HOW_IT_WORKS_STEP_DELAY_MS}ms` } as CSSProperties}
              className={clsx(
                LANDING_SURFACE_CLASSES.panel,
                'landing-row landing-step how-panel h-full p-6 sm:max-lg:grid sm:max-lg:grid-cols-2 sm:max-lg:grid-rows-[auto_auto_1fr] sm:max-lg:gap-x-6 narrow:relative narrow:grid narrow:h-auto narrow:grid-cols-[2.5rem_1fr] narrow:gap-x-4 narrow:px-0 narrow:pt-0 narrow:pb-[clamp(0.625rem,2.2svh,1.5rem)]',
              )}
            >
              <button
                type="button"
                aria-label={t.landing.howItWorks.steps[step.id].title}
                aria-pressed={index === activeIndex}
                onClick={() => setPickedIndex(index)}
                className="absolute inset-0 z-[1] hidden cursor-pointer rounded-lg focus-visible:ring-2 focus-visible:ring-[color:var(--hero-lime-glow)] focus-visible:outline-none narrow:block"
              />
              <span
                data-active={index === activeIndex || undefined}
                className="step-numeral font-mono-ui text-[2.5rem] leading-none font-bold text-[color:var(--hero-numeral)] motion-reduce:transition-none narrow:relative narrow:row-span-2 narrow:flex narrow:h-10 narrow:w-10 narrow:items-center narrow:justify-center narrow:rounded-full narrow:border narrow:border-[color:var(--hero-hairline-strong)] narrow:bg-[color:var(--hero-solid)] narrow:text-sm narrow:text-[color:var(--hero-accent-text)] narrow:transition-colors narrow:duration-300 narrow:data-active:border-transparent narrow:data-active:bg-[color:var(--hero-lime)] narrow:data-active:text-[color:var(--hero-lime-ink)]"
              >
                {String(index + 1).padStart(2, '0')}
              </span>
              <div className="mt-4 sm:max-lg:col-start-2 sm:max-lg:row-span-3 sm:max-lg:row-start-1 sm:max-lg:mt-0 narrow:hidden">
                {step.vignette}
              </div>
              <h3 className="mt-5 font-grotesk text-xl font-semibold tracking-tight text-[color:var(--hero-title)] narrow:mt-1.5 narrow:text-lg">
                {t.landing.howItWorks.steps[step.id].title}
              </h3>
              <p className="mt-2 font-grotesk text-[14px] leading-relaxed text-[color:var(--hero-ground-muted)] narrow:mt-0.5 narrow:leading-normal narrow-short:text-[13.5px] narrow-short:leading-[1.4]">
                {t.landing.howItWorks.steps[step.id].description}
              </p>
            </article>
          </TiltPanel>
        ))}
      </div>

      <div aria-hidden className="relative mt-2 hidden min-h-40 flex-1 narrow:block">
        {steps.map((step, index) => (
          <div
            key={step.id}
            className={clsx(
              'absolute inset-0 transition-opacity duration-500 motion-reduce:transition-none',
              index !== activeIndex && 'opacity-0',
            )}
          >
            {step.vignette}
          </div>
        ))}
      </div>
    </Section>
  );
};
