'use client';

import { Check, X } from 'lucide-react';

import { useTranslations } from '@/i18n';
import { keepEditorFocus, stopPropagation } from '@/lib/utils';

interface IEditorControlsProps {
  onSubmit: () => void;
  onCancel: () => void;
}

export const EditorControls = ({ onSubmit, onCancel }: IEditorControlsProps) => {
  const t = useTranslations();

  return (
    <div
      role="presentation"
      data-export-omit
      data-editor-controls
      onMouseDown={keepEditorFocus}
      onClick={stopPropagation}
      onDoubleClick={stopPropagation}
      className="nodrag nopan nokey absolute top-full right-0 z-10 mt-3 hidden origin-top-right scale-[var(--canvas-touch-scale,1)] gap-2 pointer-coarse:flex"
    >
      <button
        type="button"
        onClick={onCancel}
        aria-label={t.platform.canvas.comments.cancelEdit}
        className="flex h-11 w-11 items-center justify-center rounded-xl border border-[color:var(--border-strong)] bg-[color:var(--surface)] text-[color:var(--text-muted)] shadow-[var(--shadow-card-hover)] focus-visible:ring-2 focus-visible:ring-[color:var(--ring-focus)] focus-visible:outline-none"
      >
        <X aria-hidden className="h-4 w-4" strokeWidth={2.25} />
      </button>
      <button
        type="button"
        onClick={onSubmit}
        aria-label={t.platform.canvas.comments.saveEdit}
        className="flex h-11 w-11 items-center justify-center rounded-xl bg-[color:var(--accent)] text-[color:var(--on-accent)] shadow-[var(--shadow-card-hover)] focus-visible:ring-2 focus-visible:ring-[color:var(--ring-focus)] focus-visible:outline-none"
      >
        <Check aria-hidden className="h-4 w-4" strokeWidth={2.25} />
      </button>
    </div>
  );
};
