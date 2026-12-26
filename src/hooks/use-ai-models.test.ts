import { renderHook, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mockSettings: { ai: Record<string, unknown> } = {
  ai: {},
};

vi.mock('@/lib/store/globalState.ts', () => ({
  globalState: {
    getState: () => ({
      settings: mockSettings,
    }),
  },
}));

vi.mock('@/lib/api/models-api.ts', () => ({
  fetchModels: vi.fn(),
}));

import {
  clearAiModelsCache,
  includeSelectedModel,
  sortModelOptions,
  useAiModels,
  type ModelOption,
} from './use-ai-models.ts';

import { fetchModels } from '@/lib/api/models-api.ts';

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

describe('useAiModels credential-scoped cache', () => {
  beforeEach(() => {
    clearAiModelsCache();
    mockSettings.ai = {};
    vi.clearAllMocks();
  });

  afterEach(() => {
    clearAiModelsCache();
  });

  it('does not cache an empty list before a key is set and isolates catalogs per API key', async () => {
    const mockedFetchModels = vi.mocked(fetchModels);

    // 1. Mount while key is empty -> fetchModels returns [] and must not poison cache.
    mockSettings.ai = { hopscotchApiKey: '' };
    mockedFetchModels.mockResolvedValueOnce([]);
    const unkeyed = renderHook(() => useAiModels('hopscotch'));
    await waitFor(() => expect(unkeyed.result.current.isLoading).toBe(false));
    expect(unkeyed.result.current.models).toEqual([]);
    expect(mockedFetchModels).toHaveBeenCalledTimes(1);
    unkeyed.unmount();

    // 2. Configure key A -> fetches live catalog and caches under key A's fingerprint.
    mockSettings.ai = { hopscotchApiKey: 'key-a' };
    mockedFetchModels.mockResolvedValueOnce([{ id: 'gpt-5.4-mini', name: 'GPT-5.4 Mini' }]);
    const firstKeyA = renderHook(() => useAiModels('hopscotch'));
    await waitFor(() => expect(firstKeyA.result.current.models).toHaveLength(1));
    expect(firstKeyA.result.current.models[0]?.value).toBe('gpt-5.4-mini');
    expect(mockedFetchModels).toHaveBeenCalledTimes(2);
    firstKeyA.unmount();

    // Re-mounting with the same key A hits cache without an extra fetch.
    const cachedKeyA = renderHook(() => useAiModels('hopscotch'));
    await waitFor(() => expect(cachedKeyA.result.current.models).toHaveLength(1));
    expect(mockedFetchModels).toHaveBeenCalledTimes(2);
    cachedKeyA.unmount();

    // 3. Rotate to key B -> distinct cache scope triggers a fresh fetch for key B.
    mockSettings.ai = { hopscotchApiKey: 'key-b' };
    mockedFetchModels.mockResolvedValueOnce([
      { id: 'claude-sonnet-4-6', name: 'Claude Sonnet 4.6' },
    ]);
    const keyB = renderHook(() => useAiModels('hopscotch'));
    await waitFor(() => expect(keyB.result.current.models).toHaveLength(1));
    expect(keyB.result.current.models[0]?.value).toBe('claude-sonnet-4-6');
    expect(mockedFetchModels).toHaveBeenCalledTimes(3);
    keyB.unmount();
  });
});
