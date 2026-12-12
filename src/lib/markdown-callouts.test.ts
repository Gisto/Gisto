import { describe, expect, it } from 'vitest';

import { createMarkdown } from './markdown';
import { markdownCallouts } from './markdown-callouts';

describe('markdownCallouts', () => {
  const md = createMarkdown();
  md.use(markdownCallouts);

  it('renders basic callout with title', () => {
    const html = md.render('> [!note] My title\n> body');
    expect(html).toContain('markdown-alert-note');
    expect(html).toContain('My title');
    expect(html).toContain('body');
  });

  it('maps aliases', () => {
    const html = md.render('> [!tip]\n> hi');
    expect(html).toContain('markdown-alert-tip');
  });

  it('renders collapsible', () => {
    const html = md.render('> [!warning]- Hidden\n> secret');
    expect(html).toContain('<details');
    expect(html).toContain('<summary');
    expect(html).not.toContain(' open');
  });

  it('renders open collapsible', () => {
    const html = md.render('> [!faq]+ Open\n> answer');
    expect(html).toContain('<details');
    expect(html).toContain(' open');
  });
});
