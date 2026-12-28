import type { Decorator, Meta, StoryObj } from '@storybook/nextjs-vite';
import { useArgs } from 'storybook/preview-api';
import { fn } from 'storybook/test';

import { SectionNav } from '@/components';

import { SETTINGS_GROUPS } from './consts';
import { ARG_CATEGORIES } from '../../consts';

const WithDialogPanel: Decorator = (Story) => (
  <div className="flex h-dvh bg-[color:var(--app-bg)] p-6 compact:p-0">
    <div className="app-panel flex h-96 w-full max-w-md overflow-hidden rounded-2xl border border-[color:var(--border)] compact:h-fit compact:max-w-none compact:flex-col compact:rounded-none compact:border-x-0 compact:border-t-0">
      <Story />
    </div>
  </div>
);

const meta: Meta<typeof SectionNav<string>> = {
  title: 'Components/SectionNav',
  component: SectionNav,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Navigation between the sections of a settings window. On wide screens it is a rail with named groups. On a phone it becomes one row of pills that scrolls sideways, so any number of sections fits, and the open section slides to the middle.',
      },
    },
  },
  args: {
    groups: SETTINGS_GROUPS,
    activeSection: 'profile',
    onSectionChange: fn(),
  },
  argTypes: {
    groups: {
      control: 'object',
      description: 'Named groups with the `id`, `icon`, `label` and optional `tour` anchor of each section.',
      table: { category: ARG_CATEGORIES.CONTENT },
    },
    activeSection: {
      control: 'text',
      description: 'ID of the open section.',
      table: { category: ARG_CATEGORIES.STATE },
    },
    tour: {
      control: 'text',
      description: 'Tour anchor of the whole navigation.',
      table: { category: ARG_CATEGORIES.BEHAVIOR },
    },
    onSectionChange: {
      description: 'Fired with the ID of the pressed section.',
      table: { category: ARG_CATEGORIES.BEHAVIOR },
    },
  },
  decorators: [WithDialogPanel],
};

export default meta;

type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: function Render(args) {
    const [, updateArgs] = useArgs<typeof args>();

    return (
      <SectionNav
        {...args}
        onSectionChange={(activeSection) => {
          args.onSectionChange(activeSection);
          updateArgs({ activeSection });
        }}
      />
    );
  },
};

export const PhoneRow: Story = {
  name: 'Phone row',
  globals: { viewport: { value: 'mobile2' } },
  parameters: {
    docs: {
      description: {
        story:
          'The row of pills on a phone with a section from its middle open. Open it in the canvas view to see it at phone width.',
      },
    },
  },
  args: { activeSection: 'appearance' },
  render: Default.render,
};
