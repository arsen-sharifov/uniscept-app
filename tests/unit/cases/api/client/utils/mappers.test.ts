import { describe, expect, test } from 'vitest';

import {
  toComment,
  toFolder,
  toMyInvitation,
  toMyWorkspace,
  toNodeReference,
  toOnboardingProgress,
  toQuotedTargetMeta,
  toReferenceTargetMeta,
  toThread,
  toVisibilityRule,
  toWorkspace,
  toWorkspaceAccess,
  toWorkspaceInvitation,
  toWorkspaceMember,
  toWorkspaceRole,
} from '@api/client';
import {
  EMPTY_DOCUMENT_JSON,
  FORMATTED_DOCUMENT,
  FORMATTED_TEXT,
  PARSED_UNTRUSTED_DOCUMENT,
  UNTRUSTED_DOCUMENT,
} from '@mocks/richText';
import {
  canvasNodeWithThreadRow,
  folderRow,
  myInvitationRow,
  myWorkspaceRow,
  nodeCommentRow,
  referenceQuoteRow,
  threadRow,
  visibilityRuleRow,
  workspaceAccessRow,
  workspaceInvitationRow,
  workspaceMemberRow,
  workspaceRoleRow,
  workspaceRow,
} from '@mocks/rows';

describe('toWorkspace', () => {
  describe('GIVEN a workspace row', () => {
    describe('WHEN it is mapped', () => {
      test('THEN every column maps to camel case', () => {
        expect(toWorkspace(workspaceRow({ visibility: 'restricted' }))).toEqual({
          id: 'ws-1',
          name: 'Workspace',
          ownerId: 'user-1',
          visibility: 'restricted',
          createdAt: '2026-01-01T00:00:00Z',
        });
      });
    });
  });
});

describe('toMyWorkspace', () => {
  describe('GIVEN a my-workspace row', () => {
    describe('WHEN it is mapped', () => {
      test('THEN the manage flag is carried over', () => {
        expect(toMyWorkspace(myWorkspaceRow({ can_manage_workspace: true }))).toEqual({
          id: 'ws-1',
          name: 'Workspace',
          canManageWorkspace: true,
        });
      });
    });
  });
});

describe('toWorkspaceAccess', () => {
  describe('GIVEN an access row', () => {
    describe('WHEN it is mapped', () => {
      test('THEN all seven permission flags map to camel case', () => {
        expect(toWorkspaceAccess(workspaceAccessRow({ is_owner: true, can_manage_roles: true }))).toEqual({
          isOwner: true,
          canEditCanvas: true,
          canComment: true,
          canManageStructure: false,
          canManageMembers: false,
          canManageRoles: true,
          canManageWorkspace: false,
        });
      });
    });
  });
});

describe('toVisibilityRule', () => {
  describe('GIVEN the rule of a role and the own rule of a person', () => {
    describe('WHEN they are mapped', () => {
      test('THEN each keeps its holder, mode and chosen items', () => {
        expect(toVisibilityRule(visibilityRuleRow())).toEqual({
          roleId: 'role-1',
          userId: null,
          mode: 'only',
          itemIds: ['folder-1'],
        });
        expect(
          toVisibilityRule(visibilityRuleRow({ role_id: null, user_id: 'user-1', mode: 'except', item_ids: [] })),
        ).toEqual({ roleId: null, userId: 'user-1', mode: 'except', itemIds: [] });
      });
    });
  });
});

describe('toFolder', () => {
  describe('GIVEN a nested folder row', () => {
    describe('WHEN it is mapped', () => {
      test('THEN the parent folder is preserved', () => {
        expect(toFolder(folderRow({ parent_folder_id: 'folder-0' }))).toMatchObject({
          parentFolderId: 'folder-0',
          workspaceId: 'ws-1',
        });
      });
    });
  });

  describe('GIVEN a root folder row', () => {
    describe('WHEN it is mapped', () => {
      test('THEN the parent falls back to null', () => {
        expect(toFolder(folderRow())).toMatchObject({ parentFolderId: null });
      });
    });
  });
});

describe('toThread', () => {
  describe('GIVEN a thread row', () => {
    describe('WHEN it is mapped', () => {
      test('THEN the resolved flag defaults to false', () => {
        expect(toThread(threadRow({ folder_id: 'folder-1' }))).toEqual({
          id: 'th-1',
          workspaceId: 'ws-1',
          folderId: 'folder-1',
          name: 'Thread',
          position: 0,
          resolved: false,
        });
      });
    });
  });
});

describe('toComment', () => {
  describe('GIVEN a comment row', () => {
    describe('WHEN it is mapped', () => {
      test('THEN the author and the creation time map to camel case', () => {
        expect(toComment(nodeCommentRow())).toEqual({
          id: 'c-1',
          text: 'Comment',
          authorId: 'user-1',
          createdAt: '2026-01-01T00:00:00Z',
        });
      });

      test('THEN the comment carries no formatting', () => {
        expect(toComment(nodeCommentRow())).toMatchObject({ richText: undefined });
      });
    });
  });

  describe('GIVEN a reply row and a deleted comment row', () => {
    describe('WHEN they are mapped', () => {
      test('THEN the reply names the comment it answers and the deleted one keeps its deletion time', () => {
        expect(toComment(nodeCommentRow({ parent_id: 'c-0' }))).toMatchObject({
          parentId: 'c-0',
          deletedAt: undefined,
        });
        expect(toComment(nodeCommentRow({ text: '', deleted_at: '2026-01-03T00:00:00Z' }))).toMatchObject({
          parentId: undefined,
          deletedAt: '2026-01-03T00:00:00Z',
        });
      });
    });
  });

  describe('GIVEN a comment row with stored formatting', () => {
    describe('WHEN it is mapped', () => {
      test('THEN the formatting is carried over', () => {
        expect(toComment(nodeCommentRow({ text: FORMATTED_TEXT, rich_text: FORMATTED_DOCUMENT }))).toEqual({
          id: 'c-1',
          text: FORMATTED_TEXT,
          richText: FORMATTED_DOCUMENT,
          authorId: 'user-1',
          createdAt: '2026-01-01T00:00:00Z',
        });
      });
    });
  });

  describe('GIVEN an edited comment row', () => {
    describe('WHEN it is mapped', () => {
      test('THEN the edit time is carried over', () => {
        expect(toComment(nodeCommentRow({ edited_at: '2026-01-02T00:00:00Z' }))).toHaveProperty(
          'editedAt',
          '2026-01-02T00:00:00Z',
        );
      });
    });
  });

  describe('GIVEN a comment row whose author deleted the account', () => {
    describe('WHEN it is mapped', () => {
      test('THEN the comment has no author', () => {
        expect(toComment(nodeCommentRow({ author_id: null }))).toHaveProperty('authorId', undefined);
      });
    });
  });

  describe('GIVEN a comment row with untrusted formatting', () => {
    describe('WHEN it is mapped', () => {
      test('THEN only the sanitized formatting is kept', () => {
        expect(toComment(nodeCommentRow({ rich_text: UNTRUSTED_DOCUMENT }))).toHaveProperty(
          'richText',
          PARSED_UNTRUSTED_DOCUMENT,
        );
      });
    });
  });

  describe('GIVEN a comment row whose stored formatting holds no usable content', () => {
    describe('WHEN it is mapped', () => {
      test('THEN the comment carries no formatting', () => {
        expect(toComment(nodeCommentRow({ rich_text: EMPTY_DOCUMENT_JSON }))).toMatchObject({ richText: undefined });
      });
    });
  });

  describe('GIVEN a comment row whose stored formatting is not a document', () => {
    describe('WHEN it is mapped', () => {
      test('THEN the comment carries no formatting', () => {
        expect(toComment(nodeCommentRow({ rich_text: FORMATTED_TEXT }))).toMatchObject({ richText: undefined });
      });
    });
  });
});

describe('toReferenceTargetMeta', () => {
  describe('GIVEN a node row with its thread relation', () => {
    describe('WHEN it is mapped', () => {
      test('THEN the thread and workspace names are carried over', () => {
        expect(toReferenceTargetMeta(canvasNodeWithThreadRow())).toEqual({
          nodeLabel: 'Origin node',
          threadId: 'th-1',
          threadName: 'Thread',
          workspaceId: 'ws-1',
          workspaceName: 'Workspace',
        });
      });
    });
  });

  describe('GIVEN a node row without the thread relation', () => {
    describe('WHEN it is mapped', () => {
      test('THEN it falls back to the raw thread id and empty names', () => {
        expect(toReferenceTargetMeta(canvasNodeWithThreadRow({ threads: null }))).toEqual({
          nodeLabel: 'Origin node',
          threadId: 'th-1',
          threadName: '',
          workspaceId: '',
          workspaceName: '',
        });
      });
    });
  });

  describe('GIVEN a node row with untrusted formatting', () => {
    describe('WHEN it is mapped', () => {
      test('THEN only the sanitized formatting is kept', () => {
        expect(toReferenceTargetMeta(canvasNodeWithThreadRow({ rich_label: UNTRUSTED_DOCUMENT }))).toHaveProperty(
          'nodeRichLabel',
          PARSED_UNTRUSTED_DOCUMENT,
        );
      });
    });
  });
});

describe('toQuotedTargetMeta', () => {
  describe('GIVEN the text of a node in a hidden thread', () => {
    describe('WHEN it is mapped', () => {
      test('THEN the text comes without the place of the node', () => {
        expect(toQuotedTargetMeta(referenceQuoteRow())).toEqual({
          nodeLabel: 'Quoted text',
          threadId: '',
          threadName: '',
          workspaceId: '',
          workspaceName: '',
        });
      });
    });
  });

  describe('GIVEN the text of a node in a hidden thread with untrusted formatting', () => {
    describe('WHEN it is mapped', () => {
      test('THEN only the sanitized formatting is kept', () => {
        expect(toQuotedTargetMeta(referenceQuoteRow({ rich_label: UNTRUSTED_DOCUMENT }))).toHaveProperty(
          'nodeRichLabel',
          PARSED_UNTRUSTED_DOCUMENT,
        );
      });
    });
  });
});

describe('toNodeReference', () => {
  describe('GIVEN a node row with its thread relation', () => {
    describe('WHEN it is mapped', () => {
      test('THEN the node id and label join the thread meta', () => {
        expect(toNodeReference(canvasNodeWithThreadRow())).toEqual({
          id: 'n1',
          label: 'Origin node',
          threadId: 'th-1',
          threadName: 'Thread',
          workspaceId: 'ws-1',
          workspaceName: 'Workspace',
        });
      });
    });
  });

  describe('GIVEN a row where the raw thread id and the relation diverge', () => {
    describe('WHEN it is mapped', () => {
      test('THEN the relation id wins over the raw column', () => {
        const row = canvasNodeWithThreadRow({
          thread_id: 'stale',
          threads: { id: 'th-9', name: 'Thread', workspace_id: 'ws-1', workspaces: { name: 'Workspace' } },
        });

        expect(toNodeReference(row)).toMatchObject({ threadId: 'th-9' });
      });
    });
  });

  describe('GIVEN a node row with untrusted formatting', () => {
    describe('WHEN it is mapped', () => {
      test('THEN only the sanitized formatting is kept', () => {
        expect(toNodeReference(canvasNodeWithThreadRow({ rich_label: UNTRUSTED_DOCUMENT }))).toHaveProperty(
          'richLabel',
          PARSED_UNTRUSTED_DOCUMENT,
        );
      });
    });
  });
});

describe('toWorkspaceRole', () => {
  describe('GIVEN a role row', () => {
    describe('WHEN it is mapped', () => {
      test('THEN the permissions and the member count map over', () => {
        expect(toWorkspaceRole(workspaceRoleRow())).toEqual({
          id: 'role-1',
          key: 'member',
          name: 'Member',
          icon: null,
          isSystem: true,
          isOwner: false,
          canEditCanvas: true,
          canComment: true,
          canManageStructure: false,
          canManageMembers: false,
          canManageRoles: false,
          canManageWorkspace: false,
          memberCount: 2,
        });
      });
    });
  });
});

describe('toWorkspaceMember', () => {
  describe('GIVEN a member row with a known avatar icon', () => {
    describe('WHEN it is mapped', () => {
      test('THEN the icon is preserved', () => {
        expect(toWorkspaceMember(workspaceMemberRow())).toMatchObject({ avatarIcon: 'cat', name: 'Arsen' });
      });
    });
  });

  describe('GIVEN a member row with an unknown avatar icon', () => {
    describe('WHEN it is mapped', () => {
      test('THEN the icon falls back to null', () => {
        expect(toWorkspaceMember(workspaceMemberRow({ avatar_icon: 'unicorn' }))).toMatchObject({ avatarIcon: null });
      });
    });
  });

  describe('GIVEN a member row without a name', () => {
    describe('WHEN it is mapped', () => {
      test('THEN the name falls back to an empty string', () => {
        expect(toWorkspaceMember(workspaceMemberRow({ name: null }))).toMatchObject({ name: '' });
      });
    });
  });
});

describe('toWorkspaceInvitation', () => {
  describe('GIVEN an invitation row', () => {
    describe('WHEN it is mapped', () => {
      test('THEN the role and email map over', () => {
        expect(toWorkspaceInvitation(workspaceInvitationRow())).toEqual({
          id: 'inv-1',
          email: 'invitee@example.com',
          roleId: 'role-1',
          roleKey: 'member',
          roleName: 'Member',
          createdAt: '2026-01-01T00:00:00Z',
        });
      });
    });
  });
});

describe('toMyInvitation', () => {
  describe('GIVEN an incoming invitation row', () => {
    describe('WHEN it is mapped', () => {
      test('THEN the workspace and inviter map over', () => {
        expect(toMyInvitation(myInvitationRow())).toEqual({
          id: 'inv-1',
          workspaceId: 'ws-1',
          workspaceName: 'Workspace',
          roleKey: 'member',
          roleName: 'Member',
          invitedByName: 'Owner',
          createdAt: '2026-01-01T00:00:00Z',
        });
      });
    });
  });
});

describe('toOnboardingProgress', () => {
  describe('GIVEN an onboarding row listing a retired guide id', () => {
    describe('WHEN it is mapped', () => {
      test('THEN the flags map to camel case and unknown guides are dropped', () => {
        expect(toOnboardingProgress({ offer_answered: true, completed_guides: ['base', 'retired', 'canvas'] })).toEqual(
          {
            offerAnswered: true,
            completedGuides: ['base', 'canvas'],
          },
        );
      });
    });
  });
});
