import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import {
  includeSelectedModel,
  sortModelOptions,
  useAiModels,
  type ModelOption,
} from './use-ai-models.ts';

const mockSettings = { ai: { apiKeys: { openai: 'sk-first' } } };

vi.mock('@/lib/store/globalState.ts', () => ({
  globalState: {
    getState: () => ({ settings: mockSettings }),
  },
}));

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

describe('useAiModels', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('refetches models when the API key changes', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(Response.json({ data: [{ id: 'gpt-test', name: 'GPT Test' }] }));

    const { result, rerender } = renderHook(
      ({ apiKey }: { apiKey: string }) => useAiModels('openai', apiKey),
      { initialProps: { apiKey: 'sk-first' } }
    );

    await waitFor(() => {
      expect(result.current.models.map((model) => model.value)).toEqual(['gpt-test']);
    });
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy.mock.calls[0][1]?.headers).toEqual({ Authorization: 'Bearer sk-first' });

    mockSettings.ai.apiKeys.openai = 'sk-second';
    rerender({ apiKey: 'sk-second' });

    await waitFor(() => {
      expect(fetchSpy).toHaveBeenCalledTimes(2);
    });
    expect(fetchSpy.mock.calls[1][1]?.headers).toEqual({ Authorization: 'Bearer sk-second' });
  });
});
