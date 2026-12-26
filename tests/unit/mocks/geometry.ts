import type { IAnchorRect } from '@interfaces';

export const VIEW = { width: 800, height: 600 };

export const DEFAULT_VIEWPORT = { x: 0, y: 0, zoom: 1 };
export const REMEMBERED_VIEWPORT = { x: 120, y: -40, zoom: 1.5 };
export const MOVED_VIEWPORT = { x: 10, y: 20, zoom: 0.8 };

export const RESIZED_VIEW = { width: 1000, height: 500 };
export const RECENTERED_VIEWPORT = { x: 220, y: -90, zoom: 1.5 };

export const BROWSER_VIEWPORT = { width: 1440, height: 900 };
export const CARD_SIZE = { width: 300, height: 160 };

export const MENU_WIDTH = 224;
export const MENU_HEIGHT = 96;

export const PANEL_WIDTH = 320;
export const PANEL_HEIGHT = 180;
export const GROWN_PANEL_HEIGHT = 360;

export const PHONE_VIEW = { width: 400, height: 800 };
export const KEYBOARD_VIEW = { width: 400, height: 500 };
export const PHONE_CANVAS_RECT = { left: 0, top: 0, width: 400, height: 800 };
export const COVERED_NODE_RECT = { left: 100, top: 450, width: 200, height: 100 };
export const COVERED_NODE_SHIFT = -62;
export const HIDDEN_NODE_PART_PX = 40;
export const COVERED_CONTROLS_RECT = { left: 200, top: 562, width: 100, height: 44 };
export const COVERED_CONTROLS_SHIFT = -118;
export const VISIBLE_NODE_RECT = { left: 100, top: 100, width: 200, height: 100 };
export const TALL_NODE_RECT = { left: 100, top: 20, width: 200, height: 700 };
export const COVERED_CARET_RECT = { left: 120, top: 600, width: 1, height: 20 };
export const COVERED_CARET_SHIFT = -132;
export const TOP_CARD_RECT = { left: 0, top: 0, width: 400, height: 150 };
export const NODE_UNDER_CARD_SHIFT = 62;
export const WIDE_NODE_RECT = { left: 20, top: 200, width: 390, height: 100 };
export const WIDE_NODE_CARET_RECT = { left: 100, top: 240, width: 1, height: 20 };
export const WIDE_NODE_CONTROLS_RECT = { left: 314, top: 312, width: 96, height: 44 };
export const WIDE_NODE_CONTROLS_SHIFT = -22;
export const COVERED_LINE_RECT = { left: 120, top: 640, width: 160, height: 20 };
export const COVERED_LINE_SHIFT = -172;
export const COMMENTS_SHEET_RECT = { left: 0, top: 400, width: 400, height: 400 };
export const NODE_UNDER_SHEET_SHIFT = -162;
export const SMALL_NODE_RECT = { left: 100, top: 100, width: 80, height: 40 };
export const ZOOMED_OUT_VIEWPORT = { x: 0, y: 0, zoom: 0.4 };
export const LAST_FRAME_SHARE = 0.99;
export const READING_VIEWPORT = { x: -150, y: 100, zoom: 1 };
export const READING_VIEWPORT_ABOVE_KEYBOARD = { x: -150, y: -50, zoom: 1 };
export const WIDEST_NODE_ZOOM = 0.752;
export const LEFT_VIEWPORT = { x: 0, y: 0, zoom: 0.5 };
export const LOW_VIEWPORT = { x: 0, y: 300, zoom: 0.5 };
export const LOW_VIEWPORT_WITH_NODE = { x: 0, y: 238, zoom: 0.5 };
export const ENLARGED_VIEWPORT = { x: -100, y: -300, zoom: 1 };
export const BOTTOM_BAR_RECT = { left: 0, top: 740, width: 400, height: 60 };
export const SIDE_BAR_RECT = { left: 344, top: 0, width: 56, height: 800 };

export const FRAME_MS = 16;

export const EDGE_GEOMETRY = { sourceX: 0, sourceY: 0, targetX: 200, targetY: 100 };

export const STEP_CARD_ANCHOR_RECT: IAnchorRect = { top: 120, left: 40, width: 180, height: 32 };
export const PLACEMENT_ANCHOR_RECT: IAnchorRect = { top: 400, left: 700, width: 120, height: 40 };
export const ZOOMED_LAPTOP_VIEWPORT = { width: 683, height: 320 };
export const NARROW_STEP_CARD_SIZE = { width: 340, height: 220 };
export const RIGHT_OF_MIDDLE_ANCHOR_RECT: IAnchorRect = { top: 166, left: 300, width: 102, height: 36 };
export const LEFT_OF_MIDDLE_ANCHOR_RECT: IAnchorRect = { top: 166, left: 280, width: 102, height: 36 };
export const LOW_ANCHOR_RECT: IAnchorRect = { top: 240, left: 250, width: 200, height: 40 };
export const COMPACT_STEP_CARD_SIZE = { width: 287, height: 200 };
export const SCRIM_ANCHOR_RECT: IAnchorRect = { top: 100, left: 200, width: 60, height: 40 };
export const GEOMETRY_ANCHOR_RECT: IAnchorRect = { top: 10, left: 20, width: 30, height: 40 };

export const PHONE_SCREEN = { width: 360, height: 640 };
export const PHONE_STEP_CARD_SIZE = { width: 332, height: 200 };
export const PHONE_HINT_SIZE = { width: 320, height: 200 };
export const PHONE_HELP_RECT: IAnchorRect = { top: 587, left: 308, width: 44, height: 44 };
export const PHONE_TREE_RECT: IAnchorRect = { top: 110, left: 0, width: 304, height: 470 };
export const PHONE_ROW_MENU_RECT: IAnchorRect = { top: 200, left: 110, width: 190, height: 190 };
export const PHONE_MOVE_DIALOG_RECT: IAnchorRect = { top: 150, left: 12, width: 336, height: 340 };
export const PHONE_TOP_ANCHOR_RECT: IAnchorRect = { top: 60, left: 20, width: 320, height: 90 };
export const PHONE_LOW_ANCHOR_RECT: IAnchorRect = { top: 440, left: 20, width: 320, height: 90 };
export const LANDSCAPE_PHONE_SCREEN = { width: 844, height: 390 };
export const LANDSCAPE_STEP_CARD_SIZE = { width: 400, height: 225 };
export const LANDSCAPE_COMMENTS_RECT: IAnchorRect = { top: 169, left: 48, width: 672, height: 221 };
export const PHONE_TOUR_CANVAS_RECT: IAnchorRect = { top: 0, left: 0, width: 360, height: 580 };
export const PHONE_TOP_CARD_RECT: IAnchorRect = { top: 12, left: 12, width: 332, height: 200 };
export const PHONE_NODE_UNDER_CARD_RECT: IAnchorRect = { top: 100, left: 40, width: 180, height: 90 };
export const PHONE_FOCUSED_FIELD_RECT: IAnchorRect = { top: 180, left: 48, width: 234, height: 42 };
export const PHONE_NODE_CLEAR_OF_CARD_RECT: IAnchorRect = { top: 300, left: 40, width: 180, height: 90 };
export const PHONE_NODE_PAST_CANVAS_RECT: IAnchorRect = { top: 540, left: 40, width: 180, height: 90 };
export const NOTCHED_AREA = { x: 40, y: 20, width: 1200, height: 800 };

export const CANVAS_RECT: IAnchorRect = { top: 0, left: 300, width: 1100, height: 760 };
export const CANVAS_NODE_BELOW_VIEW_RECT: IAnchorRect = { top: 700, left: 600, width: 180, height: 90 };
export const CANVAS_NODE_IN_VIEW_RECT: IAnchorRect = { top: 200, left: 600, width: 180, height: 90 };
export const SIDEBAR_ANCHOR_BELOW_WINDOW_RECT: IAnchorRect = { top: 910, left: 24, width: 20, height: 20 };
export const SIDEBAR_ANCHOR_IN_WINDOW_RECT: IAnchorRect = { top: 300, left: 24, width: 20, height: 20 };
export const TOOL_RAIL_RECT: IAnchorRect = { top: 100, left: 900, width: 56, height: 200 };
export const TOOL_BELOW_RAIL_RECT: IAnchorRect = { top: 360, left: 910, width: 36, height: 36 };
export const TOOL_IN_RAIL_RECT: IAnchorRect = { top: 160, left: 910, width: 36, height: 36 };
export const HELP_RECT: IAnchorRect = { top: 820, left: 1380, width: 36, height: 36 };
export const MOVED_RECT: IAnchorRect = { top: 760, left: 1380, width: 36, height: 36 };
export const COVER_RECT: IAnchorRect = { top: 40, left: 150, width: 1240, height: 820 };
export const CREATE_RECT: IAnchorRect = { top: 130, left: 180, width: 90, height: 24 };
export const SWITCHER_RECT: IAnchorRect = { top: 60, left: 10, width: 250, height: 50 };
export const RUN_SWITCHER_RECT: IAnchorRect = { top: 20, left: 16, width: 240, height: 44 };

export const FULL_WIDTH_ANCHOR_RECT: IAnchorRect = { top: 48, left: 0, width: 1024, height: 500 };

export const FULL_HEIGHT_ANCHOR_RECT: IAnchorRect = { top: 48, left: 0, width: 944, height: 720 };
export const SHIFTED_AREA = { x: 20, y: 40, width: 300, height: 400 };
