'use client';

import type { IVisibility } from '@interfaces';

import { useTranslations } from '@/i18n';

interface IVisibilitySummaryProps {
  visibility: IVisibility;
}

export const VisibilitySummary = ({ visibility: { mode, itemIds } }: IVisibilitySummaryProps) => {
  const t = useTranslations();
  const count = itemIds.length;

  if (mode === 'only') {
    return count === 0
      ? t.platform.workspaceSettings.visibility.seesNothing
      : t('platform.workspaceSettings.visibility.seesOnly', { count });
  }

  return count === 0
    ? t.platform.workspaceSettings.visibility.seesAll
    : t('platform.workspaceSettings.visibility.seesExcept', { count });
};
