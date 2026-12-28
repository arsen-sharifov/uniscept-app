import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, test, vi } from 'vitest';

import { useEscapeKey } from '@hooks';

const onEscape = vi.fn();
const stopEscape = vi.fn((event: KeyboardEvent) => event.stopPropagation());

describe('useEscapeKey', () => {
  describe('GIVEN an enabled escape listener', () => {
    beforeEach(() => {
      renderHook(() => useEscapeKey(onEscape));
    });

    describe('WHEN Escape is pressed', () => {
      beforeEach(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      });

      test('THEN the callback fires with the event', () => {
        expect(onEscape).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ key: 'Escape' }));
      });
    });

    describe('WHEN another key is pressed', () => {
      beforeEach(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
      });

      test('THEN the callback stays silent', () => {
        expect(onEscape).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN a disabled escape listener', () => {
    beforeEach(() => {
      renderHook(() => useEscapeKey(onEscape, false));
    });

    describe('WHEN Escape is pressed', () => {
      beforeEach(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      });

      test('THEN the callback stays silent', () => {
        expect(onEscape).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN a listener that hears Escape before the others', () => {
    beforeEach(() => {
      renderHook(() => useEscapeKey(onEscape));
      renderHook(() => useEscapeKey(stopEscape, true, true));
    });

    describe('WHEN it keeps Escape to itself', () => {
      beforeEach(() => {
        document.body.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      });

      test('THEN the listener added earlier stays silent', () => {
        expect(stopEscape).toHaveBeenCalledOnce();
        expect(onEscape).not.toHaveBeenCalled();
      });
    });
  });

  describe('GIVEN an unmounted hook', () => {
    beforeEach(() => {
      renderHook(() => useEscapeKey(onEscape)).unmount();
    });

    describe('WHEN Escape is pressed', () => {
      beforeEach(() => {
        window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
      });

      test('THEN the callback stays silent', () => {
        expect(onEscape).not.toHaveBeenCalled();
      });
    });
  });
});
