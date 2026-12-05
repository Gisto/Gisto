'use client';

import { useMemo } from 'react';

import { SearchableSelect, type SearchableSelectOption } from '@/components/ui/searchable-select';
import { AI_PROVIDERS } from '@/constants';
import { t } from '@/lib/i18n';
import { cn } from '@/utils';

interface AiProviderSelectProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
}

export function AiProviderSelect({ value, onChange, disabled }: AiProviderSelectProps) {
  const providers = useMemo(() => Object.keys(AI_PROVIDERS), []);

  const options = useMemo((): SearchableSelectOption<string>[] => {
    return providers.map((provider) => {
      const providerData = AI_PROVIDERS[provider as keyof typeof AI_PROVIDERS];
      return {
        value: provider,
        label: providerData?.label ?? provider,
      };
    });
  }, [providers]);

  const selectedProvider = AI_PROVIDERS[value as keyof typeof AI_PROVIDERS];
  const SelectedIcon = selectedProvider?.icon;

  return (
    <SearchableSelect<string>
      options={options}
      value={value}
      onChange={onChange}
      placeholder={t('pages.settings.aiProvider')}
      searchPlaceholder={t('common.search') || 'Search providers...'}
      disabled={disabled}
      contentRenderer={() => (
        <div
          className={cn(
            'flex w-full items-center justify-between gap-2 h-auto min-h-[60px] px-3 py-2.5',
            disabled && 'opacity-50 cursor-not-allowed'
          )}
        >
          <div className="flex items-center gap-3 flex-1">
            {SelectedIcon && (
              <span className="size-7 shrink-0">
                <SelectedIcon />
              </span>
            )}
            <div className="text-left flex-1 min-w-0">
              <div className="text-[13px] font-medium truncate">
                {selectedProvider?.label ?? t('pages.settings.aiProvider')}
              </div>
              {selectedProvider && (
                <div className="mt-0.5 text-[11px] text-muted-foreground truncate">
                  {selectedProvider.description}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
      itemRenderer={(option) => {
        const providerData = AI_PROVIDERS[option.value as keyof typeof AI_PROVIDERS];
        const IconComponent = providerData?.icon;

        return (
          <div className="flex items-center gap-3">
            {IconComponent && (
              <span className="size-7 shrink-0">
                <IconComponent />
              </span>
            )}
            <div className="flex-1 min-w-0">
              <div className="text-[13px] font-medium truncate">
                {option.label}
              </div>
              {providerData && (
                <div className="mt-0.5 text-[11px] text-muted-foreground truncate">
                  {providerData.description}
                </div>
              )}
            </div>
          </div>
        );
      }}
    />
  );
}