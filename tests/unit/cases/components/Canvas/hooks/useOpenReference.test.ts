import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { REFERENCE_TARGET_URL, hiddenReferenceNode, referenceNode } from '@mocks/canvas';
import { event } from '@mocks/events';
import { TRANSLATIONS } from '@mocks/i18n';
import { router } from '@mocks/navigation';
import { useOpenReference } from '@/components/Canvas/hooks';

vi.mock('@/i18n', () => import('@mocks/i18n'));
vi.mock('@/lib/events', () => import('@mocks/events'));
vi.mock('next/navigation', () => import('@mocks/navigation'));

let openReference: ReturnType<typeof useOpenReference>;

beforeEach(() => {
  openReference = renderHook(() => useOpenReference()).result.current;
});

describe('useOpenReference', () => {
  describe('GIVEN a reference to a node in a thread the member can see', () => {
    describe('WHEN it is opened', () => {
      beforeEach(() => {
        openReference(referenceNode('ref').data);
      });

      test('THEN the node opens in its thread without a message', () => {
        expect(router.push).toHaveBeenCalledExactlyOnceWith(REFERENCE_TARGET_URL);
        expect(event.info).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN a reference to a node in a thread the member cannot see', () => {
    describe('WHEN it is opened', () => {
      beforeEach(() => {
        openReference(hiddenReferenceNode('ref').data);
      });

      test('THEN a message says that there is no access and nothing opens', () => {
        expect(event.info).toHaveBeenCalledExactlyOnceWith(TRANSLATIONS.platform.canvas.reference.noAccess);
        expect(router.push).not.toHaveBeenCalled();
      });
    });
  });
});
