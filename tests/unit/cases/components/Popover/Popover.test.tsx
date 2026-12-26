import { fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { domRect, rectAt, stubProperty, stubScrollIntoView, stubVisualViewport } from '@mocks/browser';
import { Popover } from '@/components/Popover';
import { POPOVER_VIEWPORT_MARGIN_PX } from '@/components/Popover/consts';

const onOpenChange = vi.fn();
const onNestedOpenChange = vi.fn();

let rerender: (ui: ReactNode) => void;

const withSelfFocusingField = (open: boolean) => (
  <Popover
    open={open}
    onOpenChange={onOpenChange}
    renderTrigger={(trigger) => (
      <button type="button" {...trigger}>
        Workspaces
      </button>
    )}
  >
    <input aria-label="Workspace name" autoFocus />
  </Popover>
);

const aboveTheEnd = (open: boolean) => (
  <Popover
    open={open}
    onOpenChange={onOpenChange}
    placement="top-end"
    renderTrigger={(trigger) => (
      <button type="button" {...trigger}>
        Filters
      </button>
    )}
  >
    <p>Panel</p>
  </Popover>
);

describe('Popover', () => {
  describe('GIVEN a closed popover', () => {
    beforeEach(() => {
      render(
        <Popover
          open={false}
          onOpenChange={onOpenChange}
          renderTrigger={(trigger) => (
            <button type="button" {...trigger}>
              Account
            </button>
          )}
        >
          <p>Panel</p>
        </Popover>,
      );
    });

    describe('WHEN it renders', () => {
      test('THEN the trigger is the only tab stop and announces a collapsed dialog', () => {
        const trigger = screen.getByRole('button', { name: 'Account' });

        expect(screen.getAllByRole('button')).toHaveLength(1);
        expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');
        expect(trigger).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      });
    });

    describe('WHEN the trigger is clicked', () => {
      beforeEach(() => {
        fireEvent.click(screen.getByRole('button', { name: 'Account' }));
      });

      test('THEN it asks to open', () => {
        expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(true);
      });
    });
  });

  describe('GIVEN an open popover', () => {
    beforeEach(() => {
      render(
        <Popover
          open
          onOpenChange={onOpenChange}
          renderTrigger={(trigger) => (
            <button type="button" {...trigger}>
              Account
            </button>
          )}
        >
          <p>Panel</p>
        </Popover>,
      );
    });

    describe('WHEN it renders', () => {
      test('THEN the panel is a focused native dialog anchored below the expanded trigger', () => {
        const dialog = screen.getByRole('dialog');

        expect(dialog.tagName).toBe('DIALOG');
        expect(dialog).toHaveTextContent('Panel');
        expect(dialog).toHaveFocus();
        expect(dialog.style.position).toBe('fixed');
        expect(screen.getByRole('button', { name: 'Account' })).toHaveAttribute('aria-expanded', 'true');
      });

      test('THEN the panel is named after its trigger', () => {
        expect(screen.getByRole('dialog', { name: 'Account' })).toBeInTheDocument();
      });
    });

    describe('WHEN the trigger is clicked', () => {
      beforeEach(() => {
        fireEvent.click(screen.getByRole('button', { name: 'Account' }));
      });

      test('THEN it asks to close', () => {
        expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
      });
    });

    describe('WHEN the trigger is pressed and released like a real click', () => {
      beforeEach(() => {
        const trigger = screen.getByRole('button', { name: 'Account' });
        fireEvent.pointerDown(trigger);
        fireEvent.click(trigger);
      });

      test('THEN it asks to close once, without the press reopening it', () => {
        expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
      });
    });

    describe('WHEN Escape is pressed', () => {
      beforeEach(() => {
        fireEvent.keyDown(window, { key: 'Escape' });
      });

      test('THEN it asks to close and hands focus back to the trigger', () => {
        expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
        expect(screen.getByRole('button', { name: 'Account' })).toHaveFocus();
      });
    });

    describe('WHEN the pointer goes down inside the panel', () => {
      beforeEach(() => {
        fireEvent.pointerDown(screen.getByText('Panel'));
      });

      test('THEN it stays open', () => {
        expect(onOpenChange).not.toHaveBeenCalled();
      });
    });

    describe('WHEN the pointer goes down outside', () => {
      beforeEach(() => {
        fireEvent.pointerDown(document.body);
      });

      test('THEN it asks to close', () => {
        expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
      });
    });
  });

  describe('GIVEN a popover whose content focuses itself on open', () => {
    beforeEach(() => {
      rerender = render(withSelfFocusingField(false)).rerender;
    });

    describe('WHEN it opens', () => {
      beforeEach(() => {
        rerender(withSelfFocusingField(true));
      });

      test('THEN the content keeps its focus instead of the panel taking it', () => {
        expect(screen.getByRole('textbox', { name: 'Workspace name' })).toHaveFocus();
      });
    });
  });

  describe('GIVEN a popover opened above the end of its trigger', () => {
    beforeEach(() => {
      rerender = render(aboveTheEnd(false)).rerender;
      vi.spyOn(screen.getByRole('button', { name: 'Filters' }), 'getBoundingClientRect').mockReturnValue(
        domRect({ top: 500, bottom: 530, left: 300, right: 400, width: 100, height: 30 }),
      );
      vi.spyOn(HTMLDialogElement.prototype, 'offsetWidth', 'get').mockReturnValue(160);
      rerender(aboveTheEnd(true));
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    describe('WHEN it opens', () => {
      test('THEN the panel sits above the trigger with its right edge on the trigger', () => {
        expect(screen.getByRole('dialog').style).toMatchObject({
          bottom: `${window.innerHeight - 500 + 8}px`,
          top: '',
          left: '240px',
        });
      });

      test('THEN the panel may only grow into the room above the trigger', () => {
        expect(screen.getByRole('dialog').style.getPropertyValue('--popover-space')).toBe(
          `${500 - 8 - POPOVER_VIEWPORT_MARGIN_PX}px`,
        );
      });
    });

    describe('WHEN the page scrolls and the trigger moves with it', () => {
      beforeEach(() => {
        vi.mocked(screen.getByRole('button', { name: 'Filters' }).getBoundingClientRect).mockReturnValue(
          domRect({ top: 420, bottom: 450, left: 300, right: 400, width: 100, height: 30 }),
        );
        fireEvent.scroll(window);
      });

      test('THEN the panel follows the trigger', () => {
        expect(screen.getByRole('dialog').style.bottom).toBe(`${window.innerHeight - 420 + 8}px`);
      });

      test('THEN the room for the panel follows the trigger too', () => {
        expect(screen.getByRole('dialog').style.getPropertyValue('--popover-space')).toBe(
          `${420 - 8 - POPOVER_VIEWPORT_MARGIN_PX}px`,
        );
      });
    });

    describe('WHEN the window gets wider', () => {
      beforeEach(() => {
        stubProperty(window, 'innerWidth', window.innerWidth + 200);
        fireEvent(window, new Event('resize'));
      });

      test('THEN it asks to close', () => {
        expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false);
      });
    });

    describe('WHEN only the height of the window changes', () => {
      beforeEach(() => {
        stubProperty(window, 'innerHeight', 700);
        fireEvent(window, new Event('resize'));
      });

      test('THEN it stays open and follows its trigger', () => {
        expect(onOpenChange).not.toHaveBeenCalled();
        expect(screen.getByRole('dialog').style.bottom).toBe(`${700 - 500 + 8}px`);
      });
    });
  });

  describe('GIVEN an open popover with a focused field on a phone', () => {
    let visualViewport: ReturnType<typeof stubVisualViewport>;
    let scrollIntoView: ReturnType<typeof stubScrollIntoView>;

    beforeEach(() => {
      stubProperty(window, 'innerHeight', 800);
      visualViewport = stubVisualViewport();
      scrollIntoView = stubScrollIntoView();
      rerender = render(withSelfFocusingField(false)).rerender;
      vi.spyOn(screen.getByRole('button', { name: 'Workspaces' }), 'getBoundingClientRect').mockReturnValue(
        domRect({ top: 100, bottom: 130, left: 20, right: 220, width: 200, height: 30 }),
      );
      rerender(withSelfFocusingField(true));
    });

    afterEach(() => {
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    });

    describe('WHEN the on-screen keyboard opens', () => {
      beforeEach(() => {
        visualViewport.resize({ height: 500 });
      });

      test('THEN it stays open and only grows down to the keyboard', () => {
        expect(onOpenChange).not.toHaveBeenCalled();
        expect(screen.getByRole('dialog').style.getPropertyValue('--popover-space')).toBe(
          `${500 - 130 - 8 - POPOVER_VIEWPORT_MARGIN_PX}px`,
        );
      });

      test('THEN the focused field is scrolled into view', () => {
        expect(scrollIntoView.mock.contexts).toEqual([screen.getByRole('textbox', { name: 'Workspace name' })]);
      });
    });
  });

  describe('GIVEN a popover opened above a trigger that the keyboard covers', () => {
    beforeEach(() => {
      stubProperty(window, 'innerHeight', 800);
      stubVisualViewport().resize({ height: 500 });
      rerender = render(aboveTheEnd(false)).rerender;
      vi.spyOn(screen.getByRole('button', { name: 'Filters' }), 'getBoundingClientRect').mockReturnValue(
        domRect({ top: 700, bottom: 730, left: 300, right: 400, width: 100, height: 30 }),
      );
    });

    afterEach(() => {
      vi.unstubAllGlobals();
      vi.restoreAllMocks();
    });

    describe('WHEN it opens', () => {
      beforeEach(() => {
        rerender(aboveTheEnd(true));
      });

      test('THEN the panel ends above the keyboard', () => {
        expect(screen.getByRole('dialog').style.bottom).toBe(`${300 + POPOVER_VIEWPORT_MARGIN_PX}px`);
      });
    });
  });

  describe('GIVEN a popover that starts at a trigger near the right edge of the window', () => {
    beforeEach(() => {
      stubProperty(window, 'innerWidth', 360);
      rerender = render(withSelfFocusingField(false)).rerender;
      vi.spyOn(screen.getByRole('button', { name: 'Workspaces' }), 'getBoundingClientRect').mockReturnValue(
        domRect({ top: 100, bottom: 130, left: 300, right: 340, width: 40, height: 30 }),
      );
      vi.spyOn(HTMLDialogElement.prototype, 'offsetWidth', 'get').mockReturnValue(240);
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    describe('WHEN it opens', () => {
      beforeEach(() => {
        rerender(withSelfFocusingField(true));
      });

      test('THEN the panel shifts left to stay inside the window', () => {
        expect(screen.getByRole('dialog').style.left).toBe(`${360 - 240 - POPOVER_VIEWPORT_MARGIN_PX}px`);
      });
    });
  });

  describe('GIVEN a popover opened below a trigger close to the bottom of the window', () => {
    beforeEach(() => {
      rerender = render(withSelfFocusingField(false)).rerender;
      vi.spyOn(screen.getByRole('button', { name: 'Workspaces' }), 'getBoundingClientRect').mockReturnValue(
        domRect({
          top: window.innerHeight - 60,
          bottom: window.innerHeight - 30,
          left: 20,
          right: 220,
          width: 200,
          height: 30,
        }),
      );
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    describe('WHEN it opens', () => {
      beforeEach(() => {
        rerender(withSelfFocusingField(true));
      });

      test('THEN the panel may only grow into the room left below the trigger', () => {
        expect(screen.getByRole('dialog').style.getPropertyValue('--popover-space')).toBe(
          `${30 - 8 - POPOVER_VIEWPORT_MARGIN_PX}px`,
        );
      });
    });
  });

  describe('GIVEN a tall popover opened below a trigger close to the bottom of the window', () => {
    beforeEach(() => {
      rerender = render(withSelfFocusingField(false)).rerender;
      vi.spyOn(screen.getByRole('button', { name: 'Workspaces' }), 'getBoundingClientRect').mockReturnValue(
        rectAt({ top: window.innerHeight - 60, left: 20, width: 200, height: 30 }),
      );
      vi.spyOn(HTMLDialogElement.prototype, 'scrollHeight', 'get').mockReturnValue(180);
    });

    afterEach(() => {
      vi.restoreAllMocks();
    });

    describe('WHEN it opens', () => {
      beforeEach(() => {
        rerender(withSelfFocusingField(true));
      });

      test('THEN the panel opens above the trigger, where it fits', () => {
        expect(screen.getByRole('dialog').style.top).toBe('');
        expect(screen.getByRole('dialog').style.bottom).toBe(`${60 + 8}px`);
      });
    });
  });

  describe('GIVEN a popover opened from inside another popover', () => {
    beforeEach(() => {
      render(
        <Popover
          open
          onOpenChange={onOpenChange}
          renderTrigger={(trigger) => (
            <button type="button" {...trigger}>
              Workspaces
            </button>
          )}
        >
          <Popover
            open
            onOpenChange={onNestedOpenChange}
            renderTrigger={(trigger) => (
              <button type="button" {...trigger}>
                Actions
              </button>
            )}
          >
            <p>Rename</p>
          </Popover>
        </Popover>,
      );
    });

    describe('WHEN Escape is pressed', () => {
      beforeEach(() => {
        fireEvent.keyDown(window, { key: 'Escape' });
      });

      test('THEN only the inner one asks to close', () => {
        expect(onNestedOpenChange).toHaveBeenCalledExactlyOnceWith(false);
        expect(onOpenChange).not.toHaveBeenCalled();
      });
    });

    describe('WHEN the pointer goes down inside the inner one', () => {
      beforeEach(() => {
        fireEvent.pointerDown(screen.getByText('Rename'));
      });

      test('THEN both stay open', () => {
        expect(onNestedOpenChange).not.toHaveBeenCalled();
        expect(onOpenChange).not.toHaveBeenCalled();
      });
    });
  });
});
