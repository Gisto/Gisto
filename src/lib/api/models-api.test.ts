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
  fetchLiteLLMModels,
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

describe('fetchLiteLLMModels', () => {
  const modelInfo = {
    data: [
      {
        model_name: 'gpt-4.1-mini',
        litellm_params: { model: 'azure/gpt-4.1-mini' },
        model_info: {
          mode: 'chat',
          max_input_tokens: 1047576,
          input_cost_per_token: 4e-7,
          output_cost_per_token: 1.6e-6,
        },
      },
      // Second deployment of the same alias behind the proxy's load balancer.
      {
        model_name: 'gpt-4.1-mini',
        litellm_params: { model: 'openai/gpt-4.1-mini' },
        model_info: { mode: 'chat' },
      },
      { model_name: 'emb-small', model_info: { mode: 'embedding' } },
      { model_name: 'dall-e', model_info: { mode: 'image_generation' } },
      {
        model_name: 'local-llama',
        litellm_params: { model: 'ollama/llama3.2' },
        model_info: { input_cost_per_token: 0, output_cost_per_token: 0 },
      },
      { model_name: 'custom-model', model_info: null },
    ],
  };

  beforeEach(() => {
    mockSettings.ai = {};
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('lists chat models from /model/info on the default local proxy', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(modelInfo));

    await expect(fetchLiteLLMModels()).resolves.toEqual([
      {
        id: 'gpt-4.1-mini',
        name: 'gpt-4.1-mini',
        contextLength: 1047576,
        pricing: { prompt: 4e-7, completion: 1.6e-6 },
        isFree: false,
      },
      {
        id: 'local-llama',
        name: 'local-llama',
        pricing: { prompt: 0, completion: 0 },
        isFree: true,
      },
      { id: 'custom-model', name: 'custom-model' },
    ]);
    expect(fetchSpy).toHaveBeenCalledTimes(1);
    expect(fetchSpy.mock.calls[0][0]).toBe('http://localhost:4000/model/info');
    expect(fetchSpy.mock.calls[0][1]?.headers).toEqual({});
  });

  it('uses the configured proxy URL and virtual key', async () => {
    mockSettings.ai = {
      litellmBaseUrl: 'https://llm.example.com/v1/',
      litellmApiKey: 'sk-litellm-virtual',
    };
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(modelInfo));

    await fetchLiteLLMModels();

    expect(fetchSpy.mock.calls[0][0]).toBe('https://llm.example.com/model/info');
    expect(fetchSpy.mock.calls[0][1]?.headers).toEqual({
      Authorization: 'Bearer sk-litellm-virtual',
    });
  });

  it('falls back to /v1/models when /model/info is unavailable', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(new Response(null, { status: 404 }))
      .mockResolvedValueOnce(Response.json({ data: [{ id: 'gpt-4.1-mini' }, { id: 'claude' }] }));

    await expect(fetchModels('litellm')).resolves.toEqual([
      { id: 'gpt-4.1-mini', name: 'gpt-4.1-mini' },
      { id: 'claude', name: 'claude' },
    ]);
    expect(fetchSpy.mock.calls[1][0]).toBe('http://localhost:4000/v1/models');
  });

  it('throws when the proxy rejects the key on both routes', async () => {
    mockSettings.ai = { litellmApiKey: 'sk-wrong' };
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 401 }));

    await expect(fetchLiteLLMModels()).rejects.toThrow('LiteLLM API error: 401');
  });

  it('throws when the proxy is unreachable', async () => {
    vi.spyOn(globalThis, 'fetch').mockRejectedValue(new TypeError('Failed to fetch'));

    await expect(fetchLiteLLMModels()).rejects.toThrow('Failed to fetch');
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

  it('fetches and maps models from the UberLLM endpoint', async () => {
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
    expect(fetchSpy.mock.calls[0][0]).toBe('https://api.uberllm.dev/v1/models');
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
    const request = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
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
