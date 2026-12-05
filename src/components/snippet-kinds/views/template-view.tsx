import { Copy } from 'lucide-react';

import { Button } from '@/components/ui/button.tsx';
import { Input } from '@/components/ui/input.tsx';
import { t } from '@/lib/i18n';
import { useKindState } from '@/lib/snippet-kinds/use-kind-state.ts';
import { SnippetSingleType } from '@/types/snippet.ts';
import {
  copyToClipboard,
  fillTemplate,
  findTemplateFile,
  getTemplateOptions,
  parsePlaceholders,
} from '@/utils';

const emptyValues = (): Record<string, string> => ({});

export const TemplateView = ({ snippet }: { snippet: SnippetSingleType }) => {
  const content = findTemplateFile(snippet.files)?.content ?? '';
  const options = getTemplateOptions(snippet.files);
  const [values, setValues] = useKindState(content, snippet.id, emptyValues);
  const placeholders = parsePlaceholders(content);
  const output = fillTemplate(content, values);
  const unfilled = placeholders.filter((name) => {
    const value = Object.hasOwn(values, name) ? values[name] : '';
    return !value.trim();
  }).length;

  if (!content.trim()) {
    return (
      <div className="p-4 text-sm text-muted-foreground">{t('pages.snippet.templateEmpty')}</div>
    );
  }

  return (
    <div
      data-testid="template-view"
      className="mx-auto flex w-full max-w-3xl flex-col gap-4 p-4 pb-10"
    >
      {placeholders.length > 0 ? (
        <section className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-xs font-semibold tracking-wide text-primary uppercase">
              {t('pages.snippet.templateFillHint')}
            </h3>
            {unfilled > 0 && (
              <span data-testid="template-unfilled" className="text-xs text-muted-foreground">
                {t('pages.snippet.templateUnfilled', { n: unfilled })}
              </span>
            )}
          </div>

          <div data-testid="template-fields" className="grid gap-2 sm:grid-cols-2">
            {placeholders.map((name, index) => {
              const choices = Object.hasOwn(options, name) ? options[name] : [];
              const listId = `template-options-${index}`;
              const value = Object.hasOwn(values, name) ? values[name] : '';

              return (
                <label key={name} className="flex flex-col gap-1">
                  <span className="font-mono text-xs text-muted-foreground">{name}</span>
                  <Input
                    data-testid={`template-field-${name}`}
                    list={choices.length > 0 ? listId : undefined}
                    value={value}
                    onChange={(event) => setValues({ ...values, [name]: event.target.value })}
                    placeholder={name}
                    className="bg-card!"
                  />
                  {choices.length > 0 && (
                    <datalist id={listId}>
                      {choices.map((choice) => (
                        <option key={choice} value={choice} />
                      ))}
                    </datalist>
                  )}
                </label>
              );
            })}
          </div>
        </section>
      ) : (
        <p className="text-xs text-muted-foreground">{t('pages.snippet.templateNoPlaceholders')}</p>
      )}

      <section className="flex flex-col gap-2">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold tracking-wide text-primary uppercase">
            {t('pages.snippet.templateResult')}
          </h3>
          <Button
            data-testid="template-copy"
            variant="outline"
            size="sm"
            onClick={() => copyToClipboard(output)}
          >
            <Copy className="size-3.5" />
            {t('pages.snippet.templateCopy')}
          </Button>
        </div>

        <pre
          data-testid="template-result"
          className="overflow-x-auto rounded-lg border border-border bg-card p-4 font-mono text-sm whitespace-pre-wrap break-words"
        >
          {output}
        </pre>
      </section>
    </div>
  );
};
