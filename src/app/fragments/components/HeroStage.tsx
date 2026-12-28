'use client';

import { type CSSProperties, useEffect, useRef, useState } from 'react';

import type { IHeroCascade } from '@interfaces';

import { HERO_ENTRANCE_TOTAL_MS, HERO_STAGE_DESIGN_WIDTH_PX } from '../consts';
import { useEdgePaths, useStageScale, useWorldArrival } from '../hooks';
import { HeroClaimNode } from './HeroClaimNode';
import { HeroEdgeLayer } from './HeroEdgeLayer';

interface IHeroStageProps {
  cascade: IHeroCascade;
}

export const HeroStage = ({
  cascade: { phase, claims, edges, statuses, edgeTones, depths, refutedIds },
}: IHeroStageProps) => {
  const { content: ready } = useWorldArrival();
  const frameRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const scale = useStageScale(frameRef);
  const [isEntering, setIsEntering] = useState(true);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const paths = useEdgePaths(stageRef, edges);

  useEffect(() => {
    if (!ready) return;

    const timer = setTimeout(() => setIsEntering(false), HERO_ENTRANCE_TOTAL_MS);

    return () => clearTimeout(timer);
  }, [ready]);

  return (
    <div
      ref={frameRef}
      style={{ '--hero-stage-scale': scale, '--hero-stage-width': `${HERO_STAGE_DESIGN_WIDTH_PX}px` } as CSSProperties}
      className="relative lg:h-[calc(520px*var(--hero-stage-scale))] narrow:flex narrow:flex-1 narrow:flex-col"
    >
      <div
        ref={stageRef}
        className="relative p-4 lg:absolute lg:top-0 lg:left-0 lg:h-[520px] lg:w-[max(100%,var(--hero-stage-width))] lg:origin-top-left lg:scale-(--hero-stage-scale) lg:p-0 narrow:flex narrow:flex-1 narrow:flex-col narrow:p-3 narrow-short:p-1.5"
      >
        <div aria-hidden className="hero-grid absolute inset-0" />
        <HeroEdgeLayer paths={paths} tones={edgeTones} isEntering={isEntering} hoveredId={hoveredId} />
        <div className="relative grid grid-cols-2 grid-rows-[auto_auto_minmax(7rem,auto)_auto_auto] items-start justify-items-center gap-x-3 gap-y-8 py-2 sm:gap-y-10 lg:static lg:block lg:py-0 narrow:flex-1 narrow:grid-rows-[repeat(4,auto)] narrow:content-between narrow:items-center narrow:gap-x-7 narrow:gap-y-3.5 narrow:py-0 narrow-short:gap-y-3">
          {claims.map((claim, index) => (
            <HeroClaimNode
              key={claim.id}
              claim={claim}
              status={statuses.get(claim.id)}
              depth={depths.get(claim.id)}
              entranceIndex={index + 1}
              isEntering={isEntering}
              isRetired={phase === 'repaired' && refutedIds.has(claim.id)}
              onHover={setHoveredId}
            />
          ))}
        </div>
      </div>
    </div>
  );
};
