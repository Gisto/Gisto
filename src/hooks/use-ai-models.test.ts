import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import {
  includeSelectedModel,
  modelListSource,
  sortModelOptions,
  useAiModels,
  type ModelOption,
} from './use-ai-models.ts';

const fetchModelsMock = vi.hoisted(() => vi.fn());
vi.mock('@/lib/api/models-api.ts', () => ({ fetchModels: fetchModelsMock }));

describe('sortModelOptions', () => {
  it('sorts presets first, then free and paid models', () => {
    const options: ModelOption[] = [
      { value: 'paid-b', label: 'Paid B' },
      { value: '@preset/z', label: 'Z preset', isPreset: true },
      { value: 'free-b', label: 'Free B', isFree: true },
      { value: '@preset/a', label: 'A preset', isPreset: true },
      { value: 'paid-a', label: 'Paid A' },
      { value: 'free-a', label: 'Free A', isFree: true },
    ];

    expect(sortModelOptions(options).map((option) => option.value)).toEqual([
      '@preset/a',
      '@preset/z',
      'free-b',
      'free-a',
      'paid-b',
      'paid-a',
    ]);
  });
});

describe('includeSelectedModel', () => {
  it('keeps an unavailable preset visible as the selected value', () => {
    const models: ModelOption[] = [{ value: 'openrouter/auto', label: 'Auto Router' }];

    expect(includeSelectedModel(models, '@preset/azure-credit-efficient')).toEqual([
      {
        value: '@preset/azure-credit-efficient',
        label: '@preset/azure-credit-efficient',
        modelId: '@preset/azure-credit-efficient',
        isPreset: true,
        hasModelDetails: false,
      },
      ...models,
    ]);
  });

  it('does not duplicate a selected catalog option', () => {
    const models: ModelOption[] = [{ value: 'openrouter/auto', label: 'Auto Router' }];

    expect(includeSelectedModel(models, 'openrouter/auto')).toBe(models);
  });
});

describe('modelListSource', () => {
  it('is the proxy address and key for LiteLLM and nothing for other providers', () => {
    const ai = {
      litellmBaseUrl: ' http://localhost:4000 ',
      litellmApiKey: 'sk-1',
      openaiApiKey: 'sk-2',
    };

    expect(modelListSource('litellm', ai)).toBe('http://localhost:4000\nsk-1');
    expect(modelListSource('litellm', {})).toBe('\n');
    expect(modelListSource('openai', ai)).toBe('');
    expect(modelListSource(undefined, ai)).toBe('');
  });
});

describe('useAiModels', () => {
  it('reads the list again when its source changes, and from the cache when it does not', async () => {
    fetchModelsMock.mockReset();
    fetchModelsMock
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([{ id: 'gpt-4.1-mini', name: 'gpt-4.1-mini' }]);

    const { result, rerender } = renderHook(({ source }) => useAiModels('litellm', source), {
      initialProps: { source: 'http://localhost:4000\n' },
    });
    await waitFor(() => expect(fetchModelsMock).toHaveBeenCalledTimes(1));

    rerender({ source: 'http://localhost:4000\nsk-1' });
    await waitFor(() =>
      expect(result.current.models.map((m) => m.value)).toEqual(['gpt-4.1-mini'])
    );
    expect(fetchModelsMock).toHaveBeenCalledTimes(2);

    rerender({ source: 'http://localhost:4000\nsk-1' });
    expect(fetchModelsMock).toHaveBeenCalledTimes(2);
  });
});
