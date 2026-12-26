import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { TRANSLATIONS } from '@mocks/i18n';
import { SheetChrome } from '@/app/platform/components/SheetChrome';

vi.mock('@/i18n', () => import('@mocks/i18n'));

const onOpenSidebar = vi.fn();
const onBlur = vi.fn();

const menuButton = () => screen.queryByRole('button', { name: TRANSLATIONS.platform.sidebar.openMenu });

describe('SheetChrome', () => {
  describe('GIVEN an open thread of a workspace', () => {
    beforeEach(() => {
      render(<SheetChrome workspaceName="Product Lab" threadName="Why do users churn?" />);
    });

    describe('WHEN it renders', () => {
      test('THEN the brand, the workspace and the thread read as one trail', () => {
        expect(document.body).toHaveTextContent(/^uniscept·PLProduct Lab·Why do users churn\?$/);
      });

      test('THEN the initials that stand for the workspace on a phone are not read out', () => {
        expect(screen.getByText('PL')).toHaveAttribute('aria-hidden', 'true');
      });
    });
  });

  describe('GIVEN an open thread with a status', () => {
    beforeEach(() => {
      render(<SheetChrome threadName="Why do users churn?" status={<span>Resolved</span>} />);
    });

    describe('WHEN it renders', () => {
      test('THEN the status closes the row', () => {
        expect(document.body).toHaveTextContent(/Why do users churn\?Resolved$/);
      });
    });
  });

  describe('GIVEN neither a workspace nor a thread', () => {
    beforeEach(() => {
      render(<SheetChrome />);
    });

    describe('WHEN it renders', () => {
      test('THEN only the brand shows without separators', () => {
        expect(document.body).toHaveTextContent(/^uniscept$/);
      });

      test('THEN there is no button for a sidebar that is always on screen', () => {
        expect(menuButton()).not.toBeInTheDocument();
      });
    });
  });

  describe('GIVEN a sidebar kept behind a menu button', () => {
    beforeEach(() => {
      render(<SheetChrome sidebarId="sidebar" isSidebarOpen={false} onOpenSidebar={onOpenSidebar} />);
    });

    describe('WHEN it renders', () => {
      test('THEN the button names the closed sidebar it controls', () => {
        expect(menuButton()).toHaveAttribute('aria-expanded', 'false');
        expect(menuButton()).toHaveAttribute('aria-controls', 'sidebar');
      });
    });

    describe('WHEN the button is pressed', () => {
      beforeEach(() => {
        fireEvent.click(menuButton()!);
      });

      test('THEN the sidebar is asked to open', () => {
        expect(onOpenSidebar).toHaveBeenCalledOnce();
      });

      test('THEN the button holds the focus even where a tap does not move it', () => {
        expect(menuButton()).toHaveFocus();
      });
    });

    describe('WHEN the button is pressed while text is being edited', () => {
      let field: HTMLInputElement;

      beforeEach(() => {
        field = document.createElement('input');
        field.addEventListener('blur', onBlur);
        document.body.append(field);
        field.focus();
        fireEvent.click(menuButton()!);
      });

      afterEach(() => {
        field.remove();
      });

      test('THEN the field is left before the sidebar opens, so its text is saved', () => {
        expect(onBlur).toHaveBeenCalledBefore(onOpenSidebar);
      });
    });
  });
});
