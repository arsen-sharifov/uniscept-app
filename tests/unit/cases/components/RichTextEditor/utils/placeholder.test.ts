import type { Editor } from '@tiptap/core';
import { beforeEach, describe, expect, test } from 'vitest';

import type { IEditorPlaceholderBinding } from '@interfaces';

import { EDITOR_PLACEHOLDER, SWITCHED_EDITOR_PLACEHOLDER, mountTestEditor, stubEditorLayout } from '@mocks/richText';
import { createPlaceholderBinding } from '@/components/RichTextEditor/utils';

let binding: IEditorPlaceholderBinding;
let editor: Editor;

const emptyLine = () => editor.view.dom.querySelector('p');

beforeEach(() => {
  stubEditorLayout();
});

describe('createPlaceholderBinding', () => {
  describe('GIVEN an empty editor whose binding starts with a placeholder', () => {
    beforeEach(() => {
      binding = createPlaceholderBinding(EDITOR_PLACEHOLDER);
      editor = mountTestEditor('', { placeholder: binding.extension });
    });

    describe('WHEN it renders', () => {
      test('THEN the empty line prompts with that placeholder', () => {
        expect(emptyLine()).toHaveAttribute('data-placeholder', EDITOR_PLACEHOLDER);
      });
    });

    describe('WHEN another placeholder is bound and the view is refreshed', () => {
      beforeEach(() => {
        binding.bind(SWITCHED_EDITOR_PLACEHOLDER);
        editor.view.updateState(editor.state);
      });

      test('THEN the empty line prompts with the new placeholder', () => {
        expect(emptyLine()).toHaveAttribute('data-placeholder', SWITCHED_EDITOR_PLACEHOLDER);
      });
    });

    describe('WHEN the placeholder is unbound and the view is refreshed', () => {
      beforeEach(() => {
        binding.bind();
        editor.view.updateState(editor.state);
      });

      test('THEN the empty line prompts with nothing', () => {
        expect(emptyLine()).toHaveAttribute('data-placeholder', '');
      });
    });
  });

  describe('GIVEN an empty editor whose binding starts without a placeholder', () => {
    beforeEach(() => {
      binding = createPlaceholderBinding();
      editor = mountTestEditor('', { placeholder: binding.extension });
    });

    describe('WHEN it renders', () => {
      test('THEN the empty line prompts with nothing', () => {
        expect(emptyLine()).toHaveAttribute('data-placeholder', '');
      });
    });
  });
});
