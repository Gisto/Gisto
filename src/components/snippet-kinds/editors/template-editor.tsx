import { useState } from 'react';
import { z } from 'zod';

import { ActionType } from '@/components/layout/pages/create-or-edit-snippet/reducer.ts';
import { Input } from '@/components/ui/input.tsx';
import { Textarea } from '@/components/ui/textarea';
import { ZodError } from '@/components/zod-error.tsx';
import { t } from '@/lib/i18n';
import { parsePlaceholders } from '@/utils';

type Props = {
  template: string;
  templateOptions: Record<string, string[]>;
  dispatch: React.Dispatch<ActionType>;
  errors: z.ZodIssue[];
};

const parseChoices = (raw: string): string[] => [
  ...new Set(
    raw
      .split(',')
      .map((choice) => choice.trim())
      .filter(Boolean)
  ),
];

export const TemplateEditor = ({ template, templateOptions, dispatch, errors }: Props) => {
  const placeholders = parsePlaceholders(template);
  // raw text is kept so typing a comma does not get normalized away mid-edit
  const [raw, setRaw] = useState<Record<string, string>>({});

  const setOptions = (name: string, value: string) => {
    setRaw((current) => ({ ...current, [name]: value }));

    const options = parseChoices(value);
    const next = { ...templateOptions };

    if (options.length) {
      next[name] = options;
    } else {
      delete next[name];
    }

    dispatch({ type: 'SET_TEMPLATE_OPTIONS', payload: next });
  };

  return (
    <div data-testid="template-editor" className="flex flex-col gap-2">
      <label htmlFor="template-text" className="flex gap-2 text-sm font-medium text-primary">
        {t('pages.new.templateText')} <ZodError errors={errors} path="files.0.content" />
      </label>

      <Textarea
        id="template-text"
        data-testid="template-text"
        value={template}
        onChange={(event) => dispatch({ type: 'SET_TEMPLATE', payload: event.target.value })}
        placeholder={t('pages.new.templatePlaceholder')}
        rows={14}
        className="font-mono"
      />

      <p className="text-xs text-muted-foreground">{t('pages.new.templateHint')}</p>

      {placeholders.length > 0 && (
        <div data-testid="template-options" className="flex flex-col gap-1.5">
          <span className="text-xs font-medium text-foreground">
            {t('pages.new.templatePlaceholders')}
          </span>

          {placeholders.map((name) => {
            const choices = Object.hasOwn(templateOptions, name) ? templateOptions[name] : [];
            return (
              <div
                key={name}
                data-testid={`template-option-row-${name}`}
                className="grid grid-cols-[minmax(8rem,12rem)_minmax(0,1fr)] items-center gap-2"
              >
                <span className="truncate font-mono text-xs text-primary" title={name}>
                  {name}
                </span>
                <Input
                  data-testid={`template-option-${name}`}
                  value={raw[name] ?? choices.join(', ')}
                  onChange={(event) => setOptions(name, event.target.value)}
                  placeholder={t('pages.new.templateOptionsPlaceholder')}
                  className="h-8 min-w-0 text-sm"
                  aria-label={`${name} options`}
                />
              </div>
            );
          })}

          <p className="text-xs text-muted-foreground">{t('pages.new.templateOptionsHint')}</p>
        </div>
      )}
    </div>
  );
};
