'use client';

import { type ReactNode, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

import { TOUR_CARD_SELECTOR } from '@constants';
import { useFocusedFieldInView } from '@hooks';
import { useTranslations } from '@/i18n';
import { stopPropagation } from '@/lib/utils';

interface ICommentsSheetProps {
  children: ReactNode;
}

export const CommentsSheet = ({ children }: ICommentsSheetProps) => {
  const t = useTranslations();

  const sheetRef = useRef<HTMLElement>(null);

  const keepFieldVisible = useFocusedFieldInView(sheetRef);

  useEffect(() => {
    if (!document.activeElement?.closest(TOUR_CARD_SELECTOR)) sheetRef.current?.focus({ preventScroll: true });
  }, []);

  return createPortal(
    <div
      role="presentation"
      onClick={stopPropagation}
      onMouseDown={stopPropagation}
      onDoubleClick={stopPropagation}
      onContextMenu={stopPropagation}
      onFocus={keepFieldVisible}
      className="contents"
    >
      <section
        ref={sheetRef}
        tabIndex={-1}
        aria-label={t.platform.canvas.node.commentsHeader}
        data-comments-sheet
        data-tour="canvasCommentsPanel"
        className="comments-sheet nokey fixed z-30 flex animate-rise-up flex-col overflow-hidden rounded-2xl border border-[color:var(--border)] bg-[color:var(--surface)] font-grotesk text-[color:var(--text)] shadow-[var(--shadow-modal)] outline-none motion-reduce:animate-none narrow:rounded-b-none narrow:border-b-0"
      >
        {children}
      </section>
    </div>,
    document.body,
  );
};
