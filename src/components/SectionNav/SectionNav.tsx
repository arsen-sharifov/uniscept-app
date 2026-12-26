'use client';

import { clsx } from 'clsx';

import type { ISectionNavGroup, TTourAnchor } from '@interfaces';

import { SelectionStrip } from '@/components/SelectionStrip';

import { useActiveSectionInView } from './hooks';

interface ISectionNavProps<TSection extends string> {
  groups: ISectionNavGroup<TSection>[];
  activeSection: TSection;
  tour?: TTourAnchor;
  onSectionChange: (section: TSection) => void;
}

export const SectionNav = <TSection extends string>({
  groups,
  activeSection,
  tour,
  onSectionChange,
}: ISectionNavProps<TSection>) => {
  const navRef = useActiveSectionInView(activeSection);

  return (
    <div
      ref={navRef}
      data-tour={tour}
      className="scrollbar-hidden w-[clamp(10.5rem,calc(4.5rem+14vw),13rem)] shrink-0 overflow-y-auto border-r border-[color:var(--border)] bg-[color:var(--surface-overlay)] py-4 transition-[background-color,border-color] duration-200 ease-out motion-reduce:transition-none compact:mr-13 compact:flex compact:w-auto compact:gap-1 compact:overscroll-x-contain compact:border-r-0 compact:bg-transparent compact:scroll-fade-x compact:px-3 compact:py-2"
    >
      {groups.map((group, index) => (
        <div
          key={group.label}
          className={clsx('px-3 py-3 compact:contents', index > 0 && 'border-t border-[color:var(--border)]')}
        >
          <span className="mb-2 block px-3 font-mono-ui text-[10px] font-bold tracking-[0.14em] text-[color:var(--text-label)] uppercase compact:hidden">
            {group.label}
          </span>
          <div className="space-y-0.5 compact:contents">
            {group.items.map((item) => {
              const isActive = activeSection === item.id;

              return (
                <button
                  key={item.id}
                  type="button"
                  data-tour={item.tour}
                  onClick={() => onSectionChange(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={clsx(
                    'group touch-target relative flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-1.5 font-grotesk text-sm transition-colors duration-150 focus-visible:ring-2 focus-visible:ring-[color:var(--ring-focus)] focus-visible:outline-none focus-visible:ring-inset motion-reduce:transition-none pointer-coarse:min-h-11 compact:h-9 compact:min-h-0 compact:w-auto compact:shrink-0 compact:gap-2 compact:rounded-full compact:px-3 compact:text-[13.5px]',
                    isActive
                      ? 'bg-[color:var(--accent-soft)] font-medium text-[color:var(--accent-text)]'
                      : 'text-[color:var(--text-muted)] hover:bg-[color:var(--surface-elevated)] hover:text-[color:var(--text-strong)] active:bg-[color:var(--surface-soft)]',
                  )}
                >
                  {isActive && <SelectionStrip className="compact:hidden" />}
                  <item.icon
                    aria-hidden
                    className={clsx(
                      'h-4 w-4 shrink-0 transition-colors duration-150 motion-reduce:transition-none',
                      isActive
                        ? 'text-[color:var(--accent-text)]'
                        : 'text-[color:var(--text-subtle)] group-hover:text-[color:var(--text-muted)]',
                    )}
                  />
                  <span className="max-w-full truncate">{item.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
};
