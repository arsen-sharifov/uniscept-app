import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, test } from 'vitest';

import { WorkspaceBadge } from '@/components/WorkspaceBadge';

describe('WorkspaceBadge', () => {
  describe('GIVEN a workspace with a name', () => {
    beforeEach(() => {
      render(<WorkspaceBadge name="Product Lab" />);
    });

    describe('WHEN it renders', () => {
      test('THEN its initials show and stay out of what is read out', () => {
        expect(screen.getByText('PL')).toHaveAttribute('aria-hidden', 'true');
      });
    });
  });

  describe('GIVEN no workspace', () => {
    let container: HTMLElement;

    beforeEach(() => {
      ({ container } = render(<WorkspaceBadge />));
    });

    describe('WHEN it renders', () => {
      test('THEN an icon takes the place of the initials', () => {
        expect(container.querySelector('svg')).toBeInTheDocument();
        expect(container).toHaveTextContent('');
      });
    });
  });
});
