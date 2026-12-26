'use client';

export const ownsEscape = (target: EventTarget | null): boolean => {
  if (!(target instanceof HTMLElement)) return false;
  if (target.matches('[data-dnd-grip]')) return true;
  if (!(target instanceof HTMLInputElement)) return false;

  return target.value !== '' || target.closest('[role="tree"]') !== null;
};
