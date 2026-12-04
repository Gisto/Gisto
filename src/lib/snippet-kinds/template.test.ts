import { fillTemplate, findTemplateFile, parsePlaceholders, TEMPLATE_FILENAME } from './index.ts';

import { SnippetFileType } from '@/types/snippet.ts';

describe('parsePlaceholders', () => {
  it('returns unique names in first-seen order and trims spaces', () => {
    expect(
      parsePlaceholders('Hi {{ name }}, meet {{role}}. Again {{name}} and {{  role  }}')
    ).toEqual(['name', 'role']);
  });

  it('ignores empty and malformed braces', () => {
    expect(parsePlaceholders('{{}} {{ }} {{outer {{inner}} }')).toEqual(['inner']);
    expect(parsePlaceholders('no placeholders here')).toEqual([]);
  });
});

describe('fillTemplate', () => {
  it('replaces filled placeholders and keeps empty ones visible', () => {
    const output = fillTemplate('Write a {{tone}} email about {{topic}}.', {
      tone: 'friendly',
      topic: '',
    });

    expect(output).toBe('Write a friendly email about {{topic}}.');
  });

  it('leaves previews untouched when no values are given', () => {
    expect(fillTemplate('{{a}} {{b}}', {})).toBe('{{a}} {{b}}');
  });
});

describe('findTemplateFile', () => {
  it('finds the registered template data file', () => {
    const files = {
      [TEMPLATE_FILENAME]: {
        filename: TEMPLATE_FILENAME,
        content: 'Hi {{name}}',
      } as SnippetFileType,
    };

    expect(findTemplateFile(files)?.content).toBe('Hi {{name}}');
  });
});
