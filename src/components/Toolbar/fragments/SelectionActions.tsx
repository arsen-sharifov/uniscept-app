'use client';

import { Fragment } from 'react';

import type { ICanvasAction, TCanvasActionId } from '@interfaces';

import { useTranslations } from '@/i18n';

import { ACTION_TONES } from '../consts';
import { BarButton } from './BarButton';

interface ISelectionActionsProps {
  actions: ICanvasAction[];
}

export const SelectionActions = ({ actions }: ISelectionActionsProps) => {
  const t = useTranslations();
  const shortLabels: Partial<Record<TCanvasActionId, string>> = {
    open: t.platform.canvas.bar.open,
    edit: t.platform.canvas.context.edit,
    valid: t.platform.canvas.node.validBadge,
    invalid: t.platform.canvas.node.invalidBadge,
    answer: t.platform.canvas.node.answerBadge,
    objection: t.platform.canvas.edge.objection,
    delete: t.platform.canvas.context.delete,
  };

  return (
    <div className="scrollbar-hidden relative flex h-full min-w-0 flex-1 items-stretch overflow-x-auto overscroll-x-contain scroll-fade-x px-2 py-1">
      {actions.map(({ id, icon, label, isActive, isDisabled, hint, run }) => (
        <Fragment key={id}>
          <BarButton
            icon={icon}
            label={shortLabels[id] ?? label}
            tone={ACTION_TONES[id]}
            isActive={isActive}
            aria-label={label}
            disabled={isDisabled}
            className="min-w-[3.75rem] shrink-0 grow px-1.5"
            onClick={run}
          />
          {isDisabled && hint && (
            <p className="line-clamp-3 w-40 shrink-0 self-center pr-2 pl-1 font-grotesk text-[11px] leading-[1.25] text-[color:var(--text-muted)]">
              {hint}
            </p>
          )}
        </Fragment>
      ))}
    </div>
  );
};
