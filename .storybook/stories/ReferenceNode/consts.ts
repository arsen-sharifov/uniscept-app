import type { IRichTextDocument, TReferenceNode } from '@interfaces';

import { createReferenceNode, withSourceRichLabel } from '../../utils';

const SB_REF_ID = 'sb-ref-1';

export const defaultReference: TReferenceNode = createReferenceNode(
  SB_REF_ID,
  'Provenance keeps reasoning auditable over time.',
  'Governance model',
  'Research',
);

export const selectedReference: TReferenceNode = createReferenceNode(
  SB_REF_ID,
  'Selected reference card — the active border ring is on.',
  'Governance model',
  'Research',
  true,
);

export const emptySourceReference: TReferenceNode = createReferenceNode(SB_REF_ID, '', 'Governance model', 'Research');

const FORMATTED_SOURCE_DOCUMENT: IRichTextDocument = {
  type: 'doc',
  content: [
    {
      type: 'paragraph',
      content: [
        { type: 'text', text: 'Provenance', marks: [{ type: 'bold' }] },
        { type: 'text', text: ' keeps reasoning auditable:' },
      ],
    },
    {
      type: 'bulletList',
      content: [
        {
          type: 'listItem',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: 'who added the claim' }] }],
        },
        {
          type: 'listItem',
          content: [
            {
              type: 'paragraph',
              content: [
                { type: 'text', text: 'where it ' },
                { type: 'text', text: 'comes from', marks: [{ type: 'italic' }] },
              ],
            },
          ],
        },
      ],
    },
  ],
};

export const formattedReference: TReferenceNode = withSourceRichLabel(defaultReference, FORMATTED_SOURCE_DOCUMENT);

export const longLabelReference: TReferenceNode = createReferenceNode(
  SB_REF_ID,
  'A deliberately long source text that wraps onto many lines, so the card reads like an ordinary node instead of a single cut line. It keeps going past the collapse threshold: after ten lines the rest is folded away and the "Show more" toggle appears beneath the text. Everyone who can open the canvas reads the same text here, so nobody has to leave for the source canvas to follow the argument, and the person who placed the reference does not have to repeat it in a node of their own.',
  'Governance model',
  'Research',
);

export const noAccessReference: TReferenceNode = {
  ...defaultReference,
  data: {
    ...defaultReference.data,
    sourceThreadId: '',
    sourceThreadName: '',
    sourceWorkspaceId: '',
    sourceWorkspaceName: '',
  },
};

export const longPathReference: TReferenceNode = createReferenceNode(
  SB_REF_ID,
  'Voting thresholds should scale with the size of the canvas membership and respond to historical churn.',
  'Long deliberation thread on quorum, voting thresholds and qualified majorities',
  'Strategy & long-horizon planning workspace',
);
