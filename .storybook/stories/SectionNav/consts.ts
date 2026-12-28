import { Bell, CreditCard, Palette, PenTool, Shield, User } from 'lucide-react';

import type { ISectionNavGroup } from '@interfaces';

export const SETTINGS_GROUPS: ISectionNavGroup<string>[] = [
  {
    label: 'Account',
    items: [
      { id: 'profile', icon: User, label: 'Profile' },
      { id: 'security', icon: Shield, label: 'Security' },
    ],
  },
  {
    label: 'Preferences',
    items: [
      { id: 'notifications', icon: Bell, label: 'Notifications' },
      { id: 'appearance', icon: Palette, label: 'Appearance' },
      { id: 'editor', icon: PenTool, label: 'Editor' },
    ],
  },
  { label: 'Subscription', items: [{ id: 'plan', icon: CreditCard, label: 'Plan and billing' }] },
];
