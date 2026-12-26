'use client';

import { useTranslations } from '@/i18n';

import {
  COLLABORATION_VIGNETTE_EDGES,
  COLLABORATION_VIGNETTE_INTERVAL_MS,
  COLLABORATION_VIGNETTE_PHASES,
} from '../../consts';
import { useVignettePhase } from '../../hooks';
import { CanvasVignette } from '../CanvasVignette';
import { MiniNode } from '../MiniNode';

export const CollaborationVignette = () => {
  const t = useTranslations();
  const commentCount = useVignettePhase(COLLABORATION_VIGNETTE_PHASES, COLLABORATION_VIGNETTE_INTERVAL_MS) + 1;

  return (
    <CanvasVignette
      edges={COLLABORATION_VIGNETTE_EDGES}
      className="h-40 max-xl:h-56 narrow:h-auto narrow:min-h-52 narrow:flex-1"
    >
      <MiniNode
        nodeId="cv-a"
        tone="valid"
        label={t.landing.product.vignettes.collaborationClaim}
        commentCount={commentCount}
        className="absolute top-4 left-4 w-[min(12rem,40%)] max-lg:@max-[26rem]:top-3 max-lg:@max-[26rem]:left-3 max-lg:@max-[26rem]:w-[56%]"
      />
      <MiniNode
        nodeId="cv-b"
        tone="open"
        label={t.landing.product.vignettes.collaborationClaimB}
        className="absolute right-4 bottom-4 w-[min(11rem,36%)] max-lg:@max-[26rem]:right-3 max-lg:@max-[26rem]:bottom-3 max-lg:@max-[26rem]:w-[56%]"
      />
      <span className="absolute top-4 right-4 flex -space-x-1.5">
        {['M', 'T'].map((initial) => (
          <span
            key={initial}
            className="flex h-6 w-6 items-center justify-center rounded-full bg-[color:var(--hero-card)] font-mono-ui text-[9px] font-bold text-[color:var(--hero-card-text)] ring-2 ring-[color:var(--hero-ground-deep)]"
          >
            {initial}
          </span>
        ))}
      </span>
      <span className="absolute bottom-4 left-4 rounded border border-[color:var(--hero-hairline-strong)] bg-[color:var(--hero-chip-strong)] px-1.5 py-px font-mono-ui text-[8.5px] font-bold tracking-[0.14em] text-[color:var(--hero-card-muted)] uppercase">
        {t.landing.product.vignettes.collaborationRole}
      </span>
    </CanvasVignette>
  );
};
