import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { OBJECTION_LABEL } from '@mocks/canvas';
import { TRANSLATIONS } from '@mocks/i18n';
import { EdgeLabel } from '@/components/Canvas/fragments';

vi.mock('@/i18n', () => import('@mocks/i18n'));

describe('EdgeLabel', () => {
  describe('GIVEN the middle point of an objection line', () => {
    beforeEach(() => {
      render(<EdgeLabel edgeId="o1" x={120} y={80} label={OBJECTION_LABEL} />);
    });

    describe('WHEN it renders', () => {
      test('THEN it names the kind in its color, centred on that point and marked for the export', () => {
        const label = screen.getByText(TRANSLATIONS.platform.canvas.edge.objection);

        expect(label).toHaveAttribute('data-export-edge-label', 'o1');
        expect(label).toHaveClass(OBJECTION_LABEL.className);
        expect(label).toHaveStyle({ transform: 'translate(-50%, -50%) translate(120px, 80px)' });
        expect(label.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
      });
    });
  });
});
