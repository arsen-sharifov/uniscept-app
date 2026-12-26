import { type Editor, posToDOMRect } from '@tiptap/core';
import type { PluginKey } from '@tiptap/pm/state';
import type { BubbleMenuProps } from '@tiptap/react/menus';

import type { IToolbarTracker } from '@interfaces';
import { EDITOR_CONTROLS_SELECTOR } from '@constants';

import { EDITOR_CONTROLS_GAP_PX, TOOLBAR_POSITION, TOOLBAR_SCREEN_MARGIN_PX, TOUCH_TOOLBAR_GAP_PX } from '../consts';

export const shouldShowToolbar: NonNullable<BubbleMenuProps['shouldShow']> = ({
  editor,
  element,
  view,
  state,
  from,
  to,
}) => {
  if (!editor.isEditable) return false;
  if (!view.hasFocus() && !element.contains(document.activeElement)) return false;
  if (editor.isActive('link')) return true;

  return !state.selection.empty && state.doc.textBetween(from, to).length > 0;
};

const readSelectionRect = (editor: Editor): DOMRect => {
  const { from, to } = editor.state.selection;

  return posToDOMRect(editor.view, from, to);
};

export const readTouchToolbarGap = (editor: Editor, placement: string): number => {
  const controls = document.querySelector(EDITOR_CONTROLS_SELECTOR)?.getBoundingClientRect();
  if (!controls?.height || !placement.startsWith('bottom')) return TOUCH_TOOLBAR_GAP_PX;

  return Math.max(TOUCH_TOOLBAR_GAP_PX, controls.bottom - readSelectionRect(editor).bottom + EDITOR_CONTROLS_GAP_PX);
};

export const readTouchToolbarRoom = (editor: Editor) => ({
  top: TOUCH_TOOLBAR_GAP_PX + TOOLBAR_SCREEN_MARGIN_PX,
  bottom: readTouchToolbarGap(editor, 'bottom') + TOOLBAR_SCREEN_MARGIN_PX,
  left: TOOLBAR_SCREEN_MARGIN_PX,
  right: TOOLBAR_SCREEN_MARGIN_PX,
});

export const buildTouchToolbarPosition = (editor: Editor): BubbleMenuProps['options'] => ({
  ...TOOLBAR_POSITION,
  placement: 'bottom',
  offset: ({ placement }) => readTouchToolbarGap(editor, placement),
  flip: () => ({ padding: readTouchToolbarRoom(editor) }),
  shift: () => ({ padding: readTouchToolbarRoom(editor), crossAxis: true }),
});

const selectionSignature = (editor: Editor): string => {
  const { x, y, width, height } = readSelectionRect(editor);

  return [x, y, width, height].join(':');
};

export const createToolbarTracker = (pluginKey: PluginKey): IToolbarTracker => {
  let frame = 0;
  let signature = '';

  const follow = (editor: Editor) => {
    if (editor.isDestroyed) return;

    const next = selectionSignature(editor);
    if (next !== signature) editor.view.dispatch(editor.state.tr.setMeta(pluginKey, 'updatePosition'));
    signature = next;
    frame = requestAnimationFrame(() => follow(editor));
  };

  const stop = () => cancelAnimationFrame(frame);

  return {
    start: (editor) => {
      stop();
      signature = selectionSignature(editor);
      frame = requestAnimationFrame(() => follow(editor));
    },
    stop,
  };
};
