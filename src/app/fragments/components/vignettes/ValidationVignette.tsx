'use client';

import { useMemo } from 'react';

import type { THeroEdgeTone } from '@interfaces';

import { useTranslations } from '@/i18n';

import {
  VALIDATION_VIGNETTE_EDGES,
  VALIDATION_VIGNETTE_INTERVAL_MS,
  VALIDATION_VIGNETTE_PHASES,
  VALIDATION_VIGNETTE_REPAIRED_EDGES,
} from '../../consts';
import { useVignettePhase } from '../../hooks';
import { CanvasVignette } from '../CanvasVignette';
import { MiniNode } from '../MiniNode';

export const ValidationVignette = () => {
  const t = useTranslations();
  const phase = useVignettePhase(VALIDATION_VIGNETTE_PHASES, VALIDATION_VIGNETTE_INTERVAL_MS);
  const premiseRefuted = phase > 0;
  const conclusionAffected = phase === 1;

  const tones = useMemo(
    () =>
      new Map<string, THeroEdgeTone>([
        ['vv-pc', premiseRefuted ? 'tainted' : 'valid'],
        ['vv-sc', 'valid'],
      ]),
    [premiseRefuted],
  );

  return (
    <CanvasVignette
      edges={phase === 2 ? VALIDATION_VIGNETTE_REPAIRED_EDGES : VALIDATION_VIGNETTE_EDGES}
      tones={tones}
      className="h-40 max-lg:h-52 pointer-coarse:lg:h-44 narrow:h-auto narrow:min-h-52 narrow:flex-1"
    >
      <MiniNode
        nodeId="vv-p"
        tone={premiseRefuted ? 'refuted' : 'valid'}
        label={t.landing.product.vignettes.validationPremise}
        className="absolute top-3 left-3 w-[min(11rem,32%)] sm:top-4 sm:left-4 max-lg:@max-[26rem]:top-3 max-lg:@max-[26rem]:left-3 max-lg:@max-[26rem]:w-[44%]"
      />
      <MiniNode
        nodeId="vv-s"
        tone="valid"
        label={t.landing.product.vignettes.validationSafe}
        className="absolute bottom-3 left-3 w-[min(11rem,32%)] sm:bottom-4 sm:left-[30%] lg:max-xl:left-[22%] max-lg:@max-[26rem]:top-3 max-lg:@max-[26rem]:right-3 max-lg:@max-[26rem]:bottom-auto max-lg:@max-[26rem]:left-auto max-lg:@max-[26rem]:w-[44%]"
      />
      <MiniNode
        nodeId="vv-c"
        tone={conclusionAffected ? 'affected' : 'valid'}
        label={t.landing.product.vignettes.validationConclusion}
        className="absolute top-1/2 right-3 w-[min(11rem,32%)] -translate-y-1/2 sm:right-4 max-lg:@max-[26rem]:top-auto max-lg:@max-[26rem]:right-auto max-lg:@max-[26rem]:bottom-3 max-lg:@max-[26rem]:left-1/2 max-lg:@max-[26rem]:w-[60%] max-lg:@max-[26rem]:-translate-x-1/2 max-lg:@max-[26rem]:translate-y-0"
      />
    </CanvasVignette>
  );
};
