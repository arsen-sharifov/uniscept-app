import { fireEvent, render, screen } from '@testing-library/react';
import type { ComponentProps } from 'react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { VISIBILITY_OPTIONS } from '@mocks/visibility';
import { OptionGroup } from '@/app/platform/components/WorkspaceSettings/fragments';

const onSelect = vi.fn();

const renderGroup = (props: Partial<ComponentProps<typeof OptionGroup>> = {}) =>
  render(
    <OptionGroup
      label="Workspace visibility"
      options={VISIBILITY_OPTIONS}
      activeOption="restricted"
      onSelect={onSelect}
      {...props}
    />,
  );

describe('OptionGroup', () => {
  describe('GIVEN two options with the second one chosen', () => {
    beforeEach(() => {
      renderGroup();
    });

    describe('WHEN the group renders', () => {
      test('THEN it is named and each option carries its own explanation', () => {
        expect(screen.getByRole('radiogroup', { name: 'Workspace visibility' })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: /^Open.*Everyone sees everything/ })).not.toBeChecked();
        expect(screen.getByRole('radio', { name: /^Restricted.*Everyone sees what you choose/ })).toBeChecked();
        expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-busy', 'false');
      });

      test('THEN only the explanation of the chosen option is repeated below for narrow screens', () => {
        expect(screen.getAllByText('Everyone sees what you choose.')).toHaveLength(2);
        expect(screen.getAllByText('Everyone sees everything.')).toHaveLength(1);
      });
    });

    describe('WHEN the other option is clicked', () => {
      beforeEach(() => {
        fireEvent.click(screen.getByRole('radio', { name: /^Open/ }));
      });

      test('THEN it is asked for', () => {
        expect(onSelect).toHaveBeenCalledExactlyOnceWith('open');
      });
    });
  });

  describe('GIVEN two options without the explanation below them', () => {
    beforeEach(() => {
      renderGroup({ hasDescription: false });
    });

    describe('WHEN the group renders', () => {
      test('THEN the chosen option is explained only once', () => {
        expect(screen.getAllByText('Everyone sees what you choose.')).toHaveLength(1);
      });
    });
  });

  describe('GIVEN two options whose last change is still on its way', () => {
    beforeEach(() => {
      renderGroup({ isBusy: true });
    });

    describe('WHEN the group renders', () => {
      test('THEN it says that it is busy', () => {
        expect(screen.getByRole('radiogroup')).toHaveAttribute('aria-busy', 'true');
      });
    });
  });
});
