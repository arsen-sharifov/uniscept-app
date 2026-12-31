import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { TRANSLATIONS } from '@mocks/i18n';
import { FORMATTED_DOCUMENT, FORMATTED_TEXT } from '@mocks/richText';
import { NodeText } from '@/components/Canvas/fragments';

vi.mock('@/i18n', () => import('@mocks/i18n'));

const labelRef = vi.fn();

describe('NodeText', () => {
  describe('GIVEN the plain text of a node', () => {
    describe('WHEN it renders folded', () => {
      beforeEach(() => {
        render(<NodeText ref={labelRef} label="A long idea" isFolded />);
      });

      test('THEN it is cut after ten lines and can be measured', () => {
        expect(screen.getByText('A long idea')).toHaveClass('line-clamp-10', 'text-[color:var(--text-strong)]');
        expect(labelRef).toHaveBeenCalledExactlyOnceWith(screen.getByText('A long idea'));
      });
    });

    describe('WHEN it renders unfolded', () => {
      beforeEach(() => {
        render(<NodeText ref={labelRef} label="A long idea" isFolded={false} />);
      });

      test('THEN it shows whole', () => {
        expect(screen.getByText('A long idea')).not.toHaveClass('line-clamp-10');
      });
    });
  });

  describe('GIVEN a formatted text', () => {
    describe('WHEN it renders', () => {
      beforeEach(() => {
        render(<NodeText ref={labelRef} label={FORMATTED_TEXT} richLabel={FORMATTED_DOCUMENT} isFolded />);
      });

      test('THEN the formatting stays', () => {
        expect(screen.getByText('now').tagName).toBe('STRONG');
      });
    });
  });

  describe('GIVEN a node without a text', () => {
    describe('WHEN it renders folded', () => {
      beforeEach(() => {
        render(<NodeText ref={labelRef} label=" " isFolded />);
      });

      test('THEN a muted placeholder stands in for it, without a cut', () => {
        expect(screen.getByText(TRANSLATIONS.platform.canvas.node.placeholder)).toHaveClass(
          'text-[color:var(--text-subtle)]',
        );
        expect(screen.getByText(TRANSLATIONS.platform.canvas.node.placeholder)).not.toHaveClass('line-clamp-10');
      });
    });
  });
});
