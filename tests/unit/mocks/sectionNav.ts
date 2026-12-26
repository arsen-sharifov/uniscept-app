import { Bell, Palette, User } from 'lucide-react';

import type { ISectionNavGroup } from '@interfaces';

export const SECTION_NAV_GROUPS: ISectionNavGroup<'profile' | 'alerts' | 'look'>[] = [
  { label: 'Account', items: [{ id: 'profile', icon: User, label: 'Profile', tour: 'settingsProfileNav' }] },
  {
    label: 'Preferences',
    items: [
      { id: 'alerts', icon: Bell, label: 'Alerts' },
      { id: 'look', icon: Palette, label: 'Look' },
    ],
  },
];
