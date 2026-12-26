'use client';

export const isTypingTarget = (target: EventTarget | null): target is HTMLElement => {
  if (!(target instanceof HTMLElement)) return false;
  if (target.isContentEditable) return true;

  const tag = target.tagName;

  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
};

export const leaveActiveField = (): void => {
  const active = document.activeElement;
  if (isTypingTarget(active)) active.blur();
};
