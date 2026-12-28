'use client';

import type { IGuideDefinition, ITourSnapshot } from '@interfaces';
import { COMPACT_SCREEN_QUERY } from '@constants';
import { useMediaQuery } from '@hooks';
import { isCanvasContent, joinAnchors, useOnboardingStore } from '@/lib/onboarding';

import { ExampleChoice } from './ExampleChoice';
import { TourSpotlight } from './TourSpotlight';
import { TourStepCard } from './TourStepCard';
import {
  useAnchorInView,
  useAnchorRevealed,
  useExampleScene,
  useNodesClearOfCard,
  useTourArea,
  useTourGeometry,
} from '../hooks';

interface IExampleRunProps {
  guide: IGuideDefinition;
  stepIndex: number;
  snapshot: ITourSnapshot;
  isDrawerOpen?: boolean;
  onCreateExample: (name: string) => Promise<string | null>;
  onDeleteExample: (id: string) => Promise<void>;
  onSidebarChange?: (isOpen: boolean) => void;
}

export const ExampleRun = ({
  guide,
  stepIndex,
  snapshot,
  isDrawerOpen = false,
  onCreateExample,
  onDeleteExample,
  onSidebarChange,
}: IExampleRunProps) => {
  const advance = useOnboardingStore((state) => state.advance);
  const quitRun = useOnboardingStore((state) => state.quitRun);

  const isCompact = useMediaQuery(COMPACT_SCREEN_QUERY);

  const step = guide.steps[stepIndex] ?? null;
  const isLastStep = stepIndex === guide.steps.length - 1;

  const { busy, removeExample } = useExampleScene(step?.act ?? null, stepIndex, onCreateExample, onDeleteExample);
  const anchorKey = joinAnchors(step?.anchors?.(snapshot));
  const openKey = joinAnchors(step?.openAnchors);
  const { rect, anchor, open, lost } = useTourGeometry(anchorKey, openKey);

  const isDocked = isCompact && step?.placement === 'corner';
  const cardRect = isDocked && anchor && isCanvasContent(anchor) ? null : rect;

  useTourArea({ anchorKey, openKey, stepIndex, lost, isDrawerOpen, onSidebarChange });
  useAnchorRevealed(anchorKey, stepIndex, lost);
  useAnchorInView(anchor);
  useNodesClearOfCard(isCompact && !busy ? joinAnchors(step?.nodes) : null, stepIndex, anchor);

  const removeAndFinish = async () => {
    await removeExample();
    advance();
  };

  if (!step) return null;

  return (
    <>
      <TourSpotlight rect={rect} lit={open} open={[]} />
      <TourStepCard
        step={step}
        placement={isDocked ? 'dock' : undefined}
        rect={cardRect}
        index={stepIndex}
        total={guide.steps.length}
        busy={busy}
        actions={isLastStep ? <ExampleChoice onKeep={advance} onRemove={removeAndFinish} /> : undefined}
        onQuit={quitRun}
        onNext={advance}
      />
    </>
  );
};
