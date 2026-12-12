import { CircleHelp } from 'lucide-react';

import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover.tsx';
import { t } from '@/lib/i18n';
import { cn } from '@/utils';

export const MarkdownHelp = ({ className }: { className?: string }) => (
  <Popover>
    <PopoverTrigger asChild>
      <button
        type="button"
        className={cn('inline-flex items-center gap-1 text-primary hover:text-primary/80', className)}
        aria-label={t('pages.new.markdownHelpTitle')}
      >
        <CircleHelp className="size-3.5" />
        <span>{t('pages.new.markdownSupported')}</span>
      </button>
    </PopoverTrigger>
    <PopoverContent align="start" className="max-h-[70vh] w-[34rem] max-w-[calc(100vw-2rem)] overflow-auto p-3">
      <div className="mb-3 text-sm font-medium text-foreground">{t('pages.new.markdownHelpTitle')}</div>
      <div className="grid gap-2.5 text-xs">
        {[
          { label: 'Text', example: '**bold**  *italic*  ~~strike~~  `inline code`\n[link](https://example.com)  ![alt](image.png)' },
          { label: 'Headings', example: '# Heading 1\n## Heading 2\n### Heading 3' },
          { label: 'Lists', example: '- Item\n  - Nested item\n1. First\n2. Second' },
          { label: 'Tasks', example: '- [ ] Todo\n- [x] Done' },
          { label: 'Quote / HR', example: '> Blockquote\n\n---' },
          { label: 'Table', example: '| Name | Value |\n|------|------:|\n| foo  |     1 |' },
          { label: 'Callouts', example: '> [!note] Title\n> Body text\n\n> [!warning]- Collapsed\n> Hidden\n\n> [!faq]+ Open\n> Visible' },
          { label: 'Types', example: 'note info todo abstract summary tip hint\nimportant success question warning caution\nfailure danger bug example quote' },
          { label: 'Math', example: 'Inline: $E = mc^2$\n\nBlock:\n$$\n\\sum_{i=1}^{n} i\n$$' },
          { label: 'Code', example: '```ts\nconst x = 1;\n```\n\n```mermaid\ngraph TD\n  A --> B\n```' },
        ].map(({ label, example }) => (
          <div key={label} className="grid grid-cols-[4.75rem_minmax(0,1fr)] items-start gap-2">
            <div className="pt-1 text-muted-foreground">{label}</div>
            <code className="block whitespace-pre-wrap break-words rounded bg-muted/60 px-2 py-1.5 font-mono text-[11px] leading-5 text-foreground/90">
              {example}
            </code>
          </div>
        ))}
      </div>
    </PopoverContent>
  </Popover>
);
