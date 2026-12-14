import { describe, expect, it } from 'vitest';

import {
  AI_PROVIDERS,
  DEFAULT_AI_PROVIDER_ID,
  getActiveAiApiKeyProvider,
  getAiProviderByApiKeyField,
  isAiProviderId,
  sanitizeAiSettings,
  type AiProvider,
  type AiProviderId,
} from './ai-providers';

import { defaultSettings } from '@/lib/store/globalState';

const providers = Object.entries(AI_PROVIDERS) as [AiProviderId, AiProvider][];

describe('AI provider registry', () => {
  it('uses a unique API key field per provider', () => {
    const fields = providers.map(([, provider]) => provider.apiKeyField);
    expect(new Set(fields).size).toBe(fields.length);
  });

  it('stores every API key field in the default settings', () => {
    for (const [id, provider] of providers) {
      expect(defaultSettings.ai, id).toHaveProperty(provider.apiKeyField);
    }
  });

  it('defines a base URL for remote OpenAI and Anthropic providers', () => {
    for (const [id, provider] of providers) {
      if (provider.protocol === 'openai' || provider.protocol === 'anthropic') {
        expect(provider.baseUrl, id).toMatch(/^https?:\/\//);
      }
    }
  });

  it('only marks self-hosted providers as keyless', () => {
    for (const [id, provider] of providers) {
      const keyless = id === 'ollama' || id === 'litellm';
      expect(provider.requiresApiKey, id).toBe(keyless ? false : undefined);
    }
  });

  it('resolves the active API key field owner', () => {
    expect(getActiveAiApiKeyProvider('openaiApiKey', 'openai')?.[0]).toBe('openai');
    expect(getActiveAiApiKeyProvider('openaiApiKey', 'gemini')).toBeUndefined();
    expect(getActiveAiApiKeyProvider('model', 'openai')).toBeUndefined();
    expect(getActiveAiApiKeyProvider('ollamaApiKey', 'ollama', 'local')).toBeUndefined();
    expect(getActiveAiApiKeyProvider('ollamaApiKey', 'ollama', 'remote')?.[0]).toBe('ollama');
    expect(getActiveAiApiKeyProvider('litellmApiKey', 'litellm')?.[0]).toBe('litellm');
  });

  it('resolves the owning provider for any API key field', () => {
    for (const [id, provider] of providers) {
      expect(getAiProviderByApiKeyField(provider.apiKeyField)?.[0]).toBe(id);
    }
    expect(getAiProviderByApiKeyField('model')).toBeUndefined();
  });
});

describe('sanitizeAiSettings', () => {
  it('resets an unknown active provider and its model to the default provider', () => {
    const ai = { activeAiProvider: 'groq', model: 'llama-3.3-70b-versatile', groqApiKey: 'x' };

    sanitizeAiSettings(ai);

    expect(ai.activeAiProvider).toBe(DEFAULT_AI_PROVIDER_ID);
    expect(ai.model).toBe(AI_PROVIDERS[DEFAULT_AI_PROVIDER_ID].modelOptions[0]?.value);
    expect(ai).not.toHaveProperty('groqApiKey');
  });

  it('keeps a valid provider, its model, and its key', () => {
    const ai = { activeAiProvider: 'openai', model: 'gpt-4o', openaiApiKey: 'k' };

    sanitizeAiSettings(ai);

    expect(ai).toEqual({ activeAiProvider: 'openai', model: 'gpt-4o', openaiApiKey: 'k' });
  });

  it('drops orphaned API key fields but keeps registered keys and other settings', () => {
    const ai = {
      activeAiProvider: 'openai',
      openaiApiKey: 'k',
      anotherApiKey: 'o',
      groqApiKey: 'g',
      temperature: 0.2,
    };

    sanitizeAiSettings(ai);

    expect(ai).not.toHaveProperty('groqApiKey');
    expect(ai).toHaveProperty('openaiApiKey', 'k');
    expect(ai).toHaveProperty('temperature', 0.2);
  });

  it('recognises registered provider ids only', () => {
    expect(isAiProviderId('openai')).toBe(true);
    expect(isAiProviderId('groq')).toBe(false);
    expect(isAiProviderId(undefined)).toBe(false);
    expect(isAiProviderId(42)).toBe(false);
  });
});
