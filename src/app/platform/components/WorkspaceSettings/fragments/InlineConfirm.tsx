'use client';

interface IInlineConfirmProps {
  prompt?: string;
  cancelLabel: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
}

export const InlineConfirm = ({ prompt, cancelLabel, confirmLabel, onCancel, onConfirm }: IInlineConfirmProps) => (
  <div className="flex max-w-full shrink-0 flex-wrap items-center justify-end gap-2 narrow:w-full">
    {prompt && (
      <span role="alert" className="font-grotesk text-xs text-[color:var(--text-muted)]">
        {prompt}
      </span>
    )}
    <div className="flex items-center gap-2">
      <button
        type="button"
        onClick={onCancel}
        className="cursor-pointer rounded-lg border border-[color:var(--border-strong)] px-2.5 py-1 font-grotesk text-xs font-medium text-[color:var(--text-muted)] transition-[color,background-color,scale] duration-150 hover:bg-[color:var(--surface-overlay)] hover:text-[color:var(--text-strong)] focus-visible:ring-2 focus-visible:ring-[color:var(--ring-focus)] focus-visible:outline-none active:scale-95 motion-reduce:transition-none pointer-coarse:min-h-11 pointer-coarse:px-4"
      >
        {cancelLabel}
      </button>
      <button
        type="button"
        onClick={onConfirm}
        className="cursor-pointer rounded-lg bg-[color:var(--status-error)] px-2.5 py-1 font-grotesk text-xs font-medium text-[color:var(--on-status)] transition-[opacity,scale] duration-150 hover:opacity-90 focus-visible:ring-2 focus-visible:ring-[color:var(--ring-focus)] focus-visible:outline-none active:scale-95 motion-reduce:transition-none pointer-coarse:min-h-11 pointer-coarse:px-4"
      >
        {confirmLabel}
      </button>
    </div>
  </div>
);
