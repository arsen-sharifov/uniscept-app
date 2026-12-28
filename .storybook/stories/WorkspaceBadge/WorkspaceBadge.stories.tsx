import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { WorkspaceBadge } from '@/components';

import { ARG_CATEGORIES } from '../../consts';
import { WithPad } from '../../decorators';

const meta: Meta<typeof WorkspaceBadge> = {
  title: 'Components/WorkspaceBadge',
  component: WorkspaceBadge,
  parameters: {
    docs: {
      description: {
        component:
          'Small square with the initials of a workspace. It marks the workspace in the switcher and stands for its name in the header of a phone. It is hidden from screen readers, so the full name always goes next to it.',
      },
    },
  },
  args: { name: 'Product Lab' },
  argTypes: {
    name: {
      control: 'text',
      description: 'Workspace name. Without it an icon takes the place of the initials.',
      table: { category: ARG_CATEGORIES.CONTENT },
    },
    className: {
      control: 'text',
      description: 'Extra classes, such as a screen size at which the badge shows.',
      table: { category: ARG_CATEGORIES.APPEARANCE },
    },
  },
  decorators: [WithPad],
  render: (args) => (
    <div data-visual-target>
      <WorkspaceBadge {...args} />
    </div>
  ),
};

export default meta;

type Story = StoryObj<typeof WorkspaceBadge>;

export const Default: Story = {};

export const OneWord: Story = {
  args: { name: 'Research' },
};

export const WithoutWorkspace: Story = {
  args: { name: undefined },
};
