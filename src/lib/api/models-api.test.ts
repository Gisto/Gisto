import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  fetchMiniMaxModels,
  fetchOllamaModels,
  fetchOpenRouterModels,
  fetchUberLLMModels,
  fetchAtlasCloudModels,
  fetchMorseModels,
  fetchWorldRouterModels,
  fetchRequestyModels,
  fetchModels,
} from './models-api.ts';

import { AI_PROVIDERS, type AiProvider, type AiProviderId } from '@/constants/ai-providers.ts';

const mockSettings: {
  ai: Record<string, string | undefined>;
} = {
  ai: {
    minimaxApiKey: 'test-key',
  },
};

vi.mock('@/lib/store/globalState', () => ({
  globalState: {
    getState: () => ({
      settings: mockSettings,
    }),
  },
}));

describe('fetchOllamaModels', () => {
  beforeEach(() => {
    mockSettings.ai = { ollamaMode: 'local', model: '' };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches and maps models from a local Ollama server', async () => {
    mockSettings.ai = { ollamaMode: 'local' };
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          models: [{ model: 'llama3.2', name: 'llama3.2:latest' }],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    await expect(fetchOllamaModels()).resolves.toEqual([
      { id: 'llama3.2', name: 'llama3.2:latest' },
    ]);
    expect(fetchSpy.mock.calls[0][0]).toBe('http://localhost:11434/v1/models');
    expect(fetchSpy.mock.calls[0][1]?.headers).toEqual({});
  });

  it('reads OpenAI-compatible listing and uses bearer auth for remote servers', async () => {
    mockSettings.ai = {
      ollamaMode: 'remote',
      ollamaBaseUrl: 'http://192.168.1.10:11434',
      ollamaApiKey: 'secret',
    };
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ data: [{ id: 'qwen2.5' }, { id: 'mistral' }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    await expect(fetchOllamaModels()).resolves.toEqual([
      { id: 'qwen2.5', name: 'qwen2.5' },
      { id: 'mistral', name: 'mistral' },
    ]);
    expect(fetchSpy.mock.calls[0][0]).toBe('http://192.168.1.10:11434/v1/models');
    expect(fetchSpy.mock.calls[0][1]?.headers).toEqual({ Authorization: 'Bearer secret' });
  });

  it('throws when the Ollama server is unreachable', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 500 }));

    await expect(fetchOllamaModels()).rejects.toThrow('Ollama API error: 500');
  });
});

describe('fetchMiniMaxModels', () => {
  beforeEach(() => {
    mockSettings.ai = { minimaxApiKey: 'test-key' };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each([
    {
      name: 'global OpenAI-compatible',
      region: 'global_en',
      protocol: 'openai',
      endpoint: 'https://api.minimax.io/v1/models',
    },
    {
      name: 'China OpenAI-compatible',
      region: 'cn_zh',
      protocol: 'openai',
      endpoint: 'https://api.minimaxi.com/v1/models',
    },
    {
      name: 'global Anthropic-compatible',
      region: 'global_en',
      protocol: 'anthropic',
      endpoint: 'https://api.minimax.io/anthropic/v1/models',
    },
    {
      name: 'China Anthropic-compatible',
      region: 'cn_zh',
      protocol: 'anthropic',
      endpoint: 'https://api.minimaxi.com/anthropic/v1/models',
    },
  ])('fetches and maps models from the $name endpoint', async ({ region, protocol, endpoint }) => {
    mockSettings.ai = {
      minimaxApiKey: 'test-key',
      minimaxRegion: region,
      minimaxProtocol: protocol,
    };
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          data: [
            { id: 'MiniMax-M3', object: 'model', owned_by: 'minimax' },
            { id: 'MiniMax-M2.7', object: 'model', owned_by: 'minimax' },
            { id: 'MiniMax-M3.1-Flash', object: 'model', owned_by: 'minimax' },
            { id: 'MiniMax-M4', name: 'MiniMax M4' },
            { id: 'MiniMax-M2.5', object: 'model', owned_by: 'minimax' },
            { id: 'speech-02-hd', object: 'model', owned_by: 'minimax' },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    await expect(fetchMiniMaxModels()).resolves.toEqual([
      { id: 'MiniMax-M3.1-Flash', name: 'MiniMax-M3.1-Flash' },
      { id: 'MiniMax-M4', name: 'MiniMax M4' },
      { id: 'MiniMax-M3', name: 'MiniMax-M3' },
    ]);
    expect(fetchSpy.mock.calls[0][0]).toBe(endpoint);
    const headers = fetchSpy.mock.calls[0][1]?.headers as Record<string, string>;
    if (protocol === 'anthropic') {
      expect(headers['x-api-key']).toBe('test-key');
    } else {
      expect(headers.Authorization).toBe('Bearer test-key');
    }
  });

  it('does not invent availability for a model absent from the API response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ data: [{ id: 'MiniMax-M3', name: 'MiniMax M3' }] }), {
        status: 200,
      })
    );

    await expect(fetchMiniMaxModels()).resolves.toEqual([{ id: 'MiniMax-M3', name: 'MiniMax M3' }]);
  });

  it('does not call the API without a configured key', async () => {
    mockSettings.ai = { minimaxApiKey: '' };
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    await expect(fetchMiniMaxModels()).rejects.toThrow();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe('fetchOpenRouterModels', () => {
  beforeEach(() => {
    mockSettings.ai = { openRouterApiKey: 'test-key' };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('adds active presets before catalog models', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);

      if (url.endsWith('/models')) {
        return new Response(
          JSON.stringify({
            data: [
              {
                id: 'google/gemini-3.7-flash',
                name: 'Google: Gemini 3.7 Flash',
                context_length: 1000000,
                pricing: { prompt: 0.000000375, completion: 0.000001875 },
              },
            ],
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }

      return new Response(
        JSON.stringify({
          data: [
            {
              slug: 'discounted-quality',
              name: 'Discounted Quality',
              description: 'Economical fallback route',
              status: 'active',
            },
            { slug: 'archived', name: 'Archived', status: 'archived' },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    });

    await expect(fetchOpenRouterModels()).resolves.toEqual([
      {
        id: '@preset/discounted-quality',
        name: 'Discounted Quality',
        description: 'Economical fallback route',
        isPreset: true,
      },
      {
        id: 'google/gemini-3.7-flash',
        name: 'Google: Gemini 3.7 Flash',
        description: undefined,
        contextLength: 1000000,
        pricing: { prompt: 0.000000375, completion: 0.000001875 },
        isFree: false,
      },
    ]);
    expect(fetchSpy).toHaveBeenCalledTimes(2);
    expect(fetchSpy.mock.calls[1][0]).toBe('https://openrouter.ai/api/v1/presets?limit=100');
    expect(fetchSpy.mock.calls[1][1]?.headers).toEqual({ Authorization: 'Bearer test-key' });
  });

  it('keeps catalog models when preset loading fails', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      if (String(input).endsWith('/models')) {
        return new Response(JSON.stringify({ data: [{ id: 'openrouter/auto', name: 'Auto' }] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      return new Response(null, { status: 403 });
    });

    await expect(fetchOpenRouterModels()).resolves.toEqual([
      {
        id: 'openrouter/auto',
        name: 'Auto',
        description: undefined,
        contextLength: undefined,
        pricing: undefined,
        isFree: false,
      },
    ]);
  });

  it('keeps catalog models when the preset request rejects', async () => {
    vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      if (String(input).endsWith('/models')) {
        return new Response(JSON.stringify({ data: [{ id: 'openrouter/auto', name: 'Auto' }] }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        });
      }

      throw new TypeError('Network error');
    });

    await expect(fetchOpenRouterModels()).resolves.toEqual([
      {
        id: 'openrouter/auto',
        name: 'Auto',
        description: undefined,
        contextLength: undefined,
        pricing: undefined,
        isFree: false,
      },
    ]);
  });

  it('does not request presets without an API key', async () => {
    mockSettings.ai = { openRouterApiKey: '' };
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ data: [{ id: 'openrouter/auto', name: 'Auto' }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    await fetchOpenRouterModels();

    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy.mock.calls[0][0]).toBe('https://openrouter.ai/api/v1/models');
    expect(fetchSpy.mock.calls[0][1]?.headers).toEqual({});
  });
});

describe('fetchUberLLMModels', () => {
  beforeEach(() => {
    mockSettings.ai = { uberllmApiKey: 'test-key' };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches and maps models from the MartLLM endpoint', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          data: [
            { id: 'deepseek/deepseek-v4.1-flash', object: 'model' },
            { id: 'anthropic/claude-sonnet-4.6', name: 'Claude Sonnet 4.6', object: 'model' },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    await expect(fetchUberLLMModels()).resolves.toEqual([
      { id: 'deepseek/deepseek-v4.1-flash', name: 'deepseek/deepseek-v4.1-flash' },
      { id: 'anthropic/claude-sonnet-4.6', name: 'Claude Sonnet 4.6' },
    ]);
    expect(fetchSpy.mock.calls[0][0]).toBe('https://api.martllm.com/v1/models');
    expect(fetchSpy.mock.calls[0][1]?.headers).toEqual({ Authorization: 'Bearer test-key' });
  });

  it('lists models without a key because the endpoint is public', async () => {
    mockSettings.ai = { uberllmApiKey: '' };
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify({ data: [] }), { status: 200 }));

    await expect(fetchUberLLMModels()).resolves.toEqual([]);
    expect(fetchSpy.mock.calls[0][1]?.headers).toEqual({});
  });
});

describe('fetchAtlasCloudModels', () => {
  beforeEach(() => {
    mockSettings.ai = { atlascloudApiKey: 'test-key' };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches and maps models from the Atlas Cloud endpoint', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          data: [
            { id: 'deepseek-ai/deepseek-v4-flash', name: 'DeepSeek V4 Flash', object: 'model' },
            { id: 'moonshotai/kimi-k2.6', object: 'model' },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    await expect(fetchAtlasCloudModels()).resolves.toEqual([
      { id: 'deepseek-ai/deepseek-v4-flash', name: 'DeepSeek V4 Flash' },
      { id: 'moonshotai/kimi-k2.6', name: 'moonshotai/kimi-k2.6' },
    ]);
    expect(fetchSpy.mock.calls[0][0]).toBe('https://api.atlascloud.ai/v1/models');
    expect(fetchSpy.mock.calls[0][1]?.headers).toEqual({ Authorization: 'Bearer test-key' });
  });

  it('lists models without a key because the endpoint is public', async () => {
    mockSettings.ai = { atlascloudApiKey: '' };
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify({ data: [] }), { status: 200 }));

    await expect(fetchAtlasCloudModels()).resolves.toEqual([]);
    expect(fetchSpy.mock.calls[0][1]?.headers).toEqual({});
  });
});

describe('Kunavo chat discovery', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('waits for a dedicated key even when OpenAI is configured', async () => {
    mockSettings.ai = { kunavoApiKey: '', openaiApiKey: 'other-key' };
    const request = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('unexpected call'));

    await expect(fetchModels('kunavo')).resolves.toEqual([]);
    expect(request).not.toHaveBeenCalled();
  });

  it('keeps only explicit chat entries and preserves exact model IDs', async () => {
    mockSettings.ai = { kunavoApiKey: 'fixture', openaiApiKey: 'other-key' };
    const request = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      Response.json({
        data: [
          { id: 'claude-sonnet-4-6', name: 'Claude Sonnet 4.6', kunavo: { endpoint: 'chat' } },
          { id: 'suno-v5', kunavo: { endpoint: 'audio_music' } },
          { id: 'veo-3', kunavo: { endpoint: 'video' } },
          { id: 'image-model', kunavo: { endpoint: 'image' } },
          { id: 'edit-model', kunavo: { endpoint: 'image_edit' } },
          { id: 'unclassified' },
          { id: 'gpt-5-5', kunavo: { endpoint: 'chat' } },
        ],
      })
    );

    await expect(fetchModels('kunavo')).resolves.toEqual([
      { id: 'claude-sonnet-4-6', name: 'Claude Sonnet 4.6' },
      { id: 'gpt-5-5', name: 'gpt-5-5' },
    ]);
    expect(request).toHaveBeenCalledWith('https://api.kunavo.com/v1/models', {
      headers: { Authorization: 'Bearer fixture' },
    });
  });
});

describe('Hopscotch chat discovery', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('waits for a dedicated key even when OpenAI is configured', async () => {
    mockSettings.ai = { hopscotchApiKey: '', openaiApiKey: 'other-key' };
    const request = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('unexpected call'));

    await expect(fetchModels('hopscotch')).resolves.toEqual([]);
    expect(request).not.toHaveBeenCalled();
  });

  it('keeps only chat completion entries and preserves exact model IDs', async () => {
    mockSettings.ai = { hopscotchApiKey: 'fixture', openaiApiKey: 'other-key' };
    const request = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      Response.json({
        data: [
          { id: 'z-ai/glm-5.3', uniblock: { endpoint_families: ['chat_completions'] } },
          { id: 'cohere/embed-english-v3.0', uniblock: { endpoint_families: ['embeddings'] } },
          { id: 'image-model', uniblock: { endpoint_families: ['image_generations'] } },
          { id: 'responses-only', uniblock: { endpoint_families: ['responses'] } },
          { id: 'unclassified' },
          {
            id: 'openai-main/gpt-5.4-mini',
            uniblock: { endpoint_families: ['chat_completions', 'responses'] },
          },
        ],
      })
    );

    await expect(fetchModels('hopscotch')).resolves.toEqual([
      { id: 'z-ai/glm-5.3', name: 'z-ai/glm-5.3' },
      { id: 'openai-main/gpt-5.4-mini', name: 'openai-main/gpt-5.4-mini' },
    ]);
    expect(request).toHaveBeenCalledWith('https://api.hopscotchlabs.ai/v1/models', {
      headers: { Authorization: 'Bearer fixture' },
    });
  });
});

describe('TrustedRouter chat discovery', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reads the public list without a key and never sends another provider key', async () => {
    mockSettings.ai = { trustedrouterApiKey: '', openaiApiKey: 'other-key' };
    const request = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(Response.json({ object: 'list', data: [] }));

    await expect(fetchModels('trustedrouter')).resolves.toEqual([]);
    expect(request).toHaveBeenCalledWith('https://api.trustedrouter.com/v1/models', {
      headers: {},
    });
  });

  it('keeps only chat entries and preserves exact model IDs', async () => {
    mockSettings.ai = { trustedrouterApiKey: 'fixture' };
    const request = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      Response.json({
        object: 'list',
        data: [
          {
            id: 'deepseek/deepseek-v4-flash',
            name: 'DeepSeek: DeepSeek V4 Flash 0423',
            context_length: 1048576,
            pricing: { prompt: '0.00000009495', completion: '0.0000001899' },
            trustedrouter: { supports_chat: true, supports_embeddings: false },
          },
          {
            id: 'mistralai/mistral-embed',
            name: 'mistral-embed-2312',
            trustedrouter: { supports_chat: false, supports_embeddings: true },
          },
          { id: 'unclassified' },
          { id: 'z-ai/glm-5.4', name: 'Z.ai: GLM 5.4', trustedrouter: { supports_chat: true } },
        ],
      })
    );

    await expect(fetchModels('trustedrouter')).resolves.toEqual([
      { id: 'deepseek/deepseek-v4-flash', name: 'DeepSeek: DeepSeek V4 Flash 0423' },
      { id: 'z-ai/glm-5.4', name: 'Z.ai: GLM 5.4' },
    ]);
    expect(request).toHaveBeenCalledWith('https://api.trustedrouter.com/v1/models', {
      headers: { Authorization: 'Bearer fixture' },
    });
  });
});

describe('Xindu chat discovery', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('waits for a dedicated key even when another provider key is configured', async () => {
    mockSettings.ai = { xinduApiKey: '', openaiApiKey: 'other-key' };
    const request = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('unexpected call'));

    await expect(fetchModels('xindu')).resolves.toEqual([]);
    expect(request).not.toHaveBeenCalled();
  });

  it('fetches chat models with Bearer auth and filters out non-chat modalities', async () => {
    mockSettings.ai = { xinduApiKey: 'fixture-xindu-key', openaiApiKey: 'other-key' };
    const request = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      Response.json({
        object: 'list',
        data: [
          { id: 'deepseek-v3.2', object: 'model' },
          { id: 'gpt-5.4-mini', name: 'GPT-5.4 Mini', object: 'model' },
          { id: 'claude-sonnet-4-6', object: 'model' },
          { id: 'text-embedding-3-large', object: 'model' },
          { id: 'gpt-image-1', object: 'model' },
          { id: 'whisper-large-v3', object: 'model' },
        ],
      })
    );

    await expect(fetchModels('xindu')).resolves.toEqual([
      { id: 'deepseek-v3.2', name: 'deepseek-v3.2' },
      { id: 'gpt-5.4-mini', name: 'GPT-5.4 Mini' },
      { id: 'claude-sonnet-4-6', name: 'claude-sonnet-4-6' },
    ]);
    expect(request).toHaveBeenCalledWith('https://xindu.xyz/v1/models', {
      headers: { Authorization: 'Bearer fixture-xindu-key' },
    });
  });

  it('throws when /models returns HTTP 200 with an embedded error envelope and normalizes trailing slashes', async () => {
    mockSettings.ai = { xinduApiKey: 'bad-key' };
    const originalBaseUrl = AI_PROVIDERS.xindu.baseUrl;
    AI_PROVIDERS.xindu.baseUrl = 'https://xindu.xyz/v1//';
    const request = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      Response.json({
        error: { message: 'Invalid token' },
      })
    );

    try {
      await expect(fetchModels('xindu')).rejects.toThrow('Xindu API error: Invalid token');
      expect(request).toHaveBeenCalledWith('https://xindu.xyz/v1/models', {
        headers: { Authorization: 'Bearer bad-key' },
      });
    } finally {
      AI_PROVIDERS.xindu.baseUrl = originalBaseUrl;
    }
  });
});

describe('Lunomi chat discovery', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('skips the private catalog until configured', async () => {
    mockSettings.ai = { lunomiApiKey: '' };
    const request = vi.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('unexpected call'));
    await expect(fetchModels('lunomi')).resolves.toEqual([]);
    expect(request).not.toHaveBeenCalled();
  });

  it('preserves direct-answer IDs and omits embedding models', async () => {
    mockSettings.ai = { lunomiApiKey: 'fixture' };
    const id = 'qwen4-35b-a3b-uncensored-nothink';
    const request = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(
        Response.json({ data: [{ id }, { id: 'eg2-web3-v2' }, { id: 'pplx-web3-v2' }] })
      );
    await expect(fetchModels('lunomi')).resolves.toEqual([{ id, name: id }]);
    expect(request.mock.calls[0][0]).toBe('https://api.lunomi.io/v1/models');
    expect(request.mock.calls[0][1]?.headers).toEqual({ Authorization: 'Bearer fixture' });
  });
});

describe('fetchMorseModels', () => {
  beforeEach(() => {
    mockSettings.ai = { morseApiKey: 'test-key' };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches and maps models from the Morse endpoint', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          data: [
            {
              id: 'z-ai/glm-5.3-flash-uncensored',
              name: 'GLM 5.3 Flash Uncensored',
              object: 'model',
            },
            { id: 'z-ai/glm-5.3', object: 'model' },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    await expect(fetchMorseModels()).resolves.toEqual([
      { id: 'z-ai/glm-5.3-flash-uncensored', name: 'GLM 5.3 Flash Uncensored' },
      { id: 'z-ai/glm-5.3', name: 'z-ai/glm-5.3' },
    ]);
    expect(fetchSpy.mock.calls[0][0]).toBe('https://inference.trymorse.ai/v1/models');
    expect(fetchSpy.mock.calls[0][1]?.headers).toEqual({ Authorization: 'Bearer test-key' });
  });

  it('lists models without a key because the endpoint is public', async () => {
    mockSettings.ai = { morseApiKey: '' };
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(new Response(JSON.stringify({ data: [] }), { status: 200 }));

    await expect(fetchMorseModels()).resolves.toEqual([]);
    expect(fetchSpy.mock.calls[0][1]?.headers).toEqual({});
  });
});

describe('fetchWorldRouterModels', () => {
  beforeEach(() => {
    mockSettings.ai = { worldrouterApiKey: 'test-key' };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('fetches chat models from the WorldRouter endpoint with the key', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          data: [
            { id: 'claude-opus-5-5:value-lite', object: 'model' },
            { id: 'deepseek-v4-flash', object: 'model' },
            { id: 'gpt-image-2', object: 'model' },
            { id: 'text-embedding-3-small', object: 'model' },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    await expect(fetchWorldRouterModels()).resolves.toEqual([
      { id: 'claude-opus-5-5:value-lite', name: 'claude-opus-5-5:value-lite' },
      { id: 'deepseek-v4-flash', name: 'deepseek-v4-flash' },
    ]);
    expect(fetchSpy.mock.calls[0][0]).toBe('https://inference-api.worldrouter.ai/v1/models');
    expect(fetchSpy.mock.calls[0][1]?.headers).toEqual({ Authorization: 'Bearer test-key' });
  });

  it('does not call the endpoint without a key', async () => {
    mockSettings.ai = { worldrouterApiKey: '' };
    const fetchSpy = vi.spyOn(globalThis, 'fetch');

    await expect(fetchWorldRouterModels()).resolves.toEqual([]);
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe('bf16.ai model discovery', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lists public models without a key even when another provider key is configured', async () => {
    mockSettings.ai = { bf16ApiKey: '', openaiApiKey: 'other-key' };
    const request = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      Response.json({
        data: [
          { id: 'bf16/auto:coding', name: 'Smart Router (Highest tool & code adherence)' },
          {
            id: 'deepseek/deepseek-v4.1-flash-uncensored',
            name: 'DeepSeek V4.1 Flash 1214 (Uncensored)',
          },
          { id: 'qwen/qwen4-35b-a3b-uncensored' },
        ],
      })
    );

    await expect(fetchModels('bf16')).resolves.toEqual([
      { id: 'bf16/auto:coding', name: 'Smart Router (Highest tool & code adherence)' },
      {
        id: 'deepseek/deepseek-v4.1-flash-uncensored',
        name: 'DeepSeek V4.1 Flash 1214 (Uncensored)',
      },
      { id: 'qwen/qwen4-35b-a3b-uncensored', name: 'qwen/qwen4-35b-a3b-uncensored' },
    ]);
    expect(request).toHaveBeenCalledWith('https://api.bf16.ai/v1/models', { headers: {} });
  });

  it('sends only the bf16.ai bearer token when configured', async () => {
    mockSettings.ai = { bf16ApiKey: 'fixture', openaiApiKey: 'other-key' };
    const request = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      Response.json({
        data: [{ id: 'bf16/auto', name: 'Smart Router (Balanced verification index & latency)' }],
      })
    );

    await expect(fetchModels('bf16')).resolves.toEqual([
      { id: 'bf16/auto', name: 'Smart Router (Balanced verification index & latency)' },
    ]);
    expect(request).toHaveBeenCalledWith('https://api.bf16.ai/v1/models', {
      headers: { Authorization: 'Bearer fixture' },
    });
  });
});

describe('fetchRequestyModels', () => {
  beforeEach(() => {
    mockSettings.ai = { requestyApiKey: 'test-key' };
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  const jsonResponse = (body: unknown) =>
    new Response(JSON.stringify(body), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    });

  it('lists managed policies first, then the catalog fetched with the key', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (input) =>
        String(input).endsWith('/managed')
          ? jsonResponse({ data: [{ id: 'claude-sonnet-5' }] })
          : jsonResponse({ data: [{ id: 'openai/gpt-4o-mini' }, { id: 'bad\u001b[31mid' }] })
      );

    await expect(fetchRequestyModels()).resolves.toEqual([
      { id: 'claude-sonnet-5', name: 'claude-sonnet-5' },
      { id: 'openai/gpt-4o-mini', name: 'openai/gpt-4o-mini' },
    ]);
    const catalogCall = fetchSpy.mock.calls.find(
      ([url]) => url === 'https://router.requesty.ai/v1/models'
    );
    expect(catalogCall?.[1]?.headers).toEqual({ Authorization: 'Bearer test-key' });
  });

  it('still returns the catalog without a key when managed policies fail', async () => {
    mockSettings.ai = { requestyApiKey: '' };
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async (input) =>
        String(input).endsWith('/managed')
          ? new Response('', { status: 500 })
          : jsonResponse({ data: [{ id: 'openai/gpt-4o-mini' }] })
      );

    await expect(fetchRequestyModels()).resolves.toEqual([
      { id: 'openai/gpt-4o-mini', name: 'openai/gpt-4o-mini' },
    ]);
    const catalogCall = fetchSpy.mock.calls.find(
      ([url]) => url === 'https://router.requesty.ai/v1/models'
    );
    expect(catalogCall?.[1]?.headers).toEqual({});
  });
});

describe('registry-driven model listing', () => {
  const openAiProviders = (Object.entries(AI_PROVIDERS) as [AiProviderId, AiProvider][]).filter(
    ([, provider]) => provider.protocol === 'openai'
  );

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each(openAiProviders)('%s lists models from its base URL', async (id, provider) => {
    mockSettings.ai = { [provider.apiKeyField]: 'test-key' };

    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockImplementation(async () => Response.json({ data: [] }));

    await fetchModels(id);

    const urls = fetchSpy.mock.calls.map(([url]) => String(url));
    expect(urls).toContain(`${provider.baseUrl}/models`);
  });
});
