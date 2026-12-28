'use client';

import { useTranslations } from '@/i18n';

import { STRUCTURED_VIGNETTE_EDGES } from '../../consts';
import { CanvasVignette } from '../CanvasVignette';
import { MiniNode } from '../MiniNode';

export const StructuredVignette = () => {
  const t = useTranslations();

  return (
    <CanvasVignette
      edges={STRUCTURED_VIGNETTE_EDGES}
      className="h-40 max-lg:h-52 pointer-coarse:lg:h-44 narrow:h-auto narrow:min-h-52 narrow:flex-1"
    >
      <MiniNode
        nodeId="sv-q"
        tone="question"
        label={t.landing.product.vignettes.structuredQuestion}
        className="absolute top-1/2 left-4 w-[min(11rem,44%)] -translate-y-1/2 animate-node-pulse motion-reduce:animate-none max-lg:@max-[26rem]:top-3 max-lg:@max-[26rem]:left-1/2 max-lg:@max-[26rem]:w-[60%] max-lg:@max-[26rem]:-translate-x-1/2 max-lg:@max-[26rem]:translate-y-0"
      />
      <MiniNode
        nodeId="sv-a"
        tone="open"
        label={t.landing.product.vignettes.structuredClaimA}
        className="absolute top-3 right-4 w-[min(9rem,38%)] max-lg:@max-[26rem]:top-auto max-lg:@max-[26rem]:bottom-3 max-lg:@max-[26rem]:left-3 max-lg:@max-[26rem]:w-[44%]"
      />
      <MiniNode
        nodeId="sv-b"
        tone="open"
        label={t.landing.product.vignettes.structuredClaimB}
        className="absolute right-4 bottom-3 w-[min(9rem,38%)] max-lg:@max-[26rem]:right-3 max-lg:@max-[26rem]:w-[44%]"
      />
    </CanvasVignette>
  );
};
