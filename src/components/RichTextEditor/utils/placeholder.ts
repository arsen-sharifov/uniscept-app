import { Placeholder } from '@tiptap/extensions';

import type { IEditorPlaceholderBinding } from '@interfaces';

export const createPlaceholderBinding = (initial = ''): IEditorPlaceholderBinding => {
  let text = initial;

  return {
    extension: Placeholder.configure({ placeholder: () => text }),
    bind: (next = '') => {
      text = next;
    },
  };
};
