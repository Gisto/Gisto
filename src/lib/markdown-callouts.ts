import type MarkdownIt from 'markdown-it';

const ALIAS: Record<string, string> = {
  note: 'note',
  info: 'note',
  todo: 'note',
  abstract: 'tip',
  summary: 'tip',
  tldr: 'tip',
  tip: 'tip',
  hint: 'tip',
  important: 'important',
  success: 'tip',
  check: 'tip',
  done: 'tip',
  question: 'warning',
  help: 'warning',
  faq: 'warning',
  warning: 'warning',
  attention: 'warning',
  caution: 'caution',
  failure: 'caution',
  fail: 'caution',
  missing: 'caution',
  danger: 'caution',
  error: 'caution',
  bug: 'caution',
  example: 'important',
  quote: 'note',
  cite: 'note',
};

const RE = /^\[!([^\]]+)\]([+-])?\s*(.*)$/;

export function markdownCallouts(md: MarkdownIt): void {
  md.core.ruler.after('block', 'markdown-callouts', (state) => {
    const tokens = state.tokens;

    for (let i = 0; i < tokens.length; i++) {
      if (tokens[i].type !== 'blockquote_open') continue;

      let j = i + 1;
      while (j < tokens.length && tokens[j].type !== 'inline') {
        if (tokens[j].type === 'blockquote_close') {
          j = -1;
          break;
        }
        j++;
      }
      if (j < 0 || j >= tokens.length) continue;

      const inline = tokens[j];
      const lines = (inline.content || '').split('\n');
      const m = RE.exec(lines[0].trim());
      if (!m) continue;

      const raw = m[1].trim().toLowerCase();
      const kind = ALIAS[raw];
      if (!kind) continue;

      const fold = m[2];
      const title = (m[3] || '').trim() || raw.charAt(0).toUpperCase() + raw.slice(1);
      const body = lines.slice(1).join('\n').replace(/^\n+/, '');

      const open = tokens[i];
      open.type = 'markdown_callout_open';
      open.tag = fold ? 'details' : 'div';
      open.attrSet('class', `markdown-alert markdown-alert-${kind}`);
      if (fold === '+') open.attrSet('open', '');

      const titleOpen = new state.Token('markdown_callout_title_open', fold ? 'summary' : 'p', 1);
      titleOpen.attrSet('class', 'markdown-alert-title');
      const titleText = new state.Token('inline', '', 0);
      titleText.content = title;
      titleText.children = [];
      const titleClose = new state.Token('markdown_callout_title_close', fold ? 'summary' : 'p', -1);

      const paraOpen = tokens[j - 1];
      const paraClose = tokens[j + 1];

      if (body) {
        inline.content = body;
        tokens.splice(j - 1, 0, titleOpen, titleText, titleClose);
      } else if (paraOpen?.type === 'paragraph_open' && paraClose?.type === 'paragraph_close') {
        tokens.splice(j - 1, 3, titleOpen, titleText, titleClose);
      } else {
        inline.content = '';
        tokens.splice(j, 0, titleOpen, titleText, titleClose);
      }

      let depth = 1;
      for (let k = i + 1; k < tokens.length; k++) {
        if (tokens[k].type === 'blockquote_open' || tokens[k].type === 'markdown_callout_open') {
          depth++;
        }
        if (tokens[k].type === 'blockquote_close') {
          depth--;
          if (depth === 0) {
            tokens[k].type = 'markdown_callout_close';
            tokens[k].tag = open.tag;
            break;
          }
        }
      }
    }
  });
}
