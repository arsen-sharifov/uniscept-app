'use client';

interface IRowActionButtonProps {
  label: string;
  rowName: string;
  onClick: () => void;
}

export const RowActionButton = ({ label, rowName, onClick }: IRowActionButtonProps) => (
  <button
    type="button"
    aria-label={`${label}: ${rowName}`}
    onClick={onClick}
    className="cursor-pointer rounded-lg px-2.5 py-1 font-grotesk text-xs font-medium text-[color:var(--text-muted)] transition-[color,background-color,scale] duration-150 hover:bg-[color:var(--surface-overlay)] hover:text-[color:var(--text-strong)] focus-visible:ring-2 focus-visible:ring-[color:var(--ring-focus)] focus-visible:outline-none active:scale-95 motion-reduce:transition-none pointer-coarse:min-h-11 pointer-coarse:px-4 narrow:ring-1 narrow:ring-[color:var(--border)] narrow:ring-inset"
  >
    {label}
  </button>
);
