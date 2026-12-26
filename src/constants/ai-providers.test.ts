import { describe, expect, it } from 'vitest';

import {
  AI_PROVIDERS,
  DEFAULT_AI_PROVIDER_ID,
  isAiProviderId,
  sanitizeAiSettings,
  type AiProvider,
  type AiProviderId,
} from './ai-providers';

import { defaultSettings } from '@/lib/store/globalState';

const providers = Object.entries(AI_PROVIDERS) as [AiProviderId, AiProvider][];

describe('AI provider registry', () => {
  it('normalizes required defaults for every provider', () => {
    for (const [id, provider] of providers) {
      expect(provider.protocol, id).toBeTruthy();
      if (provider.protocol === 'openai') {
        expect(provider.icon, id).toBeUndefined();
      } else {
        expect(provider.icon, id).toBeDefined();
      }
    }
  });

  it('keeps a single apiKeys map in the default settings', () => {
    expect(defaultSettings.ai.apiKeys).toEqual({});
    expect(Object.keys(defaultSettings.ai).some((key) => key.endsWith('ApiKey'))).toBe(false);
  });

  it('defines a base URL for remote OpenAI and Anthropic providers', () => {
    for (const [id, provider] of providers) {
      if (provider.protocol === 'openai' || provider.protocol === 'anthropic') {
        expect(provider.baseUrl, id).toMatch(/^https?:\/\//);
      }
    }
  });

  it('only marks Ollama as keyless', () => {
    for (const [id, provider] of providers) {
      expect(provider.requiresApiKey, id).toBe(id === 'ollama' ? false : undefined);
    }
  });
});

describe('sanitizeAiSettings', () => {
  it('resets an unknown active provider and its model to the default provider', () => {
    const ai: Record<string, unknown> = {
      activeAiProvider: 'groq',
      model: 'llama-3.3-70b-versatile',
      groqApiKey: 'x',
    };

    sanitizeAiSettings(ai);

    expect(ai.activeAiProvider).toBe(DEFAULT_AI_PROVIDER_ID);
    expect(ai.model).toBe('');
    expect(ai.apiKeys).toEqual({});
  });

  it('keeps a valid provider, its model, and its migrated key', () => {
    const ai = { activeAiProvider: 'openai', model: 'gpt-4o', openaiApiKey: 'k' };

    sanitizeAiSettings(ai);

    expect(ai).toEqual({
      activeAiProvider: 'openai',
      model: 'gpt-4o',
      apiKeys: { openai: 'k' },
    });
  });

  it('migrates the legacy openRouterApiKey casing', () => {
    const ai = { activeAiProvider: 'openrouter', openRouterApiKey: 'k' };

    sanitizeAiSettings(ai);

    expect(ai).toEqual({ activeAiProvider: 'openrouter', apiKeys: { openrouter: 'k' } });
  });

  it('drops orphaned keys and unknown settings but keeps registered keys', () => {
    const ai = {
      activeAiProvider: 'openai',
      openaiApiKey: 'k',
      anotherApiKey: 'o',
      groqApiKey: 'g',
      litellmBaseUrl: 'http://localhost:4000',
      apiKeys: { openai: 'new', groq: 'g', bogus: 42 },
      temperature: 0.2,
    };

    sanitizeAiSettings(ai);

    expect(ai).toEqual({
      activeAiProvider: 'openai',
      apiKeys: { openai: 'new' },
      temperature: 0.2,
    });
  });

  it('migrates a legacy key when apiKeys already holds an empty string for that provider', () => {
    const ai = { activeAiProvider: 'openai', apiKeys: { openai: '' }, openaiApiKey: 'k' };

    sanitizeAiSettings(ai);

    expect(ai).toEqual({ activeAiProvider: 'openai', apiKeys: { openai: 'k' } });
  });

  it('recognises registered provider ids only', () => {
    expect(isAiProviderId('openai')).toBe(true);
    expect(isAiProviderId('groq')).toBe(false);
    expect(isAiProviderId(undefined)).toBe(false);
    expect(isAiProviderId(42)).toBe(false);
  });
});
