import { randomUUID } from 'node:crypto';

import type { SupabaseClient } from '@supabase/supabase-js';
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest';

import type {
  IIntegrationAccount,
  IIntegrationEdgeKindRow,
  IIntegrationResponse,
  IIntegrationThread,
  IIntegrationWorkspace,
} from '../../interfaces';
import {
  deleteAccounts,
  getUserClient,
  readEdgeKind,
  seedAccount,
  seedMember,
  seedNode,
  seedThread,
  seedWorkspace,
  uniqueLabel,
} from '../../utils';

let owner: IIntegrationAccount;
let author: IIntegrationAccount;
let viewer: IIntegrationAccount;
let authorClient: SupabaseClient;
let viewerClient: SupabaseClient;
let workspace: IIntegrationWorkspace;
let thread: IIntegrationThread;

const insertEdge = (
  client: SupabaseClient,
  source: string,
  target: string,
  kind: string,
  id = randomUUID(),
  createdBy = author.id,
) =>
  client.from('canvas_edges').insert({
    id,
    thread_id: thread.id,
    source_node_id: source,
    target_node_id: target,
    source_handle: 'bottom',
    target_handle: 'top',
    created_by: createdBy,
    kind,
  });

beforeAll(async () => {
  [owner, author, viewer] = await Promise.all([seedAccount('owner'), seedAccount('author'), seedAccount('viewer')]);
  workspace = await seedWorkspace(owner.id, uniqueLabel('edge-kinds'));
  await Promise.all([seedMember(workspace.id, author.id, 'member'), seedMember(workspace.id, viewer.id, 'viewer')]);
  thread = await seedThread(workspace.id, owner.id);
  [authorClient, viewerClient] = await Promise.all([getUserClient(author), getUserClient(viewer)]);
});

afterAll(async () => {
  await deleteAccounts(viewer, author, owner);
});

describe('canvas edge kinds', () => {
  let claimId: string;
  let objectionId: string;

  beforeEach(async () => {
    [claimId, objectionId] = await Promise.all([
      seedNode(thread.id, author.id, { label: 'Claim' }),
      seedNode(thread.id, author.id, { label: 'Objection' }),
    ]);
  });

  describe('GIVEN a claim and a node that speaks against it', () => {
    describe('WHEN the author draws an objection between them', () => {
      let response: IIntegrationResponse;
      let stored: IIntegrationEdgeKindRow | null;

      beforeEach(async () => {
        const id = randomUUID();
        response = await insertEdge(authorClient, objectionId, claimId, 'objection', id);
        stored = await readEdgeKind(id);
      });

      test('THEN the line is stored as an objection', () => {
        expect(response.error).toBeNull();
        expect(stored).toEqual({ kind: 'objection' });
      });
    });

    describe('WHEN an ordinary line and an objection join the same two nodes', () => {
      let responses: IIntegrationResponse[];

      beforeEach(async () => {
        responses = [
          await insertEdge(authorClient, objectionId, claimId, 'ordinary'),
          await insertEdge(authorClient, objectionId, claimId, 'objection'),
        ];
      });

      test('THEN both lines are kept', () => {
        expect(responses.map((response) => response.error)).toEqual([null, null]);
      });
    });

    describe('WHEN the same objection is drawn twice', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        await insertEdge(authorClient, objectionId, claimId, 'objection');
        response = await insertEdge(authorClient, objectionId, claimId, 'objection');
      });

      test('THEN the second one is refused', () => {
        expect(response.error?.code).toBe('23505');
      });
    });

    describe('WHEN the author tries to turn a drawn objection into an ordinary line', () => {
      let stored: IIntegrationEdgeKindRow | null;

      beforeEach(async () => {
        const id = randomUUID();
        await insertEdge(authorClient, objectionId, claimId, 'objection', id);
        await authorClient.from('canvas_edges').update({ kind: 'ordinary' }).eq('id', id);
        stored = await readEdgeKind(id);
      });

      test('THEN the line keeps its kind', () => {
        expect(stored).toEqual({ kind: 'objection' });
      });
    });

    describe('WHEN a viewer draws an objection between them', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await insertEdge(viewerClient, objectionId, claimId, 'objection', randomUUID(), viewer.id);
      });

      test('THEN it is refused', () => {
        expect(response.error?.code).toBe('42501');
      });
    });

    describe('WHEN a line of an unknown kind is drawn', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await insertEdge(authorClient, objectionId, claimId, 'rebuttal');
      });

      test('THEN it is refused', () => {
        expect(response.error?.code).toBe('23514');
      });
    });
  });

  describe('GIVEN the question of the thread', () => {
    describe('WHEN the author draws an objection to the question', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await insertEdge(authorClient, objectionId, thread.questionNodeId, 'objection');
      });

      test('THEN the question cannot be objected to', () => {
        expect(response.error?.code).toBe('42501');
      });
    });

    describe('WHEN the author lets the question object to a claim', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await insertEdge(authorClient, thread.questionNodeId, claimId, 'objection');
      });

      test('THEN the question cannot object', () => {
        expect(response.error?.code).toBe('42501');
      });
    });

    describe('WHEN the author draws an ordinary line from the question', () => {
      let response: IIntegrationResponse;

      beforeEach(async () => {
        response = await insertEdge(authorClient, thread.questionNodeId, claimId, 'ordinary');
      });

      test('THEN the line is accepted', () => {
        expect(response.error).toBeNull();
      });
    });
  });
});
