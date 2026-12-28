'use client';

import { useMemo } from 'react';

import { useTranslations } from '@/i18n';
import { mergePlansWithTranslations } from '@/lib/pricing';

import { PricingCard, Section, SectionHeading, TiltPanel } from './components';

export const PricingSection = () => {
  const t = useTranslations();
  const plans = useMemo(() => mergePlansWithTranslations(t), [t]);

  return (
    <Section ground="deep">
      <div className="mb-10 max-w-2xl narrow:mb-(--landing-page-gap)">
        <SectionHeading title={t.landing.pricing.title} subtitle={t.landing.pricing.subtitle} />
      </div>

      <div className="grid grid-cols-2 gap-5 lg:grid-cols-4 narrow:flex-1 narrow:grid-cols-1 narrow:gap-[clamp(0.5rem,1.6svh,1rem)]">
        {plans.map((plan) => (
          <TiltPanel key={plan.id}>
            <PricingCard plan={plan} />
          </TiltPanel>
        ))}
      </div>

      <p className="mt-8 font-mono-ui text-[11px] tracking-[0.04em] text-[color:var(--hero-ground-muted)] narrow:mt-3 narrow-short:mt-2 narrow-short:text-[10.5px] narrow-short:tracking-normal">
        {t.landing.pricing.footer}
      </p>
    </Section>
  );
};
