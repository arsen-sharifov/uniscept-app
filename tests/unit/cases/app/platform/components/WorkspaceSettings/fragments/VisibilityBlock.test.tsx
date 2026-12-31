import { fireEvent, render, screen } from '@testing-library/react';
import { Shield } from 'lucide-react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { VisibilityBlock } from '@/app/platform/components/WorkspaceSettings/fragments';

const onToggle = vi.fn();

const renderBlock = (isOpen: boolean) =>
  render(
    <VisibilityBlock icon={Shield} title="Roles" summary="1 restricted" isOpen={isOpen} onToggle={onToggle}>
      <button type="button">Change</button>
    </VisibilityBlock>,
  );

const header = () => screen.getByRole('button', { name: /^Roles/ });

const content = () => screen.getByRole('button', { name: 'Change' });

describe('VisibilityBlock', () => {
  describe('GIVEN an open block', () => {
    beforeEach(() => {
      renderBlock(true);
    });

    describe('WHEN it renders', () => {
      test('THEN it is named by its title and its content can be reached', () => {
        expect(screen.getByRole('region', { name: 'Roles' })).toContainElement(content());
        expect(header()).toHaveAttribute('aria-expanded', 'true');
        expect(content().closest('[inert]')).not.toBeInTheDocument();
      });
    });

    describe('WHEN its header is clicked', () => {
      beforeEach(() => {
        fireEvent.click(header());
      });

      test('THEN the change is asked for', () => {
        expect(onToggle).toHaveBeenCalledOnce();
      });
    });
  });

  describe('GIVEN a closed block', () => {
    beforeEach(() => {
      renderBlock(false);
    });

    describe('WHEN it renders', () => {
      test('THEN its header sums up the content, which cannot be reached', () => {
        expect(header()).toHaveAttribute('aria-expanded', 'false');
        expect(header()).toHaveTextContent('1 restricted');
        expect(content().closest('[inert]')).toBeInTheDocument();
      });
    });
  });
});
