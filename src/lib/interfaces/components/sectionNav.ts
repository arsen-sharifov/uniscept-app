import type { LucideIcon } from 'lucide-react';

import type { TTourAnchor } from '@interfaces';

export interface ISectionNavItem<TSection extends string> {
  id: TSection;
  icon: LucideIcon;
  label: string;
  tour?: TTourAnchor;
}

export interface ISectionNavGroup<TSection extends string> {
  label: string;
  items: ISectionNavItem<TSection>[];
}
