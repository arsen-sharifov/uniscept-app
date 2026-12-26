'use client';

import { clsx } from 'clsx';
import { CheckCircle2, Flag } from 'lucide-react';
import Link from 'next/link';

import type { IPricingPlan } from '@interfaces';

import { useTranslations } from '@/i18n';

import { TickerNumber } from './TickerNumber';

interface IPricingCardProps {
  plan: IPricingPlan;
}

export const PricingCard = ({ plan }: IPricingCardProps) => {
  const t = useTranslations();
  const isHighlighted = plan.highlighted === true;

  return (
    <div
      className={clsx(
        'landing-glass relative flex h-full flex-col rounded-xl border bg-[color:var(--hero-card)] p-7 shadow-[var(--hero-card-shadow)] backdrop-blur-md transition-[border-color,box-shadow] duration-300 hover:border-[color:var(--hero-lime)]/45 hover:shadow-[0_22px_52px_-20px_var(--hero-lime-glow)] narrow:flex-row narrow:flex-wrap narrow:content-center narrow:items-center narrow:gap-x-3 narrow:gap-y-1.5 narrow:px-3.5 narrow:py-2.5 narrow-short:gap-y-0.5 narrow-short:py-1.5',
        isHighlighted ? 'border-[color:var(--hero-lime)]/55' : 'border-[color:var(--hero-card-border)]',
        plan.disabled && 'plan-quarantine',
      )}
    >
      {isHighlighted && (
        <div className="absolute inset-x-0 top-0 flex items-center gap-1.5 rounded-t-xl bg-[color:var(--hero-lime)] px-3 py-1.5 text-[color:var(--hero-lime-ink)] select-none narrow:inset-x-auto narrow:-top-2.5 narrow:left-3.5 narrow:rounded-full narrow:px-2 narrow:py-0.5">
          <Flag aria-hidden className="h-2.5 w-2.5 shrink-0" strokeWidth={2.5} />
          <span className="font-mono-ui text-[8.5px] font-bold tracking-[0.16em] uppercase pointer-coarse:text-[10px]">
            {t.landing.pricing.popular}
          </span>
        </div>
      )}

      <div className="mt-5 mb-7 narrow:m-0 narrow:flex narrow:min-h-9 narrow:flex-1 narrow:flex-wrap narrow:items-center narrow:gap-x-3 narrow-short:min-h-7">
        <h3 className="mb-3 font-grotesk text-lg font-semibold text-[color:var(--hero-card-text)] narrow:mb-0">
          {plan.name}
        </h3>
        <div className="flex items-baseline gap-1.5">
          <span className="font-mono-ui text-4xl font-bold tracking-tight text-[color:var(--hero-card-text)] pointer-coarse:max-md:text-3xl pointer-coarse:lg:max-xl:text-2xl narrow:text-xl!">
            {plan.price === 'free' ? (
              t.landing.pricing.free
            ) : (
              <>
                $
                <TickerNumber value={plan.price} />
              </>
            )}
          </span>
          {plan.period && (
            <span className="font-mono-ui text-[11px] text-[color:var(--hero-card-muted)]">
              /{t.landing.pricing.periods[plan.period]}
            </span>
          )}
        </div>
        {plan.description && (
          <p className="mt-2 font-grotesk text-sm text-[color:var(--hero-card-muted)] narrow:mt-0 narrow:text-[13px]">
            {plan.description}
          </p>
        )}
      </div>

      <ul className="mb-8 flex-1 space-y-2.5 narrow:order-last narrow:mb-0 narrow:flex narrow:w-full narrow:flex-none narrow:flex-wrap narrow:space-y-0 narrow:gap-x-3 narrow:gap-y-0.5">
        {plan.features.map((feature) => (
          <li key={feature} className="flex min-w-0 items-start gap-2.5 narrow:gap-1.5">
            <CheckCircle2
              aria-hidden
              className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[color:var(--hero-accent-text)]"
              strokeWidth={2.25}
            />
            <span className="min-w-0 font-grotesk text-[13.5px] leading-snug wrap-break-word text-[color:var(--hero-card-text)] narrow:text-[13px] narrow-short:text-[12.5px]">
              {feature}
            </span>
          </li>
        ))}
      </ul>

      {plan.disabled ? (
        <span className="block w-full cursor-not-allowed rounded-md border border-[color:var(--hero-hairline-strong)] py-3 text-center font-mono-ui text-[11px] font-bold tracking-[0.12em] text-[color:var(--hero-card-muted)] uppercase narrow:absolute narrow:-top-2.5 narrow:right-3.5 narrow:w-auto narrow:rounded-full narrow:bg-[color:var(--hero-solid)] narrow:px-2 narrow:py-0.5 narrow:text-[10px]">
          {t.landing.pricing.tryDemo}
        </span>
      ) : (
        <Link
          href={plan.href}
          className={clsx(
            'block w-full rounded-md py-3 text-center font-mono-ui text-[11px] font-bold tracking-[0.12em] uppercase transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-[color:var(--hero-lime-glow)] focus-visible:outline-none pointer-coarse:py-3.5 narrow:w-auto narrow:rounded-full narrow:px-3.5 narrow:py-2.5! narrow:text-[10.5px] narrow:leading-none narrow:tracking-[0.08em] narrow:after:absolute narrow:after:inset-0 narrow:after:rounded-xl narrow-short:py-2!',
            isHighlighted
              ? 'bg-[color:var(--hero-lime)] text-[color:var(--hero-lime-ink)] hover:bg-[color:var(--hero-lime-strong)]'
              : 'border border-[color:var(--hero-hairline-strong)] text-[color:var(--hero-card-text)] hover:bg-[color:var(--hero-chip-bg)]',
          )}
        >
          {t.landing.pricing.getStarted}
        </Link>
      )}
    </div>
  );
};
