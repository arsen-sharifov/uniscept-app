import { act, cleanup, renderHook, type RenderHookResult } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import type { IVisibilityRule } from '@interfaces';
import {
  getFolders,
  getThreads,
  getVisibilityRules,
  resetMemberVisibility,
  setMemberVisibility,
  setRoleVisibility,
} from '@api/client';
import { TRANSLATIONS } from '@mocks/i18n';
import { MEMBER_ROLE } from '@mocks/roles';
import { folderInput, threadInput, INITIAL_TREE } from '@mocks/sidebar';
import {
  roleVisibility,
  GUEST_VISIBILITY,
  MEMBER_ROLE_VISIBILITY,
  PERSON_FOLLOWING_ROLE,
  PERSON_WITH_OWN_VISIBILITY,
  VISIBILITY_RULES,
} from '@mocks/visibility';
import { useWorkspaceVisibility } from '@/app/platform/components/WorkspaceSettings/hooks';
import { event } from '@/lib/events';

vi.mock('@api/client', () => import('@mocks/workspaceApi'));
vi.mock('@/i18n', () => import('@mocks/i18n'));
vi.mock('@/lib/events', () => import('@mocks/events'));

const primeApi = () => {
  vi.mocked(getVisibilityRules).mockResolvedValue(VISIBILITY_RULES);
  vi.mocked(getFolders).mockResolvedValue([folderInput('f1', 1)]);
  vi.mocked(getThreads).mockResolvedValue([threadInput('t1', 0), threadInput('t2', 0, 'f1')]);
};

const openRestrictions = async () => {
  await act(async () => {
    view = renderHook<ReturnType<typeof useWorkspaceVisibility>, { isActive: boolean }>(
      ({ isActive }) => useWorkspaceVisibility('ws-1', isActive),
      { initialProps: { isActive: true } },
    );
  });
  visibility = view.result;
};

let visibility: { current: ReturnType<typeof useWorkspaceVisibility> };
let view: RenderHookResult<ReturnType<typeof useWorkspaceVisibility>, { isActive: boolean }>;
let outcome: boolean;

afterEach(() => {
  cleanup();
});

describe('useWorkspaceVisibility', () => {
  describe('GIVEN restrictions that nobody looks at', () => {
    beforeEach(() => {
      primeApi();
    });

    describe('WHEN the settings open', () => {
      beforeEach(async () => {
        await act(async () => {
          visibility = renderHook(() => useWorkspaceVisibility('ws-1', false)).result;
        });
      });

      test('THEN they are not loaded', () => {
        expect(visibility.current.rules).toBeNull();
        expect(getVisibilityRules).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN a restricted workspace', () => {
    beforeEach(async () => {
      primeApi();
      vi.mocked(setRoleVisibility).mockResolvedValue(['f1', 't2']);
      vi.mocked(setMemberVisibility).mockResolvedValue(['t1']);
      vi.mocked(resetMemberVisibility).mockResolvedValue(undefined);
      await openRestrictions();
    });

    describe('WHEN the load settles', () => {
      test('THEN the restrictions and the tree are ready', () => {
        expect(visibility.current.rules).toEqual(VISIBILITY_RULES);
        expect(visibility.current.items).toEqual(INITIAL_TREE);
        expect(visibility.current.hasFailed).toBe(false);
        expect(getVisibilityRules).toHaveBeenCalledExactlyOnceWith('ws-1');
      });
    });

    describe('WHEN the section closes', () => {
      beforeEach(() => {
        view.rerender({ isActive: false });
      });

      test('THEN the restrictions are forgotten', () => {
        expect(visibility.current.rules).toBeNull();
      });
    });

    describe('WHEN the section closes and opens again', () => {
      beforeEach(async () => {
        vi.mocked(getVisibilityRules).mockResolvedValue([GUEST_VISIBILITY]);
        view.rerender({ isActive: false });
        await act(async () => {
          view.rerender({ isActive: true });
        });
      });

      test('THEN the restrictions load anew', () => {
        expect(visibility.current.rules).toEqual([GUEST_VISIBILITY]);
      });
    });

    describe('WHEN the visibility of a role is saved', () => {
      beforeEach(async () => {
        await act(async () => {
          outcome = await visibility.current.saveVisibility(
            { type: 'role', role: MEMBER_ROLE },
            { mode: 'except', itemIds: ['f1'] },
          );
        });
      });

      test('THEN what the server kept shows next to the untouched restrictions', () => {
        expect(outcome).toBe(true);
        expect(setRoleVisibility).toHaveBeenCalledExactlyOnceWith(
          'role-member',
          { mode: 'except', itemIds: ['f1'] },
          MEMBER_ROLE_VISIBILITY.itemIds,
        );
        expect(visibility.current.rules).toEqual([
          GUEST_VISIBILITY,
          roleVisibility('role-member', { mode: 'except', itemIds: ['f1', 't2'] }),
        ]);
        expect(event.success).toHaveBeenCalledExactlyOnceWith(
          TRANSLATIONS.platform.workspaceSettings.visibility.changed,
        );
      });
    });

    describe('WHEN a role is switched to chosen items only', () => {
      beforeEach(async () => {
        await act(async () => {
          await visibility.current.saveVisibility(
            { type: 'role', role: MEMBER_ROLE },
            { mode: 'only', itemIds: ['f1'] },
          );
        });
      });

      test('THEN the loaded items do not count any more', () => {
        expect(setRoleVisibility).toHaveBeenCalledExactlyOnceWith(
          'role-member',
          { mode: 'only', itemIds: ['f1'] },
          null,
        );
      });
    });

    describe('WHEN a person without their own visibility gets one', () => {
      beforeEach(async () => {
        await act(async () => {
          await visibility.current.saveVisibility(
            { type: 'member', member: PERSON_FOLLOWING_ROLE },
            { mode: 'except', itemIds: ['t1'] },
          );
        });
      });

      test('THEN it starts from what their role sees', () => {
        expect(setMemberVisibility).toHaveBeenCalledExactlyOnceWith(
          'ws-1',
          PERSON_FOLLOWING_ROLE.userId,
          { mode: 'except', itemIds: ['t1'] },
          MEMBER_ROLE_VISIBILITY.itemIds,
        );
      });
    });

    describe('WHEN the visibility of a person is saved', () => {
      beforeEach(async () => {
        await act(async () => {
          outcome = await visibility.current.saveVisibility(
            { type: 'member', member: PERSON_WITH_OWN_VISIBILITY },
            { mode: 'only', itemIds: ['t1'] },
          );
        });
      });

      test('THEN it persists for that person in this workspace', () => {
        expect(outcome).toBe(true);
        expect(setMemberVisibility).toHaveBeenCalledExactlyOnceWith(
          'ws-1',
          'guest',
          { mode: 'only', itemIds: ['t1'] },
          GUEST_VISIBILITY.itemIds,
        );
        expect(setRoleVisibility).not.toHaveBeenCalled();
      });
    });

    describe('WHEN a person goes back to their role', () => {
      beforeEach(async () => {
        await act(async () => {
          outcome = await visibility.current.followRole(PERSON_WITH_OWN_VISIBILITY);
        });
      });

      test('THEN their own visibility is reset', () => {
        expect(outcome).toBe(true);
        expect(resetMemberVisibility).toHaveBeenCalledExactlyOnceWith('ws-1', 'guest');
        expect(visibility.current.rules).toEqual([MEMBER_ROLE_VISIBILITY]);
        expect(event.success).toHaveBeenCalledExactlyOnceWith(
          TRANSLATIONS.platform.workspaceSettings.visibility.changed,
        );
      });
    });
  });

  describe('GIVEN a restricted workspace whose changes fail on the api', () => {
    beforeEach(async () => {
      primeApi();
      vi.mocked(setRoleVisibility).mockRejectedValue(new Error('db down'));
      vi.mocked(resetMemberVisibility).mockRejectedValue(new Error('db down'));
      await openRestrictions();
    });

    describe('WHEN the visibility of a role is saved', () => {
      beforeEach(async () => {
        await act(async () => {
          outcome = await visibility.current.saveVisibility(
            { type: 'role', role: MEMBER_ROLE },
            { mode: 'only', itemIds: [] },
          );
        });
      });

      test('THEN the failure surfaces and nothing changes', () => {
        expect(outcome).toBe(false);
        expect(visibility.current.rules).toEqual(VISIBILITY_RULES);
        expect(event.success).not.toHaveBeenCalled();
        expect(event.error).toHaveBeenCalledExactlyOnceWith(expect.any(Error), {
          title: TRANSLATIONS.platform.workspaceSettings.visibility.changeFailed,
          context: 'workspaceSettings.saveVisibility',
        });
      });
    });

    describe('WHEN a person goes back to their role', () => {
      beforeEach(async () => {
        await act(async () => {
          outcome = await visibility.current.followRole(PERSON_WITH_OWN_VISIBILITY);
        });
      });

      test('THEN the failure surfaces and nothing changes', () => {
        expect(outcome).toBe(false);
        expect(visibility.current.rules).toEqual(VISIBILITY_RULES);
        expect(event.error).toHaveBeenCalledExactlyOnceWith(expect.any(Error), {
          title: TRANSLATIONS.platform.workspaceSettings.visibility.changeFailed,
          context: 'workspaceSettings.followRole',
        });
      });
    });
  });

  describe('GIVEN a restricted workspace whose restrictions do not load', () => {
    beforeEach(async () => {
      primeApi();
      vi.mocked(getVisibilityRules).mockRejectedValue(new Error('db down'));
      await openRestrictions();
    });

    describe('WHEN the load settles', () => {
      test('THEN the failure surfaces', () => {
        expect(visibility.current.hasFailed).toBe(true);
        expect(visibility.current.rules).toBeNull();
        expect(event.error).toHaveBeenCalledExactlyOnceWith(expect.any(Error), {
          title: TRANSLATIONS.common.errorTitles.loadFailed,
          context: 'workspaceSettings.loadVisibility',
        });
      });
    });

    describe('WHEN the load is tried again and works', () => {
      beforeEach(async () => {
        vi.mocked(getVisibilityRules).mockResolvedValue(VISIBILITY_RULES);
        await act(async () => {
          visibility.current.retry();
        });
      });

      test('THEN the restrictions show', () => {
        expect(visibility.current.hasFailed).toBe(false);
        expect(visibility.current.rules).toEqual(VISIBILITY_RULES);
      });
    });

    describe('WHEN the section closes', () => {
      beforeEach(() => {
        view.rerender({ isActive: false });
      });

      test('THEN the failure is forgotten', () => {
        expect(visibility.current.hasFailed).toBe(false);
      });
    });
  });

  describe('GIVEN a restricted workspace whose section closed before the load settled', () => {
    let loading: PromiseWithResolvers<IVisibilityRule[]>;

    beforeEach(async () => {
      loading = Promise.withResolvers();
      primeApi();
      vi.mocked(getVisibilityRules).mockReturnValue(loading.promise);
      await openRestrictions();
      view.rerender({ isActive: false });
    });

    describe('WHEN the load lands late', () => {
      beforeEach(async () => {
        await act(async () => {
          loading.resolve(VISIBILITY_RULES);
        });
      });

      test('THEN the restrictions stay away', () => {
        expect(getVisibilityRules).toHaveBeenCalledOnce();
        expect(visibility.current.rules).toBeNull();
      });
    });

    describe('WHEN the load fails late', () => {
      beforeEach(async () => {
        await act(async () => {
          loading.reject(new Error('db down'));
        });
      });

      test('THEN the failure is not shown', () => {
        expect(getVisibilityRules).toHaveBeenCalledOnce();
        expect(visibility.current.hasFailed).toBe(false);
        expect(event.error).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN a restricted workspace whose section closed and opened again before a change was saved', () => {
    let saving: PromiseWithResolvers<string[]>;

    beforeEach(async () => {
      saving = Promise.withResolvers();
      primeApi();
      vi.mocked(setRoleVisibility).mockReturnValue(saving.promise);
      await openRestrictions();
      await act(async () => {
        visibility.current.saveVisibility({ type: 'role', role: MEMBER_ROLE }, { mode: 'only', itemIds: ['f1'] });
      });
      view.rerender({ isActive: false });
      await act(async () => {
        view.rerender({ isActive: true });
      });
    });

    describe('WHEN the change is still on its way', () => {
      test('THEN the restrictions are not read too early', () => {
        expect(getVisibilityRules).toHaveBeenCalledOnce();
        expect(visibility.current.rules).toBeNull();
      });
    });

    describe('WHEN the change lands', () => {
      beforeEach(async () => {
        vi.mocked(getVisibilityRules).mockResolvedValue([GUEST_VISIBILITY]);
        await act(async () => {
          saving.resolve(['f1']);
        });
      });

      test('THEN the restrictions load with it', () => {
        expect(getVisibilityRules).toHaveBeenCalledTimes(2);
        expect(visibility.current.rules).toEqual([GUEST_VISIBILITY]);
      });
    });

    describe('WHEN the change fails', () => {
      beforeEach(async () => {
        await act(async () => {
          saving.reject(new Error('db down'));
        });
      });

      test('THEN the restrictions load as they were', () => {
        expect(getVisibilityRules).toHaveBeenCalledTimes(2);
        expect(visibility.current.rules).toEqual(VISIBILITY_RULES);
      });
    });
  });
});
