import { render } from '@testing-library/react';
import { beforeEach, describe, expect, test } from 'vitest';

import {
  EDGE_ARROW_MARKER_ID,
  EDGE_BAR_MARKER_ID,
  EDGE_OBJECTION_STROKE,
  EDGE_STROKE,
} from '@/components/Canvas/consts';
import { EdgeMarkers } from '@/components/Canvas/fragments';
import { ARROW_PATH_D, BAR_PATH_D } from '@/lib/canvas';

const markerPath = (id: string) => document.querySelector(`marker#${id} path`);

describe('EdgeMarkers', () => {
  describe('GIVEN the shared line endings', () => {
    beforeEach(() => {
      render(<EdgeMarkers />);
    });

    describe('WHEN they render', () => {
      test('THEN the arrow takes the line color and the bar takes the objection color', () => {
        expect(markerPath(EDGE_ARROW_MARKER_ID)).toHaveAttribute('d', ARROW_PATH_D);
        expect(markerPath(EDGE_ARROW_MARKER_ID)).toHaveAttribute('fill', EDGE_STROKE);
        expect(markerPath(EDGE_BAR_MARKER_ID)).toHaveAttribute('d', BAR_PATH_D);
        expect(markerPath(EDGE_BAR_MARKER_ID)).toHaveAttribute('fill', EDGE_OBJECTION_STROKE);
      });
    });
  });
});
