import type { SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';

import { FOLDER_LIST, ROOT_LIST, UNEVEN_LIST } from '../../consts';
import type { IIntegrationAccount, IIntegrationResponse, IIntegrationWorkspace } from '../../interfaces';
import {
  deleteAccounts,
  getRoleId,
  getUserClient,
  readFolder,
  readItemNames,
  readThread,
  readVisibilityRule,
  seedAccount,
  seedItemList,
  seedMember,
  seedVisibility,
  seedWorkspace,
  setWorkspaceVisibility,
  uniqueLabel,
} from '../../utils';

let owner: IIntegrationAccount;
let member: IIntegrationAccount;
let viewer: IIntegrationAccount;
let stranger: IIntegrationAccount;
let ownerClient: SupabaseClient;
let memberClient: SupabaseClient;
let viewerClient: SupabaseClient;
let strangerClient: SupabaseClient;
let workspace: IIntegrationWorkspace;

beforeAll(async () => {
  [owner, member, viewer, stranger] = await Promise.all([
    seedAccount('owner'),
    seedAccount('member'),
    seedAccount('viewer'),
    seedAccount('stranger'),
  ]);
  [ownerClient, memberClient, viewerClient, strangerClient] = await Promise.all([
    getUserClient(owner),
    getUserClient(member),
    getUserClient(viewer),
    getUserClient(stranger),
  ]);
});

beforeEach(async () => {
  workspace = await seedWorkspace(owner.id, uniqueLabel('item-order'));
  await Promise.all([
    seedMember(workspace.id, member.id, 'member'),
    seedMember(workspace.id, viewer.id, 'viewer'),
    setWorkspaceVisibility(workspace.id, 'restricted'),
  ]);
});

afterAll(async () => {
  await deleteAccounts(owner, member, viewer, stranger);
});

const placeItems = (
  client: SupabaseClient,
  folderId: string | null,
  movedIds: (string | undefined)[],
  itemIds: (string | undefined)[],
) =>
  client.rpc('place_items', {
    p_workspace_id: workspace.id,
    p_parent_folder_id: folderId,
    p_moved_ids: movedIds,
    p_item_ids: itemIds,
  });

const getNextPosition = (client: SupabaseClient, folderId: string | null) =>
  client.rpc('get_next_item_position', { p_workspace_id: workspace.id, p_parent_folder_id: folderId });

describe('place_items', () => {
  describe('GIVEN a person who does not see two neighbours in the middle of the root level', () => {
    let ids: Record<string, string>;

    beforeEach(async () => {
      const rootIds = await seedItemList(workspace.id, ROOT_LIST);
      ids = { ...rootIds, ...(await seedItemList(workspace.id, FOLDER_LIST, rootIds.Ideas)) };
      await seedVisibility(workspace.id, {
        userId: member.id,
        mode: 'except',
        folderIds: [ids.Salaries!],
        threadIds: [ids.Budget!],
      });
    });

    describe('WHEN they put the last item they see before the first one', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await placeItems(memberClient, null, [ids.Ideas], [ids.Ideas, ids.Roadmap]);
      });

      test('THEN the two swap places and the hidden ones stay where they were', async () => {
        expect(response.error).toBeNull();
        await expect(readItemNames(workspace.id)).resolves.toEqual(['Ideas', 'Salaries', 'Budget', 'Roadmap']);
      });
    });

    describe('WHEN they take a thread out of a folder and put it between the items they see', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await placeItems(memberClient, null, [ids.Notes], [ids.Roadmap, ids.Notes, ids.Ideas]);
      });

      test('THEN it follows the item before it and nothing else changes its order', async () => {
        expect(response.error).toBeNull();
        await expect(readItemNames(workspace.id)).resolves.toEqual(['Roadmap', 'Notes', 'Salaries', 'Budget', 'Ideas']);
        await expect(readItemNames(workspace.id, ids.Ideas)).resolves.toEqual(['Links']);
      });
    });

    describe('WHEN they put a thread from the root level first in a folder', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await placeItems(memberClient, ids.Ideas!, [ids.Roadmap], [ids.Roadmap, ids.Notes, ids.Links]);
      });

      test('THEN it opens the folder and the root level keeps its order', async () => {
        expect(response.error).toBeNull();
        await expect(readItemNames(workspace.id, ids.Ideas)).resolves.toEqual(['Roadmap', 'Notes', 'Links']);
        await expect(readItemNames(workspace.id)).resolves.toEqual(['Salaries', 'Budget', 'Ideas']);
      });
    });

    describe('WHEN they swap two items while a third one they do not know about yet stands between them', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        await seedItemList(workspace.id, [{ type: 'thread', name: 'Plans', position: 4 }]);
        const { Goals: goalsId } = await seedItemList(workspace.id, [{ type: 'thread', name: 'Goals', position: 5 }]);
        response = await placeItems(memberClient, null, [goalsId], [ids.Roadmap, goalsId, ids.Ideas]);
      });

      test('THEN the third one stays in its place', async () => {
        expect(response.error).toBeNull();
        await expect(readItemNames(workspace.id)).resolves.toEqual([
          'Roadmap',
          'Salaries',
          'Budget',
          'Goals',
          'Plans',
          'Ideas',
        ]);
      });
    });

    describe('WHEN they name the hidden items as neighbours of the one they move', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await placeItems(
          memberClient,
          null,
          [ids.Ideas],
          [ids.Budget, ids.Salaries, ids.Ideas, ids.Roadmap],
        );
      });

      test('THEN the hidden ones stay where they were', async () => {
        expect(response.error).toBeNull();
        await expect(readItemNames(workspace.id)).resolves.toEqual(['Ideas', 'Salaries', 'Budget', 'Roadmap']);
      });
    });

    describe('WHEN they move the hidden folder and the hidden thread by their ids', () => {
      let responses: IIntegrationResponse[];

      beforeEach(async () => {
        responses = [
          await placeItems(memberClient, null, [ids.Salaries], [ids.Salaries, ids.Roadmap, ids.Ideas]),
          await placeItems(memberClient, ids.Ideas!, [ids.Budget], [ids.Budget, ids.Notes, ids.Links]),
        ];
      });

      test('THEN both are answered as if they did not exist and nothing moves', async () => {
        expect(responses.map((response) => response.error?.code)).toEqual(['P0002', 'P0002']);
        await expect(readItemNames(workspace.id)).resolves.toEqual(ROOT_LIST.map((item) => item.name));
        await expect(readItemNames(workspace.id, ids.Ideas)).resolves.toEqual(FOLDER_LIST.map((item) => item.name));
      });
    });

    describe('WHEN they place a thread into the hidden folder', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await placeItems(memberClient, ids.Salaries!, [ids.Roadmap], [ids.Roadmap]);
      });

      test('THEN it is denied and the thread stays', async () => {
        expect(response.error?.code).toBe('42501');
        await expect(readThread(ids.Roadmap!)).resolves.toMatchObject({ folder_id: null });
      });
    });

    describe('WHEN they and the owner reorder the root level at the same time', () => {
      let responses: IIntegrationResponse[];

      beforeEach(async () => {
        responses = await Promise.all([
          placeItems(memberClient, null, [ids.Ideas], [ids.Ideas, ids.Roadmap]),
          placeItems(ownerClient, null, [ids.Budget], [ids.Budget, ids.Salaries, ids.Roadmap, ids.Ideas]),
        ]);
      });

      test('THEN both go through, one after the other', async () => {
        expect(responses.map((response) => response.error)).toEqual([null, null]);
        expect([
          ['Budget', 'Salaries', 'Roadmap', 'Ideas'],
          ['Budget', 'Salaries', 'Ideas', 'Roadmap'],
        ]).toContainEqual(await readItemNames(workspace.id));
      });
    });
  });

  describe('GIVEN a person who sees two threads of a hidden folder but not the folder', () => {
    let ids: Record<string, string>;

    beforeEach(async () => {
      const rootIds = await seedItemList(workspace.id, ROOT_LIST);
      ids = { ...rootIds, ...(await seedItemList(workspace.id, FOLDER_LIST, rootIds.Salaries)) };
      await seedVisibility(workspace.id, {
        userId: member.id,
        mode: 'only',
        threadIds: [ids.Notes!, ids.Links!],
      });
    });

    describe('WHEN they swap the two inside the folder by its id', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await placeItems(memberClient, ids.Salaries!, [ids.Links], [ids.Links, ids.Notes]);
      });

      test('THEN it is denied and their order stays', async () => {
        expect(response.error?.code).toBe('42501');
        await expect(readItemNames(workspace.id, ids.Salaries)).resolves.toEqual(['Notes', 'Links']);
      });
    });
  });

  describe('GIVEN a person whose sidebar is older than the last changes of the owner', () => {
    let ids: Record<string, string>;

    beforeEach(async () => {
      ids = await seedItemList(workspace.id, ROOT_LIST);
    });

    describe('WHEN they move one thread after the owner has put another one into a folder', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        await placeItems(ownerClient, ids.Salaries!, [ids.Roadmap], [ids.Roadmap]);
        response = await placeItems(
          memberClient,
          null,
          [ids.Budget],
          [ids.Budget, ids.Roadmap, ids.Salaries, ids.Ideas],
        );
      });

      test('THEN only their thread moves and the other one stays in the folder', async () => {
        expect(response.error).toBeNull();
        await expect(readItemNames(workspace.id)).resolves.toEqual(['Budget', 'Salaries', 'Ideas']);
        await expect(readItemNames(workspace.id, ids.Salaries)).resolves.toEqual(['Roadmap']);
      });
    });

    describe('WHEN they move one thread after the owner has deleted another one', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        await ownerClient.from('threads').delete().eq('id', ids.Roadmap!);
        response = await placeItems(
          memberClient,
          null,
          [ids.Budget],
          [ids.Budget, ids.Roadmap, ids.Salaries, ids.Ideas],
        );
      });

      test('THEN their thread moves all the same', async () => {
        expect(response.error).toBeNull();
        await expect(readItemNames(workspace.id)).resolves.toEqual(['Budget', 'Salaries', 'Ideas']);
      });
    });

    describe('WHEN they move the very thread that the owner has deleted', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        await ownerClient.from('threads').delete().eq('id', ids.Budget!);
        response = await placeItems(
          memberClient,
          null,
          [ids.Budget],
          [ids.Budget, ids.Roadmap, ids.Salaries, ids.Ideas],
        );
      });

      test('THEN they are told that it does not exist', async () => {
        expect(response.error?.code).toBe('P0002');
        await expect(readItemNames(workspace.id)).resolves.toEqual(['Roadmap', 'Salaries', 'Ideas']);
      });
    });
  });

  describe('GIVEN a role that sees only one folder and one thread', () => {
    let memberRoleId: string;
    let ids: Record<string, string>;

    beforeEach(async () => {
      memberRoleId = await getRoleId(workspace.id, 'member');
      const rootIds = await seedItemList(workspace.id, ROOT_LIST);
      ids = { ...rootIds, ...(await seedItemList(workspace.id, FOLDER_LIST, rootIds.Ideas)) };
      await seedVisibility(workspace.id, {
        roleId: memberRoleId,
        mode: 'only',
        folderIds: [ids.Ideas!],
        threadIds: [ids.Budget!],
      });
    });

    describe('WHEN a person with it takes a thread out of the folder and puts it first', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await placeItems(memberClient, null, [ids.Notes], [ids.Notes, ids.Budget, ids.Ideas]);
      });

      test('THEN it opens the root level and only this thread joins what the role sees', async () => {
        expect(response.error).toBeNull();
        await expect(readItemNames(workspace.id)).resolves.toEqual(['Notes', 'Roadmap', 'Salaries', 'Budget', 'Ideas']);
        await expect(readVisibilityRule({ roleId: memberRoleId })).resolves.toEqual({
          mode: 'only',
          itemIds: [ids.Ideas!, ids.Budget!, ids.Notes!].sort(),
        });
      });
    });
  });

  describe('GIVEN a root level whose stored places repeat and skip', () => {
    let ids: Record<string, string>;

    beforeEach(async () => {
      ids = await seedItemList(workspace.id, UNEVEN_LIST);
    });

    describe('WHEN a person who does not see two of them puts the last item first', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        await seedVisibility(workspace.id, {
          userId: member.id,
          mode: 'except',
          folderIds: [ids.Salaries!],
          threadIds: [ids.Budget!],
        });
        response = await placeItems(memberClient, null, [ids.Ideas], [ids.Ideas, ids.Roadmap]);
      });

      test('THEN the hidden folder still opens the list', async () => {
        expect(response.error).toBeNull();
        const names = await readItemNames(workspace.id);
        expect(names[0]).toBe('Salaries');
        expect(names.filter((name) => name !== 'Budget')).toEqual(['Salaries', 'Ideas', 'Roadmap']);
      });
    });

    describe('WHEN the owner names every item twice', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        const order = [ids.Salaries, ids.Ideas, ids.Roadmap, ids.Budget];
        response = await placeItems(
          ownerClient,
          null,
          [ids.Ideas],
          order.flatMap((id) => [id, id]),
        );
      });

      test('THEN the first mention counts', async () => {
        expect(response.error).toBeNull();
        await expect(readItemNames(workspace.id)).resolves.toEqual(['Salaries', 'Ideas', 'Roadmap', 'Budget']);
      });
    });

    describe('WHEN the owner puts the last item second', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await placeItems(ownerClient, null, [ids.Ideas], [ids.Salaries, ids.Ideas, ids.Roadmap, ids.Budget]);
      });

      test('THEN the stored order is exactly the one they made', async () => {
        expect(response.error).toBeNull();
        await expect(readItemNames(workspace.id)).resolves.toEqual(['Salaries', 'Ideas', 'Roadmap', 'Budget']);
      });
    });
  });

  describe('GIVEN folders and threads of two workspaces', () => {
    let ids: Record<string, string>;
    let foreignIds: Record<string, string>;

    beforeEach(async () => {
      const foreignWorkspace = await seedWorkspace(owner.id, uniqueLabel('item-order-foreign'));
      const rootIds = await seedItemList(workspace.id, ROOT_LIST);
      ids = {
        ...rootIds,
        ...(await seedItemList(workspace.id, [{ type: 'folder', name: 'Drafts', position: 0 }], rootIds.Ideas)),
      };
      foreignIds = await seedItemList(foreignWorkspace.id, ROOT_LIST);
    });

    describe('WHEN a viewer and a stranger place the items', () => {
      let responses: IIntegrationResponse[];

      beforeEach(async () => {
        responses = await Promise.all(
          [viewerClient, strangerClient].map((client) =>
            placeItems(client, null, [ids.Ideas], [ids.Ideas, ids.Roadmap]),
          ),
        );
      });

      test('THEN both are denied and the order stays', async () => {
        expect(responses.map((response) => response.error?.code)).toEqual(['42501', '42501']);
        await expect(readItemNames(workspace.id)).resolves.toEqual(ROOT_LIST.map((item) => item.name));
      });
    });

    describe('WHEN the owner places a thread of the other workspace, then a thread into its folder', () => {
      let responses: IIntegrationResponse[];

      beforeEach(async () => {
        responses = [
          await placeItems(ownerClient, null, [foreignIds.Roadmap], [foreignIds.Roadmap]),
          await placeItems(ownerClient, foreignIds.Ideas!, [ids.Roadmap], [ids.Roadmap]),
        ];
      });

      test('THEN both are refused and every thread stays in its workspace', async () => {
        expect(responses.map((response) => response.error?.code)).toEqual(['P0002', '22023']);
        await expect(readItemNames(workspace.id)).resolves.toEqual(ROOT_LIST.map((item) => item.name));
        await expect(readThread(foreignIds.Roadmap!)).resolves.toMatchObject({ folder_id: null });
      });
    });

    describe('WHEN the owner places a thread and a folder that holds another folder into a folder', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await placeItems(ownerClient, ids.Salaries!, [ids.Roadmap, ids.Ideas], [ids.Roadmap, ids.Ideas]);
      });

      test('THEN it is refused as a whole', async () => {
        expect(response.error?.code).toBe('22023');
        await expect(readThread(ids.Roadmap!)).resolves.toMatchObject({ folder_id: null });
        await expect(readFolder(ids.Ideas!)).resolves.toMatchObject({ parent_folder_id: null });
      });
    });
  });
});

describe('get_next_item_position', () => {
  describe('GIVEN a root level that ends with items hidden from a person', () => {
    let ids: Record<string, string>;

    beforeEach(async () => {
      ids = await seedItemList(workspace.id, ROOT_LIST);
      await seedVisibility(workspace.id, {
        userId: member.id,
        mode: 'except',
        folderIds: [ids.Salaries!, ids.Ideas!],
        threadIds: [ids.Budget!],
      });
    });

    describe('WHEN they ask for the place of a new item', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await getNextPosition(memberClient, null);
      });

      test('THEN it comes after the hidden ones', () => {
        expect(response).toMatchObject({ error: null, data: ROOT_LIST.length });
      });
    });

    describe('WHEN people without a say in the list ask for it', () => {
      let responses: IIntegrationResponse[];

      beforeEach(async () => {
        await seedItemList(workspace.id, FOLDER_LIST, ids.Salaries);
        responses = await Promise.all([
          getNextPosition(memberClient, ids.Salaries!),
          getNextPosition(viewerClient, null),
          getNextPosition(strangerClient, null),
        ]);
      });

      test('THEN the answer tells nothing about the list', () => {
        expect(responses.map((response) => response.data)).toEqual([0, 0, 0]);
      });
    });
  });

  describe('GIVEN an empty workspace', () => {
    describe('WHEN the owner asks for the place of the first item', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await getNextPosition(ownerClient, null);
      });

      test('THEN it is the first one', () => {
        expect(response).toMatchObject({ error: null, data: 0 });
      });
    });
  });
});
