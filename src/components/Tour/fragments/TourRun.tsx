'use client';

import { useEffect, useRef, useState } from 'react';

import type { IGuideDefinition, IStepArrival, ITourSnapshot } from '@interfaces';
import { COMPACT_SCREEN_QUERY } from '@constants';
import { useMediaQuery } from '@hooks';
import { isCanvasContent, joinAnchors, useOnboardingStore } from '@/lib/onboarding';

import { TourSpotlight } from './TourSpotlight';
import { TourStepCard } from './TourStepCard';
import {
  useAnchorFocus,
  useAnchorInCanvasView,
  useAnchorInView,
  useAnchorRevealed,
  useFocusedFieldRect,
  useNodesClearOfCard,
  useTourArea,
  useTourGeometry,
} from '../hooks';

interface ITourRunProps {
  guide: IGuideDefinition;
  stepIndex: number;
  snapshot: ITourSnapshot;
  isDrawerOpen?: boolean;
  onSidebarChange?: (isOpen: boolean) => void;
}

export const TourRun = ({ guide, stepIndex, snapshot, isDrawerOpen = false, onSidebarChange }: ITourRunProps) => {
  const advance = useOnboardingStore((state) => state.advance);
  const rewind = useOnboardingStore((state) => state.rewind);
  const quitRun = useOnboardingStore((state) => state.quitRun);

  const step = guide.steps[stepIndex] ?? null;
  const previousStep = guide.steps[stepIndex - 1] ?? null;
  const doneNow = step?.isDone?.(snapshot) ?? false;

  const [arrival, setArrival] = useState<IStepArrival>(() => ({ index: stepIndex, done: doneNow }));
  const snapshotRef = useRef(snapshot);

  if (arrival.index !== stepIndex) setArrival({ index: stepIndex, done: doneNow });
  if (arrival.index === stepIndex && arrival.done && !doneNow) setArrival({ index: stepIndex, done: false });

  const done = arrival.index === stepIndex && arrival.done;
  const anchorKey = joinAnchors(step?.anchors?.(snapshot));
  const openKey = joinAnchors(step?.openAnchors);
  const { rect, anchor, blocked, lit, open, lastRect, lost } = useTourGeometry(anchorKey, openKey);
  const inTheWay = step?.isDone && !done ? blocked : null;

  const isCompact = useMediaQuery(COMPACT_SCREEN_QUERY);
  const isDocked = isCompact && (step?.openAnchors?.includes('canvas') ?? false);
  const fieldRect = useFocusedFieldRect(isCompact && !isDocked);
  const targetRect = isDocked && anchor && isCanvasContent(anchor) ? null : (rect ?? lastRect);

  useTourArea({ anchorKey, openKey, stepIndex, lost, isDrawerOpen, onSidebarChange });
  useAnchorRevealed(anchorKey, stepIndex, lost);
  useAnchorFocus(anchor);
  useAnchorInView(anchor);
  useAnchorInCanvasView(isDocked ? null : anchor);
  useNodesClearOfCard(isDocked ? joinAnchors(step?.nodes) : null, stepIndex, anchor);

  useEffect(() => {
    snapshotRef.current = snapshot;
  }, [snapshot]);

  useEffect(() => {
    if (!step) return;
    if (!step.isSkipped?.(snapshot) && (!doneNow || done)) return;

    advance();
  }, [step, snapshot, doneNow, done, advance]);

  useEffect(() => {
    if (!lost || !previousStep?.isDone || previousStep.isDone(snapshotRef.current)) return;

    rewind();
  }, [lost, previousStep, rewind]);

  if (!step) return null;

  return (
    <>
      <TourSpotlight rect={inTheWay ?? rect} lit={lit} open={open} />
      <TourStepCard
        step={step}
        placement={isDocked || fieldRect ? 'dock' : undefined}
        rect={inTheWay ?? fieldRect ?? targetRect}
        lost={lost}
        settling={anchorKey !== '' && rect === null && !lost}
        blocked={inTheWay !== null}
        done={done}
        index={stepIndex}
        total={guide.steps.length}
        onQuit={quitRun}
        onNext={!step.isDone || done ? advance : undefined}
      />
    </>
  );
};
