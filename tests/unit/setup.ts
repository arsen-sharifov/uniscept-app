import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

const storageStore = new Map<string, string>();

Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    get length() {
      return storageStore.size;
    },
    clear: () => storageStore.clear(),
    getItem: (key: string) => storageStore.get(key) ?? null,
    key: (index: number) => [...storageStore.keys()][index] ?? null,
    removeItem: (key: string) => {
      storageStore.delete(key);
    },
    setItem: (key: string, value: string) => {
      storageStore.set(key, String(value));
    },
  },
});

Object.defineProperty(globalThis, 'matchMedia', {
  configurable: true,
  writable: true,
  value: (media: string) => Object.assign(new EventTarget(), { media, matches: false }),
});

if (typeof Element !== 'undefined') {
  Object.defineProperty(Element.prototype, 'scrollIntoView', {
    configurable: true,
    writable: true,
    value: () => undefined,
  });
}

afterEach(cleanup);
