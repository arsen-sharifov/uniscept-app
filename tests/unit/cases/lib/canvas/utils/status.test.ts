import { describe, expect, test } from 'vitest';

import { canvasNode, questionNode, referenceNode } from '@mocks/canvas';
import { isCanvasNodeData, isReferenceNodeData, isThreadResolved } from '@/lib/canvas';

describe('isCanvasNodeData', () => {
  describe('GIVEN a complete canvas node data object', () => {
    describe('WHEN the shape is checked', () => {
      test('THEN every allowed status passes', () => {
        expect(isCanvasNodeData(canvasNode('n1').data)).toBe(true);
        expect(isCanvasNodeData(canvasNode('n1', { status: 'valid' }).data)).toBe(true);
        expect(isCanvasNodeData(canvasNode('n1', { status: 'invalid' }).data)).toBe(true);
      });
    });
  });

  describe('GIVEN data with an unknown status value', () => {
    describe('WHEN the shape is checked', () => {
      test('THEN it fails', () => {
        expect(isCanvasNodeData({ ...canvasNode('n1').data, status: 'tainted' })).toBe(false);
      });
    });
  });

  describe('GIVEN data without a label', () => {
    describe('WHEN the shape is checked', () => {
      test('THEN it fails', () => {
        expect(isCanvasNodeData({ ...canvasNode('n1').data, label: undefined })).toBe(false);
      });
    });
  });

  describe('GIVEN data with comments that are not an array', () => {
    describe('WHEN the shape is checked', () => {
      test('THEN it fails', () => {
        expect(isCanvasNodeData({ ...canvasNode('n1').data, comments: 'none' })).toBe(false);
      });
    });
  });
});

describe('isReferenceNodeData', () => {
  describe('GIVEN a complete reference node data object', () => {
    describe('WHEN the shape is checked', () => {
      test('THEN it passes', () => {
        expect(isReferenceNodeData(referenceNode('ref').data)).toBe(true);
      });
    });
  });

  describe('GIVEN data with any required field missing', () => {
    describe('WHEN the shape is checked', () => {
      test('THEN each missing field fails the guard', () => {
        const fields = [
          'label',
          'sourceNodeId',
          'sourceNodeLabel',
          'sourceThreadId',
          'sourceThreadName',
          'sourceWorkspaceId',
          'sourceWorkspaceName',
        ] as const;

        fields.forEach((field) => {
          expect(isReferenceNodeData({ ...referenceNode('ref').data, [field]: undefined })).toBe(false);
        });
      });
    });
  });
});

describe('isThreadResolved', () => {
  describe('GIVEN an answer without a verdict', () => {
    describe('WHEN the thread is checked', () => {
      test('THEN it is resolved', () => {
        expect(isThreadResolved([questionNode('q'), canvasNode('answer', { isAnswer: true })])).toBe(true);
      });
    });
  });

  describe('GIVEN a valid answer that nothing leads to', () => {
    describe('WHEN the thread is checked', () => {
      test('THEN it is resolved', () => {
        expect(isThreadResolved([canvasNode('answer', { isAnswer: true, status: 'valid' })])).toBe(true);
      });
    });
  });

  describe('GIVEN an answer next to a node marked invalid', () => {
    describe('WHEN the thread is checked', () => {
      test('THEN the invalid node does not unresolve the thread', () => {
        expect(
          isThreadResolved([canvasNode('bad', { status: 'invalid' }), canvasNode('answer', { isAnswer: true })]),
        ).toBe(true);
      });
    });
  });

  describe('GIVEN a canvas without an answer', () => {
    describe('WHEN the thread is checked', () => {
      test('THEN it is not resolved', () => {
        expect(isThreadResolved([questionNode('q'), canvasNode('a', { status: 'valid' })])).toBe(false);
      });
    });
  });

  describe('GIVEN an answer that was marked invalid', () => {
    describe('WHEN the thread is checked', () => {
      test('THEN it is not resolved', () => {
        expect(isThreadResolved([canvasNode('answer', { isAnswer: true, status: 'invalid' })])).toBe(false);
      });
    });
  });
});
