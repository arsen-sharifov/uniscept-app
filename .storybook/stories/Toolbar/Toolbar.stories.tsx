import type { Decorator, Meta, StoryObj } from '@storybook/nextjs-vite';
import { useArgs } from 'storybook/preview-api';
import { fn } from 'storybook/test';

import type { IToolGroup } from '@interfaces';

import { ECanvasTool, type IToolbarProps, Toolbar, buildCanvasTools } from '@/components';

import {
  DENSE_DISABLED_TOOL_IDS,
  EXPORT_THREAD_ID,
  EXPORT_THREAD_NAME,
  HISTORY_TOOL_IDS,
  READ_ONLY_DISABLED_TOOL_IDS,
  exportMenuNodes,
  selectedNodes,
} from './consts';
import { ToolbarWithExportMenu, ToolbarWithSheet, ToolbarWithState, type IToolbarWithStateProps } from './fragments';
import { ARG_CATEGORIES } from '../../consts';
import { withCanvasStore } from '../../decorators';

const WithShortWindow: Decorator = (Story) => (
  <div className="flex h-80 justify-end p-3">
    <Story />
  </div>
);

const WithPhoneScreen: Decorator = (Story) => (
  <div className="flex h-screen justify-end narrow:flex-col">
    <Story />
  </div>
);

const meta: Meta<typeof Toolbar> = {
  title: 'Components/Toolbar',
  component: Toolbar,
  parameters: {
    docs: {
      description: {
        component:
          'Vertical tool rail floating clear of the right edge of the canvas: a glass panel on `--surface-glass` over `backdrop-blur-2xl`. Tool icons are grouped into logical clusters, each group after the first opening with a hairline top border. On a phone the tools move to a bar with labelled buttons and a sheet with the rest. `activeTool` is bound to the Controls panel via `useArgs`: clicking a tool updates the live state and fires the `onToolClick` action.',
      },
    },
  },
  args: {
    activeTool: ECanvasTool.Select,
    onToolClick: fn(),
  },
  argTypes: {
    threadId: {
      control: 'text',
      description: 'Active thread identifier. Enables the canvas export action together with threadName.',
      table: { category: ARG_CATEGORIES.CONTENT },
    },
    threadName: {
      control: 'text',
      description: 'Thread name used for downloaded exports.',
      table: { category: ARG_CATEGORIES.CONTENT },
    },
    groups: {
      description:
        'Array of tool groups rendered top-to-bottom. Each group has an `id`, optional `label`, and a `tools` array of `IToolItem` (id, icon, label, description, shortcut, kind, disabled). Every group after the first opens with a hairline top border.',
      table: {
        category: ARG_CATEGORIES.CONTENT,
        type: { summary: 'IToolGroup[]', detail: '{ id: string; label?: string; tools: IToolItem[] }[]' },
      },
    },
    activeTool: {
      control: 'text',
      description: 'ID of the active tool. Bound to the Controls panel.',
      table: { category: ARG_CATEGORIES.BEHAVIOR },
    },
    onToolClick: {
      description: 'Fired when a tool is clicked.',
      table: { category: ARG_CATEGORIES.BEHAVIOR },
    },
  },
};

export default meta;

type Story = StoryObj<typeof Toolbar>;

const renderToolbar = (
  options: Pick<IToolbarWithStateProps, 'buildGroups' | 'mapGroups'> = {},
): NonNullable<Story['render']> =>
  function Render(args) {
    const [{ activeTool }, updateArgs] = useArgs<IToolbarProps>();

    return (
      <ToolbarWithState
        {...args}
        {...options}
        activeTool={activeTool}
        onToolClick={(id) => {
          args.onToolClick?.(id);
          updateArgs({ activeTool: id });
        }}
      />
    );
  };

const disableTools =
  (ids: ReadonlySet<string>) =>
  (groups: IToolGroup[]): IToolGroup[] =>
    groups.map((group) => ({
      ...group,
      tools: group.tools.map((tool) => (ids.has(tool.id) ? { ...tool, disabled: true } : tool)),
    }));

export const Default: Story = {
  render: renderToolbar(),
};

export const SelectActive: Story = {
  args: { activeTool: ECanvasTool.Select },
  render: renderToolbar(),
};

export const ConnectActive: Story = {
  args: { activeTool: ECanvasTool.Connect },
  render: renderToolbar(),
};

export const AddNodeActive: Story = {
  args: { activeTool: ECanvasTool.AddNode },
  render: renderToolbar(),
};

export const ExportMenu: Story = {
  name: 'Export menu',
  parameters: {
    docs: {
      description: {
        story:
          'The export action sits in its own footer group above the help button and only appears while a canvas is open. Its menu opens to the left of the rail, naming what each format is for.',
      },
    },
  },
  args: { threadId: EXPORT_THREAD_ID, threadName: EXPORT_THREAD_NAME },
  decorators: [withCanvasStore({ threadId: EXPORT_THREAD_ID, nodes: exportMenuNodes })],
  render: ToolbarWithExportMenu,
};

export const WithDisabledTools: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Undo and Redo are disabled — matches the production empty-history state. Disabled tools cannot be activated, but the toolbar still renders them.',
      },
    },
  },
  render: renderToolbar({ mapGroups: disableTools(HISTORY_TOOL_IDS) }),
};

export const ReadOnly: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Viewer permissions — every canvas-mutating tool is disabled, matching the production state driven by the permissions store. The tooltip keeps showing the label and shortcut; `IToolItem` carries no reason field.',
      },
    },
  },
  render: renderToolbar({ mapGroups: disableTools(READ_ONLY_DISABLED_TOOL_IDS) }),
};

export const Empty: Story = {
  parameters: {
    docs: {
      description: {
        story: 'No groups passed — the glass rail still renders, holding only the help button in its footer.',
      },
    },
  },
  args: {
    groups: [],
    activeTool: undefined,
  },
  render: renderToolbar(),
};

export const InterleavedGroups: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Custom composition that bypasses `buildCanvasToolGroups`. Tools are regrouped into "primary" (Select, AddNode, Connect) and "secondary" (Valid path, CrossReference, Delete) clusters to demonstrate that any `ECanvasTool` can become the active tool inside an arbitrary group layout.',
      },
    },
  },
  args: { activeTool: ECanvasTool.AddNode },
  render: renderToolbar({
    buildGroups: (t) => {
      const tools = buildCanvasTools(t.platform.canvas.tools);

      return [
        {
          id: 'primary',
          label: t.platform.canvas.tools.groups.build,
          tools: [tools[ECanvasTool.Select], tools[ECanvasTool.AddNode], tools[ECanvasTool.Connect]],
        },
        {
          id: 'secondary',
          label: t.platform.canvas.tools.groups.decide,
          tools: [tools[ECanvasTool.ValidPath], tools[ECanvasTool.CrossReference], tools[ECanvasTool.Delete]],
        },
      ] satisfies IToolGroup[];
    },
  }),
};

export const DenseGroups: Story = {
  parameters: {
    docs: {
      description: {
        story:
          'Full default group set with several tools marked `disabled` (Pan, ZoomOut, Delete, InvalidPath, Undo, Redo). Demonstrates how a densely filled rail distributes inside its fixed full-height frame while the group hairlines hold.',
      },
    },
  },
  render: renderToolbar({ mapGroups: disableTools(DENSE_DISABLED_TOOL_IDS) }),
};

export const MinimalSingleGroup: Story = {
  parameters: {
    docs: {
      description: {
        story: 'A single group with three tools — no hairline is drawn, since only groups after the first carry one.',
      },
    },
  },
  args: { activeTool: ECanvasTool.Select },
  render: renderToolbar({
    buildGroups: (t) => {
      const tools = buildCanvasTools(t.platform.canvas.tools);

      return [
        {
          id: 'navigate',
          label: t.platform.canvas.tools.groups.navigate,
          tools: [tools[ECanvasTool.Select], tools[ECanvasTool.Pan], tools[ECanvasTool.ZoomIn]],
        },
      ] satisfies IToolGroup[];
    },
  }),
};

export const ShortWindow: Story = {
  name: 'Short window',
  parameters: {
    docs: {
      description: {
        story:
          'The full tool set in a window too short to hold it. The tool groups scroll inside the rail with the scrollbar hidden, while the export and help buttons stay pinned at the bottom so their menus are never clipped.',
      },
    },
  },
  args: { threadId: EXPORT_THREAD_ID, threadName: EXPORT_THREAD_NAME },
  decorators: [WithShortWindow, withCanvasStore({ threadId: EXPORT_THREAD_ID, nodes: exportMenuNodes })],
  render: renderToolbar(),
};

export const PhoneBar: Story = {
  name: 'Phone bar',
  globals: { viewport: { value: 'mobile2' } },
  parameters: {
    docs: {
      description: {
        story:
          'On a phone the rail becomes a bar along the bottom edge with five labelled buttons: undo, redo, add, connect and the opener of the tool sheet. Open it in the canvas view to see it at phone width.',
      },
    },
  },
  args: { threadId: EXPORT_THREAD_ID, threadName: EXPORT_THREAD_NAME },
  decorators: [WithPhoneScreen, withCanvasStore({ threadId: EXPORT_THREAD_ID, nodes: exportMenuNodes })],
  render: renderToolbar(),
};

export const PhoneToolSheet: Story = {
  name: 'Phone tool sheet',
  globals: { viewport: { value: 'mobile2' } },
  parameters: {
    docs: {
      description: {
        story:
          'The sheet above the bar holds the tools in the same groups as the rail. A tool alone in its group joins export, shortcuts and guides at the end. Undo and redo stay in the bar.',
      },
    },
  },
  args: { threadId: EXPORT_THREAD_ID, threadName: EXPORT_THREAD_NAME },
  decorators: [WithPhoneScreen, withCanvasStore({ threadId: EXPORT_THREAD_ID, nodes: exportMenuNodes })],
  render: ToolbarWithSheet,
};

export const PhoneLandscape: Story = {
  name: 'Phone landscape',
  globals: { viewport: { value: 'mobile2', isRotated: true } },
  parameters: {
    docs: {
      description: {
        story:
          'On a phone held sideways the same bar stands along the right edge and its sheet opens to the left with eight tools in a row. It shows only on a touch screen, so turn on the touch emulation of the browser.',
      },
    },
  },
  args: { threadId: EXPORT_THREAD_ID, threadName: EXPORT_THREAD_NAME },
  decorators: [WithPhoneScreen, withCanvasStore({ threadId: EXPORT_THREAD_ID, nodes: exportMenuNodes })],
  render: ToolbarWithSheet,
};

export const PhonePickedTool: Story = {
  name: 'Phone picked tool',
  globals: { viewport: { value: 'mobile2' } },
  parameters: {
    docs: {
      description: {
        story:
          'A picked tool is marked in the phone bar and a strip above says what to tap next, with a cross that puts the tool away. The buttons of the bar keep their places.',
      },
    },
  },
  args: { threadId: EXPORT_THREAD_ID, threadName: EXPORT_THREAD_NAME, activeTool: ECanvasTool.Connect },
  decorators: [WithPhoneScreen, withCanvasStore({ threadId: EXPORT_THREAD_ID, nodes: exportMenuNodes })],
  render: renderToolbar(),
};

export const PhoneSelectedNode: Story = {
  name: 'Phone selected node',
  globals: { viewport: { value: 'mobile2' } },
  parameters: {
    docs: {
      description: {
        story:
          'With one node selected a strip above the phone bar holds the actions of that node. The strip scrolls sideways when they do not fit and the cross clears the selection.',
      },
    },
  },
  args: { threadId: EXPORT_THREAD_ID, threadName: EXPORT_THREAD_NAME },
  decorators: [WithPhoneScreen, withCanvasStore({ threadId: EXPORT_THREAD_ID, nodes: selectedNodes })],
  render: renderToolbar(),
};
