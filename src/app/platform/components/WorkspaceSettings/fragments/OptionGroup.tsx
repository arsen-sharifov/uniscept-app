'use client';

import type { ISettingsOption } from '@interfaces';

import { OptionCard } from './OptionCard';

interface IOptionGroupProps<TOption extends string> {
  label: string;
  options: ISettingsOption<TOption>[];
  activeOption: TOption;
  hasDescription?: boolean;
  isBusy?: boolean;
  onSelect: (option: TOption) => void;
}

export const OptionGroup = <TOption extends string>({
  label,
  options,
  activeOption,
  hasDescription = true,
  isBusy = false,
  onSelect,
}: IOptionGroupProps<TOption>) => (
  <div className="@container">
    <div
      role="radiogroup"
      aria-label={label}
      aria-busy={isBusy}
      className="grid grid-cols-2 gap-2 transition-opacity duration-150 aria-busy:opacity-60 aria-busy:delay-150 motion-reduce:transition-none"
    >
      {options.map(({ id, ...option }) => (
        <OptionCard key={id} {...option} isActive={id === activeOption} onSelect={() => onSelect(id)} />
      ))}
    </div>
    {hasDescription && (
      <p aria-hidden className="mt-1.5 font-grotesk text-xs leading-snug text-[color:var(--text-muted)] @lg:hidden">
        {options.find(({ id }) => id === activeOption)?.description}
      </p>
    )}
  </div>
);
