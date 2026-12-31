'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

import type { IVisibility, IVisibilityRule, IWorkspaceMember, TNavItem, TVisibilitySubject } from '@interfaces';
import {
  getFolders,
  getThreads,
  getVisibilityRules,
  resetMemberVisibility,
  setMemberVisibility,
  setRoleVisibility,
} from '@api/client';
import { buildNavTree } from '@/components/Sidebar';
import { useTranslations } from '@/i18n';
import { event } from '@/lib/events';

import { findSubjectVisibility, withoutVisibility, withVisibility } from '../utils';

export const useWorkspaceVisibility = (workspaceId: string, isActive: boolean) => {
  const t = useTranslations();
  const pendingChangesRef = useRef<Promise<unknown>>(Promise.resolve());

  const [rules, setRules] = useState<IVisibilityRule[] | null>(null);
  const [items, setItems] = useState<TNavItem[]>([]);
  const [attempt, setAttempt] = useState(0);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    if (!isActive) return;

    let isCancelled = false;

    pendingChangesRef.current
      .then(() => Promise.all([getVisibilityRules(workspaceId), getFolders(workspaceId), getThreads(workspaceId)]))
      .then(([ruleList, folders, threads]) => {
        if (isCancelled) return;

        setItems(buildNavTree(folders, threads));
        setRules(ruleList);
      })
      .catch((error: unknown) => {
        if (isCancelled) return;

        setHasFailed(true);
        event.error(error, { title: t.common.errorTitles.loadFailed, context: 'workspaceSettings.loadVisibility' });
      });

    return () => {
      isCancelled = true;
      setRules(null);
      setHasFailed(false);
    };
  }, [workspaceId, isActive, attempt, t]);

  const retry = useCallback(() => setAttempt((previous) => previous + 1), []);

  const applyChange = useCallback(
    async (change: Promise<(previous: IVisibilityRule[]) => IVisibilityRule[]>, context: string): Promise<boolean> => {
      const action = change.catch((error: unknown) => {
        event.error(error, { title: t.platform.workspaceSettings.visibility.changeFailed, context });

        return null;
      });
      pendingChangesRef.current = Promise.all([pendingChangesRef.current, action]);

      const updateRules = await action;
      if (!updateRules) return false;

      setRules((previous) => previous && updateRules(previous));
      event.success(t.platform.workspaceSettings.visibility.changed);

      return true;
    },
    [t],
  );

  const saveVisibility = useCallback(
    (subject: TVisibilitySubject, visibility: IVisibility): Promise<boolean> => {
      const loaded = findSubjectVisibility(rules ?? [], subject);
      const previousItemIds = loaded.mode === visibility.mode ? loaded.itemIds : null;
      const saving =
        subject.type === 'role'
          ? setRoleVisibility(subject.role.id, visibility, previousItemIds)
          : setMemberVisibility(workspaceId, subject.member.userId, visibility, previousItemIds);

      return applyChange(
        saving.then((itemIds) => (previous) => withVisibility(previous, subject, { ...visibility, itemIds })),
        'workspaceSettings.saveVisibility',
      );
    },
    [workspaceId, rules, applyChange],
  );

  const followRole = useCallback(
    (member: IWorkspaceMember): Promise<boolean> =>
      applyChange(
        resetMemberVisibility(workspaceId, member.userId).then(
          () => (previous) => withoutVisibility(previous, { type: 'member', member }),
        ),
        'workspaceSettings.followRole',
      ),
    [workspaceId, applyChange],
  );

  return { rules, items, hasFailed, retry, saveVisibility, followRole };
};
