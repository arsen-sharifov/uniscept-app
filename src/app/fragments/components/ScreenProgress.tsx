interface IScreenProgressProps {
  labels: string[];
  activeIndex: number;
}

export const ScreenProgress = ({ labels, activeIndex }: IScreenProgressProps) => (
  <div
    aria-hidden
    className="pointer-events-none fixed top-1/2 right-[calc(0.5rem+var(--safe-right))] z-40 hidden -translate-y-1/2 flex-col items-center gap-2 pointer-coarse:flex narrow:flex"
  >
    {labels.map((label, index) => (
      <span
        key={label}
        data-active={index === activeIndex || undefined}
        className="h-1 w-1 rounded-full bg-[color:var(--hero-rail)] transition-[height,background-color] duration-300 data-active:h-4 data-active:bg-[color:var(--hero-accent-text)] motion-reduce:transition-none"
      />
    ))}
  </div>
);
