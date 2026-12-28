'use client';

import Link from 'next/link';
import type { ReactNode } from 'react';

import { LandingWorld } from '@/app/fragments/components';
import { Logo } from '@/components';
import { useTranslations } from '@/i18n';

import { AuthPanel } from './fragments';

const AuthLayout = ({ children }: { children: ReactNode }) => {
  const t = useTranslations();

  return (
    <LandingWorld className="relative flex min-h-dvh flex-col items-center justify-center p-auth-page">
      <div className="relative z-[1] flex w-full max-w-md flex-col items-center compact-wide:max-w-4xl compact-wide:flex-row compact-wide:gap-10">
        <div className="flex flex-col items-center compact-wide:sticky compact-wide:top-[var(--auth-page-block)] compact-wide:h-[calc(100dvh-2*var(--auth-page-block))] compact-wide:flex-1 compact-wide:justify-center compact-wide:self-start">
          <Link
            href="/"
            className="touch-target inline-flex rounded-md transition-opacity duration-200 hover:opacity-80 focus-visible:ring-2 focus-visible:ring-[color:var(--hero-lime-glow)] focus-visible:outline-none"
          >
            <Logo className="text-2xl text-[color:var(--hero-title)]" />
          </Link>

          <blockquote className="mt-7 text-center text-balance narrow:mt-4">
            <p className="font-grotesk text-lg leading-relaxed font-medium text-[color:var(--hero-ground-text)] narrow:leading-snug">
              {`“${t.auth.aside.quote}”`}
            </p>
            <p className="mt-2 font-mono-ui text-[11px] tracking-[0.08em] text-[color:var(--hero-ground-muted)] narrow:mt-1">
              {t.auth.aside.tagline}
            </p>
          </blockquote>
        </div>

        <AuthPanel className="mt-9 w-full narrow:mt-5 compact-wide:mt-0 compact-wide:max-w-md">{children}</AuthPanel>
      </div>
    </LandingWorld>
  );
};

export default AuthLayout;
