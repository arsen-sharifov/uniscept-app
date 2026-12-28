'use client';

import { clsx } from 'clsx';
import { HelpCircle } from 'lucide-react';
import { useRef } from 'react';

import { useTranslations } from '@/i18n';

import { CanvasVignette, CardTabs, MiniNode, Section, SectionHeading, TiltPanel } from './components';
import { HERO_BUILDER_THREADS, LANDING_SURFACE_CLASSES, TYPE_CARET } from './consts';
import { useCardRow } from './hooks';

export const BuildersSection = () => {
  const t = useTranslations();
  const rowRef = useRef<HTMLDivElement>(null);
  const { activeIndex, showCard } = useCardRow(rowRef);

  return (
    <Section ground="deep">
      <div className="mb-8 max-w-2xl narrow:mb-(--landing-page-gap)">
        <SectionHeading title={t.landing.builders.title} subtitle={t.landing.builders.subtitle} />
      </div>

      <CardTabs
        labels={HERO_BUILDER_THREADS.map((thread) => t.landing.builders[thread.id].title)}
        activeIndex={activeIndex}
        onPick={showCard}
        className="mb-3 hidden narrow:flex"
      />

      <div
        ref={rowRef}
        className="scrollbar-hidden grid gap-6 lg:grid-cols-3 narrow:landing-swipe-row narrow:-mb-4 narrow:scroll-smooth narrow:pb-4 narrow:motion-reduce:scroll-auto"
      >
        {HERO_BUILDER_THREADS.map((thread, index) => (
          <div
            key={thread.id}
            className={clsx('narrow:w-full narrow:shrink-0 narrow:snap-start', index === 1 && 'lg:translate-y-6')}
          >
            <TiltPanel className="h-full">
              <article className={clsx(LANDING_SURFACE_CLASSES.card, 'flex h-full flex-col overflow-hidden')}>
                <div className="relative flex items-center gap-1.5 border-b border-[color:var(--hero-hairline)] px-3.5 py-2.5 select-none">
                  <span
                    aria-hidden
                    className="sweep-strip absolute inset-x-0 top-0 h-[3px] bg-[color:var(--hero-question)] opacity-90"
                  />
                  <HelpCircle
                    aria-hidden
                    className="h-3 w-3 shrink-0 text-[color:var(--hero-question)]"
                    strokeWidth={2.5}
                  />
                  <span className="font-mono-ui text-[9px] font-bold tracking-[0.16em] text-[color:var(--hero-question)] uppercase">
                    {t.landing.hero.demo.statusQuestion}
                  </span>
                  <span className="code-pulse ml-auto font-mono-ui text-[9px] tracking-[0.08em] text-[color:var(--hero-card-subtle)]">
                    {thread.code}
                  </span>
                </div>

                <div className="flex flex-1 flex-col p-6 sm:max-lg:grid sm:max-lg:grid-cols-2 sm:max-lg:grid-rows-[auto_auto_auto_1fr] sm:max-lg:gap-x-6 narrow:p-4 narrow-short:p-3.5">
                  <p className="font-grotesk text-lg leading-snug font-semibold tracking-tight text-[color:var(--hero-card-text)] narrow-short:text-base">
                    {t.landing.builders[thread.id].question}
                    <span aria-hidden className="type-caret ml-1 text-[color:var(--hero-accent-text)]">
                      {TYPE_CARET}
                    </span>
                  </p>

                  <CanvasVignette
                    edges={thread.edges}
                    tones={thread.edgeTones}
                    className="mt-4 h-44 sm:max-lg:col-start-2 sm:max-lg:row-span-4 sm:max-lg:row-start-1 sm:max-lg:mt-0 xl:h-28 narrow:h-auto narrow:min-h-36 narrow:flex-1 narrow-short:mt-2.5 narrow-short:min-h-28"
                  >
                    <MiniNode
                      nodeId={`bv-${thread.id[0]}-a`}
                      tone={thread.nodeTones.a}
                      label={t.landing.builders[thread.id].nodeA}
                      className="absolute top-2.5 left-2.5 w-[min(8rem,calc(50%-0.875rem))] max-xl:@max-[22rem]:w-[56%] narrow-short:w-[calc(50%-1.5rem)]!"
                    />
                    <MiniNode
                      nodeId={`bv-${thread.id[0]}-b`}
                      tone={thread.nodeTones.b}
                      label={t.landing.builders[thread.id].nodeB}
                      className="absolute right-2.5 bottom-2.5 w-[min(8rem,calc(50%-0.875rem))] max-xl:@max-[22rem]:w-[56%] narrow-short:w-[calc(50%-1.5rem)]!"
                    />
                  </CanvasVignette>

                  <h3 className="mt-4 font-mono-ui text-[10px] font-bold tracking-[0.16em] text-[color:var(--hero-card-subtle)] uppercase pointer-coarse:text-[11px] narrow:sr-only">
                    {t.landing.builders[thread.id].title}
                  </h3>
                  <p className="mt-2 flex-1 font-grotesk text-[14px] leading-relaxed text-[color:var(--hero-card-muted)] narrow:mt-3 narrow:flex-none narrow:leading-normal narrow-short:mt-2.5 narrow-short:text-[13.5px] narrow-short:leading-[1.4]">
                    {t.landing.builders[thread.id].description}
                  </p>
                  <div className="mt-5 flex flex-wrap gap-1.5 narrow:mt-3 narrow-short:mt-2.5">
                    {t.landing.builders[thread.id].useCases.map((useCase) => (
                      <span
                        key={useCase}
                        className="rounded border border-[color:var(--hero-hairline-strong)] px-1.5 py-0.5 font-mono-ui text-[9px] font-bold tracking-[0.1em] text-[color:var(--hero-card-muted)] uppercase pointer-coarse:text-[10.5px] pointer-coarse:tracking-[0.06em]"
                      >
                        {useCase}
                      </span>
                    ))}
                  </div>
                </div>
              </article>
            </TiltPanel>
          </div>
        ))}
      </div>
    </Section>
  );
};
