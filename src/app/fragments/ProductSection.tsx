'use client';

import { clsx } from 'clsx';
import type { ComponentType } from 'react';

import type { TProductFeatureId } from '@interfaces';

import { useTranslations } from '@/i18n';

import {
  CollaborationVignette,
  ReferencesVignette,
  Section,
  SectionHeading,
  StructuredVignette,
  TiltPanel,
  ValidationVignette,
} from './components';
import { LANDING_SURFACE_CLASSES, PRODUCT_FEATURES } from './consts';

const PRODUCT_VIGNETTES: Record<TProductFeatureId, ComponentType> = {
  structured: StructuredVignette,
  validation: ValidationVignette,
  references: ReferencesVignette,
  collaboration: CollaborationVignette,
};

export const ProductSection = () => {
  const t = useTranslations();

  return (
    <Section id="product" tight>
      <div className="mb-5 max-w-3xl narrow:mb-(--landing-page-gap)">
        <SectionHeading title={t.landing.product.title} subtitle={t.landing.product.subtitle1}>
          <p className="mt-2 font-grotesk text-lg font-semibold text-[color:var(--hero-ground-text)] lg:text-xl narrow:mt-1 narrow:text-base">
            {t.landing.product.subtitle2}
          </p>
        </SectionHeading>
      </div>

      <div className="scrollbar-hidden grid gap-4 min-[44rem]:max-lg:grid-cols-2 lg:grid-cols-12 narrow:landing-swipe-row narrow:-my-4 narrow:py-4">
        {PRODUCT_FEATURES.map((feature) => {
          const Vignette = PRODUCT_VIGNETTES[feature.id];

          return (
            <TiltPanel
              key={feature.id}
              className={clsx(feature.span, 'narrow:w-[max(84%,17rem)] narrow:shrink-0 narrow:snap-start')}
            >
              <article
                className={clsx(LANDING_SURFACE_CLASSES.panel, 'h-full p-6 narrow:flex narrow:flex-col narrow:p-4')}
              >
                <Vignette />
                <h3 className="mt-4 font-grotesk text-lg font-semibold tracking-tight text-[color:var(--hero-title)]">
                  {t.landing.product.features[feature.id].title}
                </h3>
                <p className="mt-1.5 font-grotesk text-[14px] leading-normal text-[color:var(--hero-ground-muted)]">
                  {t.landing.product.features[feature.id].description}
                </p>
              </article>
            </TiltPanel>
          );
        })}
      </div>
    </Section>
  );
};
