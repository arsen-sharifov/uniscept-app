import { describe, expect, test } from 'vitest';

import { translate, TRANSLATIONS } from '@mocks/i18n';
import { workspaceMember, MEMBER_ROLE, OWNER_ROLE, VIEWER_ROLE } from '@mocks/roles';
import { BRANCHING_TREE } from '@mocks/sidebar';
import {
  ownVisibility,
  roleVisibility,
  AUDIENCE_BY_ITEM,
  GUEST_VISIBILITY,
  MEMBER_ROLE_VISIBILITY,
  OWNING_PERSON,
  PERSON_FOLLOWING_ROLE,
  PERSON_WITH_OWN_VISIBILITY,
  PERSON_WITHOUT_LIMITS,
  VISIBILITY_MEMBERS,
  VISIBILITY_ROLES,
  VISIBILITY_RULES,
} from '@mocks/visibility';
import {
  collectVisibleIds,
  findAudience,
  findMemberVisibility,
  findSubjectVisibility,
  isRestrictedRole,
  subjectLabel,
  toggleChosenId,
  withoutVisibility,
  withVisibility,
} from '@/app/platform/components/WorkspaceSettings/utils';

describe('subjectLabel', () => {
  describe('GIVEN a built-in role, a person with a name and a person without one', () => {
    describe('WHEN their labels are read', () => {
      test('THEN the role is localized and the person falls back to the email', () => {
        expect(subjectLabel({ type: 'role', role: MEMBER_ROLE }, translate)).toBe(
          TRANSLATIONS.platform.workspaceSettings.roleNames.member,
        );
        expect(subjectLabel({ type: 'member', member: PERSON_FOLLOWING_ROLE }, translate)).toBe('User member');
        expect(
          subjectLabel({ type: 'member', member: workspaceMember('silent', 'role-member', { name: '' }) }, translate),
        ).toBe('silent@uniscept.dev');
      });
    });
  });
});

describe('findSubjectVisibility', () => {
  describe('GIVEN a limited role and a person with their own visibility', () => {
    describe('WHEN the visibility of the role is looked up', () => {
      test('THEN its rule is found', () => {
        expect(findSubjectVisibility(VISIBILITY_RULES, { type: 'role', role: MEMBER_ROLE })).toEqual(
          MEMBER_ROLE_VISIBILITY,
        );
      });
    });

    describe('WHEN the visibility of a person who follows the role is looked up', () => {
      test('THEN it is a copy of the role', () => {
        expect(findSubjectVisibility(VISIBILITY_RULES, { type: 'member', member: PERSON_FOLLOWING_ROLE })).toEqual(
          MEMBER_ROLE_VISIBILITY,
        );
      });
    });

    describe('WHEN the visibility of the person with their own is looked up', () => {
      test('THEN it replaces the role', () => {
        expect(findSubjectVisibility(VISIBILITY_RULES, { type: 'member', member: PERSON_WITH_OWN_VISIBILITY })).toEqual(
          GUEST_VISIBILITY,
        );
      });
    });
  });
});

describe('findMemberVisibility', () => {
  describe('GIVEN a role that nobody limited', () => {
    describe('WHEN the visibility of a person with that role is looked up', () => {
      test('THEN nothing is hidden from them', () => {
        expect(findMemberVisibility(VISIBILITY_RULES, PERSON_WITHOUT_LIMITS)).toEqual({ mode: 'except', itemIds: [] });
      });
    });
  });
});

describe('isRestrictedRole', () => {
  describe('GIVEN a role that something is hidden from and a role that nobody limited', () => {
    describe('WHEN both are checked', () => {
      test('THEN only the first one is restricted', () => {
        expect(isRestrictedRole(VISIBILITY_RULES, MEMBER_ROLE)).toBe(true);
        expect(isRestrictedRole(VISIBILITY_RULES, VIEWER_ROLE)).toBe(false);
      });
    });
  });

  describe('GIVEN a role with nothing chosen yet', () => {
    describe('WHEN it sees everything except what is chosen', () => {
      test('THEN it is not restricted', () => {
        expect(isRestrictedRole([roleVisibility('role-member', { mode: 'except' })], MEMBER_ROLE)).toBe(false);
      });
    });

    describe('WHEN it sees only what is chosen', () => {
      test('THEN it is restricted', () => {
        expect(isRestrictedRole([roleVisibility('role-member')], MEMBER_ROLE)).toBe(true);
      });
    });
  });

  describe('GIVEN a rule left from before the role started managing the workspace', () => {
    describe('WHEN the role is checked', () => {
      test('THEN it is not restricted, because it sees everything', () => {
        expect(isRestrictedRole([roleVisibility('role-owner')], OWNER_ROLE)).toBe(false);
      });
    });
  });
});

describe('withVisibility', () => {
  describe('GIVEN a limited role and a person with their own visibility', () => {
    describe('WHEN the role gets another choice', () => {
      test('THEN it replaces the one the role had', () => {
        expect(
          withVisibility(VISIBILITY_RULES, { type: 'role', role: MEMBER_ROLE }, { mode: 'only', itemIds: ['t1'] }),
        ).toEqual([GUEST_VISIBILITY, roleVisibility('role-member', { itemIds: ['t1'] })]);
      });
    });

    describe('WHEN a person who follows the role gets their own choice', () => {
      test('THEN it joins the others', () => {
        expect(
          withVisibility(
            VISIBILITY_RULES,
            { type: 'member', member: PERSON_FOLLOWING_ROLE },
            { mode: 'only', itemIds: ['t1'] },
          ),
        ).toEqual([...VISIBILITY_RULES, ownVisibility('member', { itemIds: ['t1'] })]);
      });
    });
  });
});

describe('withoutVisibility', () => {
  describe('GIVEN a limited role and a person with their own visibility', () => {
    describe('WHEN the person goes back to the role', () => {
      test('THEN only the choice of the role is left', () => {
        expect(withoutVisibility(VISIBILITY_RULES, { type: 'member', member: PERSON_WITH_OWN_VISIBILITY })).toEqual([
          MEMBER_ROLE_VISIBILITY,
        ]);
      });
    });
  });
});

describe('collectVisibleIds', () => {
  describe('GIVEN a tree with a folder inside a folder', () => {
    describe('WHEN everything except the inner folder is visible', () => {
      test('THEN its content is hidden with it', () => {
        expect(collectVisibleIds(BRANCHING_TREE, { mode: 'except', itemIds: ['f2'] })).toEqual(
          new Set(['f1', 't2', 't3']),
        );
      });
    });

    describe('WHEN everything except the outer folder is visible', () => {
      test('THEN both levels inside it are hidden', () => {
        expect(collectVisibleIds(BRANCHING_TREE, { mode: 'except', itemIds: ['f1'] })).toEqual(new Set(['t3']));
      });
    });

    describe('WHEN only the outer folder is visible', () => {
      test('THEN both levels inside it are visible', () => {
        expect(collectVisibleIds(BRANCHING_TREE, { mode: 'only', itemIds: ['f1'] })).toEqual(
          new Set(['f1', 'f2', 't1', 't2']),
        );
      });
    });

    describe('WHEN only one thread is visible', () => {
      test('THEN its folders stay hidden', () => {
        expect(collectVisibleIds(BRANCHING_TREE, { mode: 'only', itemIds: ['t1'] })).toEqual(new Set(['t1']));
      });
    });

    describe('WHEN nothing is chosen', () => {
      test('THEN one choice shows everything and the other shows nothing', () => {
        expect(collectVisibleIds(BRANCHING_TREE, { mode: 'except', itemIds: [] })).toEqual(
          new Set(['f1', 'f2', 't1', 't2', 't3']),
        );
        expect(collectVisibleIds(BRANCHING_TREE, { mode: 'only', itemIds: [] })).toEqual(new Set());
      });
    });
  });
});

describe('toggleChosenId', () => {
  describe('GIVEN a chosen thread inside a folder', () => {
    describe('WHEN the thread is toggled', () => {
      test('THEN it is no longer chosen', () => {
        expect(toggleChosenId(BRANCHING_TREE, ['t1', 't3'], 't1')).toEqual(['t3']);
      });
    });

    describe('WHEN another thread is toggled', () => {
      test('THEN both are chosen', () => {
        expect(toggleChosenId(BRANCHING_TREE, ['t1'], 't3')).toEqual(['t1', 't3']);
      });
    });

    describe('WHEN the outer folder is toggled', () => {
      test('THEN the folder replaces what was chosen inside it', () => {
        expect(toggleChosenId(BRANCHING_TREE, ['t1', 'f2', 't3'], 'f1')).toEqual(['t3', 'f1']);
      });
    });
  });
});

describe('findAudience', () => {
  describe('GIVEN an owner, a limited role, a person with their own visibility and an unlimited role', () => {
    describe('WHEN the audience of every item is found', () => {
      test('THEN each item lists the people who see it', () => {
        expect(findAudience(BRANCHING_TREE, VISIBILITY_MEMBERS, VISIBILITY_ROLES, VISIBILITY_RULES)).toEqual(
          AUDIENCE_BY_ITEM,
        );
      });
    });
  });

  describe('GIVEN rules left from before the person started managing the workspace', () => {
    describe('WHEN the audience is found', () => {
      test('THEN the person still sees everything', () => {
        expect(
          findAudience(BRANCHING_TREE, [OWNING_PERSON], VISIBILITY_ROLES, [
            roleVisibility('role-owner'),
            ownVisibility('owner'),
          ]).get('t1'),
        ).toEqual([OWNING_PERSON]);
      });
    });
  });
});
