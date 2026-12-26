import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { ResolutionBar } from '@/components';

import { answeredNodes } from './consts';
import { WithCanvasStage, withCanvasStore } from '../../decorators';

const meta: Meta<typeof ResolutionBar> = {
  title: 'Components/Canvas/ResolutionBar',
  component: ResolutionBar,
  parameters: {
    docs: {
      description: {
        component:
          'A discussion is resolved while it has an answer. The decision-colored pill stays hidden when there is no answer. The store is mocked so each state previews in isolation.',
      },
    },
  },
  decorators: [WithCanvasStage],
};

export default meta;

type Story = StoryObj<typeof ResolutionBar>;

export const Resolved: Story = {
  parameters: {
    docs: {
      description: {
        story: 'The canvas has an answer, so the “Resolved” pill appears at the top of the canvas.',
      },
    },
  },
  decorators: [withCanvasStore({ nodes: answeredNodes })],
  render: () => (
    <div data-visual-target>
      <ResolutionBar />
    </div>
  ),
};

export const Inline: Story = {
  args: { isInline: true },
  parameters: {
    docs: {
      description: {
        story: 'The compact pill for a header row: it sits in the flow at the end of the row, without a shadow.',
      },
    },
  },
  decorators: [withCanvasStore({ nodes: answeredNodes })],
  render: (args) => (
    <div data-visual-target className="flex w-80 p-3">
      <ResolutionBar {...args} />
    </div>
  ),
};

export const WithoutAnswer: Story = {
  parameters: {
    docs: {
      description: {
        story: 'No answer node yet — the bar is hidden, so nothing renders at the top.',
      },
    },
  },
  decorators: [withCanvasStore({ nodes: [] })],
  render: () => <ResolutionBar />,
};
