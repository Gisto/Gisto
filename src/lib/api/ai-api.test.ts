import { describe, it, expect, vi, beforeEach } from 'vitest';

import { buildMessages, generateAiResponse, isAiAvailable, AiApiError } from './ai-api.ts';

import { AI_PROVIDERS, type AiProvider, type AiProviderId } from '@/constants/ai-providers.ts';

const mockSettings: {
  ai: Record<string, string | number | undefined>;
} = {
  ai: {
    activeAiProvider: 'openrouter',
    openRouterApiKey: 'test-key',
    model: 'test-model',
    temperature: 0.7,
  },
};

vi.mock('@/lib/store/globalState', () => ({
  globalState: {
    getState: () => ({
      settings: mockSettings,
    }),
  },
}));

describe('buildMessages', () => {
  it('returns a single user message when no messages or context provided', () => {
    const result = buildMessages('hello');
    expect(result).toEqual([{ role: 'user', content: 'hello' }]);
  });

  it('maps ChatMessage array to ApiMessage array', () => {
    const messages = [
      { role: 'user' as const, content: 'hi' },
      { role: 'assistant' as const, content: 'hello there' },
    ];
    const result = buildMessages('', messages);
    expect(result).toEqual([
      { role: 'user', content: 'hi' },
      { role: 'assistant', content: 'hello there' },
    ]);
  });

  it('prepends system context when provided', () => {
    const messages = [{ role: 'user' as const, content: 'tell me about this code' }];
    const result = buildMessages('', messages, 'Snippet: foo.js\nconsole.log("hello")');
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({
      role: 'system',
      content: 'Snippet: foo.js\nconsole.log("hello")',
    });
    expect(result[1]).toEqual({ role: 'user', content: 'tell me about this code' });
  });

  it('prepends system context even without messages', () => {
    const result = buildMessages('hello', undefined, 'System context');
    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({ role: 'system', content: 'System context' });
    expect(result[1]).toEqual({ role: 'user', content: 'hello' });
  });

  it('preserves order: system context first, then original messages', () => {
    const messages = [
      { role: 'system' as const, content: 'original system' },
      { role: 'user' as const, content: 'user msg' },
    ];
    const result = buildMessages('', messages, 'new context');
    expect(result).toHaveLength(3);
    expect(result[0]).toEqual({ role: 'system', content: 'new context' });
    expect(result[1]).toEqual({ role: 'system', content: 'original system' });
    expect(result[2]).toEqual({ role: 'user', content: 'user msg' });
  });
});

describe('generateAiResponse', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSettings.ai = {
      activeAiProvider: 'openrouter',
      openRouterApiKey: 'test-key',
      model: 'test-model',
      temperature: 0.7,
    };
  });

  it('throws AiApiError when no API key is configured', async () => {
    mockSettings.ai.openRouterApiKey = '';

    await expect(generateAiResponse({ prompt: 'hello' })).rejects.toThrow(AiApiError);
  });

  it('sends message history to OpenRouter', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ choices: [{ message: { content: 'Hi back' } }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const messages = [
      { role: 'user' as const, content: 'first message' },
      { role: 'assistant' as const, content: 'first response' },
    ];

    const result = await generateAiResponse({ prompt: 'second message', messages });

    expect(result).toBe('Hi back');
    const callBody = JSON.parse(fetchSpy.mock.calls[0][1]?.body as string);
    expect(callBody.messages).toHaveLength(2);
    expect(callBody.messages[0]).toEqual({ role: 'user', content: 'first message' });
    expect(callBody.messages[1]).toEqual({ role: 'assistant', content: 'first response' });

    fetchSpy.mockRestore();
  });

  it('routes Atlas Cloud requests to its OpenAI-compatible endpoint', async () => {
    mockSettings.ai = {
      activeAiProvider: 'atlascloud',
      atlascloudApiKey: 'test-key',
      model: 'deepseek-ai/deepseek-v4-flash',
      temperature: 0.7,
    };
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ choices: [{ message: { content: 'Atlas response' } }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const result = await generateAiResponse({ prompt: 'hello' });

    expect(result).toBe('Atlas response');
    expect(fetchSpy.mock.calls[0][0]).toBe('https://api.atlascloud.ai/v1/chat/completions');
    const headers = fetchSpy.mock.calls[0][1]?.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer test-key');
    const callBody = JSON.parse(fetchSpy.mock.calls[0][1]?.body as string);
    expect(callBody.model).toBe('deepseek-ai/deepseek-v4-flash');

    fetchSpy.mockRestore();
  });

  it('throws AiApiError when no Atlas Cloud API key is configured', async () => {
    mockSettings.ai = { activeAiProvider: 'atlascloud', atlascloudApiKey: '' };

    await expect(generateAiResponse({ prompt: 'hello' })).rejects.toThrow(AiApiError);
  });

  it('sends the selected Kunavo ID with only its own key', async () => {
    mockSettings.ai = {
      activeAiProvider: 'kunavo',
      kunavoApiKey: 'fixture',
      openaiApiKey: 'other-key',
      model: 'claude-sonnet-4-6',
      temperature: 0.2,
    };
    const request = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(Response.json({ choices: [{ message: { content: 'ok' } }] }));
    try {
      await expect(generateAiResponse({ prompt: 'hello' })).resolves.toBe('ok');
      const [url, init] = request.mock.calls[0];
      expect(url).toBe('https://api.kunavo.com/v1/chat/completions');
      expect(init?.method).toBe('POST');
      expect(init?.headers).toEqual({
        'Content-Type': 'application/json',
        Authorization: 'Bearer fixture',
      });
      expect(JSON.parse(String(init?.body)).model).toBe('claude-sonnet-4-6');
    } finally {
      request.mockRestore();
    }
  });

  it('routes Lunomi requests to its OpenAI-compatible endpoint', async () => {
    mockSettings.ai = {
      activeAiProvider: 'lunomi',
      lunomiApiKey: 'test-key',
      model: 'qwen4-35b-a3b-uncensored-nothink',
      temperature: 0.7,
    };
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ choices: [{ message: { content: 'Lunomi response' } }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const result = await generateAiResponse({ prompt: 'hello' });

    expect(result).toBe('Lunomi response');
    expect(fetchSpy.mock.calls[0][0]).toBe('https://api.lunomi.io/v1/chat/completions');
    const headers = fetchSpy.mock.calls[0][1]?.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer test-key');
    const callBody = JSON.parse(fetchSpy.mock.calls[0][1]?.body as string);
    expect(callBody.model).toBe('qwen4-35b-a3b-uncensored-nothink');

    fetchSpy.mockRestore();
  });

  it('throws AiApiError when no Lunomi API key is configured', async () => {
    mockSettings.ai = { activeAiProvider: 'lunomi', lunomiApiKey: '' };

    await expect(generateAiResponse({ prompt: 'hello' })).rejects.toThrow(AiApiError);
  });

  it('routes Morse requests to its OpenAI-compatible endpoint', async () => {
    mockSettings.ai = {
      activeAiProvider: 'morse',
      morseApiKey: 'test-key',
      model: 'z-ai/glm-5.3-flash-uncensored',
      temperature: 0.7,
    };
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ choices: [{ message: { content: 'Morse response' } }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const result = await generateAiResponse({ prompt: 'hello' });

    expect(result).toBe('Morse response');
    expect(fetchSpy.mock.calls[0][0]).toBe('https://inference.trymorse.ai/v1/chat/completions');
    const headers = fetchSpy.mock.calls[0][1]?.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer test-key');
    const callBody = JSON.parse(fetchSpy.mock.calls[0][1]?.body as string);
    expect(callBody.model).toBe('z-ai/glm-5.3-flash-uncensored');

    fetchSpy.mockRestore();
  });

  it('throws AiApiError when no Morse API key is configured', async () => {
    mockSettings.ai = { activeAiProvider: 'morse', morseApiKey: '' };

    await expect(generateAiResponse({ prompt: 'hello' })).rejects.toThrow(AiApiError);
  });

  it('routes WorldRouter requests to its OpenAI-compatible endpoint', async () => {
    mockSettings.ai = {
      activeAiProvider: 'worldrouter',
      worldrouterApiKey: 'test-key',
      model: 'claude-opus-5-5:value-lite',
      temperature: 0.7,
    };
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({ choices: [{ message: { content: 'WorldRouter response' } }] }),
        {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }
      )
    );

    const result = await generateAiResponse({ prompt: 'hello' });

    expect(result).toBe('WorldRouter response');
    expect(fetchSpy.mock.calls[0][0]).toBe(
      'https://inference-api.worldrouter.ai/v1/chat/completions'
    );
    const headers = fetchSpy.mock.calls[0][1]?.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer test-key');
    const callBody = JSON.parse(fetchSpy.mock.calls[0][1]?.body as string);
    expect(callBody.model).toBe('claude-opus-5-5:value-lite');

    fetchSpy.mockRestore();
  });

  it('throws AiApiError when no WorldRouter API key is configured', async () => {
    mockSettings.ai = { activeAiProvider: 'worldrouter', worldrouterApiKey: '' };

    await expect(generateAiResponse({ prompt: 'hello' })).rejects.toThrow(AiApiError);
  });

  it('routes bf16.ai requests to its OpenAI-compatible endpoint with its own key', async () => {
    mockSettings.ai = {
      activeAiProvider: 'bf16',
      bf16ApiKey: 'fixture',
      openaiApiKey: 'other-key',
      model: 'deepseek/deepseek-v4.1-flash-uncensored',
      temperature: 0.2,
    };
    const request = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(Response.json({ choices: [{ message: { content: 'bf16 response' } }] }));
    try {
      await expect(generateAiResponse({ prompt: 'hello' })).resolves.toBe('bf16 response');
      const [url, init] = request.mock.calls[0];
      expect(url).toBe('https://api.bf16.ai/v1/chat/completions');
      expect(init?.method).toBe('POST');
      expect(init?.headers).toEqual({
        'Content-Type': 'application/json',
        Authorization: 'Bearer fixture',
      });
      expect(JSON.parse(String(init?.body)).model).toBe('deepseek/deepseek-v4.1-flash-uncensored');
    } finally {
      request.mockRestore();
    }
  });

  it('throws AiApiError when no bf16.ai API key is configured', async () => {
    mockSettings.ai = { activeAiProvider: 'bf16', bf16ApiKey: '', openaiApiKey: 'other-key' };

    await expect(generateAiResponse({ prompt: 'hello' })).rejects.toThrow(AiApiError);
  });

  it('routes Requesty requests to its OpenAI-compatible endpoint', async () => {
    mockSettings.ai = {
      activeAiProvider: 'requesty',
      requestyApiKey: 'test-key',
      model: 'openai/gpt-4o-mini',
      temperature: 0.7,
    };
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ choices: [{ message: { content: 'Requesty response' } }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const result = await generateAiResponse({ prompt: 'hello' });

    expect(result).toBe('Requesty response');
    expect(fetchSpy.mock.calls[0][0]).toBe('https://router.requesty.ai/v1/chat/completions');
    const headers = fetchSpy.mock.calls[0][1]?.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer test-key');
    const callBody = JSON.parse(fetchSpy.mock.calls[0][1]?.body as string);
    expect(callBody.model).toBe('openai/gpt-4o-mini');

    fetchSpy.mockRestore();
  });

  it('throws AiApiError when no Requesty API key is configured', async () => {
    mockSettings.ai = { activeAiProvider: 'requesty', requestyApiKey: '' };

    await expect(generateAiResponse({ prompt: 'hello' })).rejects.toThrow(AiApiError);
  });

  it('includes system context as system message for OpenRouter', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ choices: [{ message: { content: 'ok' } }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    await generateAiResponse({
      prompt: 'hello',
      systemContext: 'Snippet title: My Code',
    });

    const callBody = JSON.parse(fetchSpy.mock.calls[0][1]?.body as string);
    expect(callBody.messages).toHaveLength(2);
    expect(callBody.messages[0]).toEqual({
      role: 'system',
      content: 'Snippet title: My Code',
    });
    expect(callBody.messages[1]).toEqual({ role: 'user', content: 'hello' });

    fetchSpy.mockRestore();
  });

  it('routes MartLLM requests to its OpenAI-compatible endpoint', async () => {
    mockSettings.ai = {
      activeAiProvider: 'uberllm',
      uberllmApiKey: 'test-key',
      model: 'deepseek/deepseek-v4.1-flash',
      temperature: 0.2,
    };
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ choices: [{ message: { content: 'MartLLM response' } }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const result = await generateAiResponse({ prompt: 'hello' });

    expect(result).toBe('MartLLM response');
    expect(fetchSpy.mock.calls[0][0]).toBe('https://api.martllm.com/v1/chat/completions');
    const headers = fetchSpy.mock.calls[0][1]?.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer test-key');
    const callBody = JSON.parse(fetchSpy.mock.calls[0][1]?.body as string);
    expect(callBody.model).toBe('deepseek/deepseek-v4.1-flash');

    fetchSpy.mockRestore();
  });

  it('throws AiApiError when no MartLLM API key is configured', async () => {
    mockSettings.ai = { activeAiProvider: 'uberllm', uberllmApiKey: '' };

    await expect(generateAiResponse({ prompt: 'hello' })).rejects.toThrow(AiApiError);
  });

  it('names Gisto to TrustedRouter', async () => {
    mockSettings.ai = {
      activeAiProvider: 'trustedrouter',
      trustedrouterApiKey: 'fixture',
      model: 'deepseek/deepseek-v4-flash',
      temperature: 0.2,
    };
    const request = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(Response.json({ choices: [{ message: { content: 'ok' } }] }));
    try {
      await expect(generateAiResponse({ prompt: 'hello' })).resolves.toBe('ok');
      const [url, init] = request.mock.calls[0];
      expect(url).toBe('https://api.trustedrouter.com/v1/chat/completions');
      expect(init?.headers).toEqual({
        'Content-Type': 'application/json',
        Authorization: 'Bearer fixture',
        'HTTP-Referer': window.location.origin,
        'X-Title': 'Gisto',
      });
    } finally {
      request.mockRestore();
    }
  });

  it('routes Xindu requests to its OpenAI-compatible endpoint with its own key', async () => {
    mockSettings.ai = {
      activeAiProvider: 'xindu',
      xinduApiKey: 'fixture-xindu-key',
      openaiApiKey: 'other-key',
      model: 'claude-sonnet-4-6',
      temperature: 0.2,
    };
    const request = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(Response.json({ choices: [{ message: { content: 'Xindu response' } }] }));
    try {
      await expect(generateAiResponse({ prompt: 'hello' })).resolves.toBe('Xindu response');
      const [url, init] = request.mock.calls[0];
      expect(url).toBe('https://xindu.xyz/v1/chat/completions');
      expect(init?.method).toBe('POST');
      expect(init?.headers).toEqual({
        'Content-Type': 'application/json',
        Authorization: 'Bearer fixture-xindu-key',
      });
      expect(JSON.parse(String(init?.body)).model).toBe('claude-sonnet-4-6');
    } finally {
      request.mockRestore();
    }
  });

  it('throws AiApiError when no Xindu API key is configured', async () => {
    mockSettings.ai = { activeAiProvider: 'xindu', xinduApiKey: '', openaiApiKey: 'other-key' };

    await expect(generateAiResponse({ prompt: 'hello' })).rejects.toThrow(AiApiError);
  });

  it('throws AiApiError when an OpenAI-compatible gateway returns HTTP 200 with an error envelope', async () => {
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({
          error: { message: 'Provider returned error: quota exceeded', code: 429 },
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    try {
      await expect(generateAiResponse({ prompt: 'hello' })).rejects.toMatchObject({
        name: 'AiApiError',
        message: 'Provider returned error: quota exceeded',
        provider: 'openrouter',
        statusCode: 429,
      });
    } finally {
      fetchSpy.mockRestore();
    }
  });

  it('surfaces string error payloads on HTTP 200 and non-2xx gateway responses', async () => {
    const okErrorSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'Upstream gateway timeout' }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    await expect(generateAiResponse({ prompt: 'hello' })).rejects.toThrow(
      'Upstream gateway timeout'
    );
    okErrorSpy.mockRestore();

    const unauthorizedSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'Invalid API token' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    );
    await expect(generateAiResponse({ prompt: 'hello' })).rejects.toMatchObject({
      name: 'AiApiError',
      message: 'Invalid API token',
      statusCode: 401,
    });
    unauthorizedSpy.mockRestore();
  });

  it('normalizes trailing slashes in provider baseUrl before appending chat endpoint path', async () => {
    const originalBaseUrl = AI_PROVIDERS.openrouter.baseUrl;
    AI_PROVIDERS.openrouter.baseUrl = 'https://openrouter.ai/api/v1///';
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(Response.json({ choices: [{ message: { content: 'normalized' } }] }));

    try {
      await expect(generateAiResponse({ prompt: 'hello' })).resolves.toBe('normalized');
      expect(fetchSpy.mock.calls[0][0]).toBe('https://openrouter.ai/api/v1/chat/completions');
    } finally {
      AI_PROVIDERS.openrouter.baseUrl = originalBaseUrl;
      fetchSpy.mockRestore();
    }
  });

  it('sends system as separate field for Claude', async () => {
    mockSettings.ai = {
      activeAiProvider: 'claude',
      claudeApiKey: 'sk-ant-test',
      model: 'claude-3-opus',
      temperature: 0.7,
    };

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ content: [{ text: 'Understood.' }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    await generateAiResponse({
      prompt: 'analyze this',
      systemContext: 'Code context here',
    });

    const callBody = JSON.parse(fetchSpy.mock.calls[0][1]?.body as string);
    expect(callBody.system).toBe('Code context here');
    expect(callBody.messages).toHaveLength(1);
    expect(callBody.messages[0].role).toBe('user');

    fetchSpy.mockRestore();
  });

  it('routes Gemini requests to the Google endpoint with the key header', async () => {
    mockSettings.ai = {
      activeAiProvider: 'gemini',
      geminiApiKey: 'test-key',
      model: 'gemini-2.0-flash',
      temperature: 0.7,
    };
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValue(
        new Response(
          JSON.stringify({ candidates: [{ content: { parts: [{ text: 'Gemini response' }] } }] }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        )
      );

    const result = await generateAiResponse({ prompt: 'hello', systemContext: 'Be brief.' });

    expect(result).toBe('Gemini response');
    expect(fetchSpy.mock.calls[0][0]).toBe(
      'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent'
    );
    const headers = fetchSpy.mock.calls[0][1]?.headers as Record<string, string>;
    expect(headers['x-goog-api-key']).toBe('test-key');
    const body = JSON.parse(fetchSpy.mock.calls[0][1]?.body as string);
    expect(body.contents[0]).toEqual({ role: 'user', parts: [{ text: 'Be brief.' }] });

    fetchSpy.mockRestore();
  });

  it.each([
    {
      name: 'global OpenAI-compatible',
      region: 'global_en',
      protocol: 'openai',
      endpoint: 'https://api.minimax.io/v1/chat/completions',
    },
    {
      name: 'China OpenAI-compatible',
      region: 'cn_zh',
      protocol: 'openai',
      endpoint: 'https://api.minimaxi.com/v1/chat/completions',
    },
    {
      name: 'global Anthropic-compatible',
      region: 'global_en',
      protocol: 'anthropic',
      endpoint: 'https://api.minimax.io/anthropic/v1/messages',
    },
    {
      name: 'China Anthropic-compatible',
      region: 'cn_zh',
      protocol: 'anthropic',
      endpoint: 'https://api.minimaxi.com/anthropic/v1/messages',
    },
  ])(
    'routes MiniMax requests through the $name endpoint',
    async ({ region, protocol, endpoint }) => {
      mockSettings.ai = {
        activeAiProvider: 'minimax',
        minimaxApiKey: 'test-key',
        minimaxRegion: region,
        minimaxProtocol: protocol,
        model: 'MiniMax-M3',
        minimaxReasoningEffort: 'high',
        temperature: 0.7,
      };

      const responseBody =
        protocol === 'anthropic'
          ? {
              content: [
                { type: 'thinking', thinking: 'Internal reasoning' },
                { type: 'text', text: 'MiniMax response' },
              ],
            }
          : { choices: [{ message: { content: 'MiniMax response' } }] };
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(JSON.stringify(responseBody), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );

      const result = await generateAiResponse({
        prompt: 'hello',
        systemContext: 'Follow the requested format.',
      });

      expect(result).toBe('MiniMax response');
      expect(fetchSpy.mock.calls[0][0]).toBe(endpoint);
      const request = fetchSpy.mock.calls[0][1];
      const headers = request?.headers as Record<string, string>;
      const callBody = JSON.parse(request?.body as string);
      expect(callBody.model).toBe('MiniMax-M3');
      expect(callBody.temperature).toBe(0.7);
      expect(callBody.reasoning_effort).toBeUndefined();
      expect(callBody.output_config).toBeUndefined();
      if (protocol === 'anthropic') {
        expect(headers['x-api-key']).toBe('test-key');
        expect(callBody.system).toBe('Follow the requested format.');
        expect(callBody.max_tokens).toBe(4096);
      } else {
        expect(headers.Authorization).toBe('Bearer test-key');
        expect(callBody.messages[0]).toEqual({
          role: 'system',
          content: 'Follow the requested format.',
        });
      }

      fetchSpy.mockRestore();
    }
  );

  it.each([
    { protocol: 'openai' as const, response: { choices: [{ message: { content: 'ok' } }] } },
    { protocol: 'anthropic' as const, response: { content: [{ type: 'text', text: 'ok' }] } },
  ])(
    'preserves image and video blocks for MiniMax $protocol requests',
    async ({ protocol, response }) => {
      mockSettings.ai = {
        activeAiProvider: 'minimax',
        minimaxApiKey: 'test-key',
        minimaxRegion: 'global_en',
        minimaxProtocol: protocol,
        model: 'MiniMax-M3',
        temperature: 0.7,
      };
      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
        new Response(JSON.stringify(response), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      );
      const content = [
        { type: 'text' as const, text: 'Describe these assets.' },
        { type: 'image_url' as const, image_url: { url: 'https://example.com/image.png' } },
        { type: 'video_url' as const, video_url: { url: 'https://example.com/video.mp4' } },
      ];

      await generateAiResponse({ prompt: 'fallback', messages: [{ role: 'user', content }] });

      const body = JSON.parse(fetchSpy.mock.calls[0][1]?.body as string);
      const sent = protocol === 'anthropic' ? body.messages[0].content : body.messages[0].content;
      expect(sent).toEqual(content);
      fetchSpy.mockRestore();
    }
  );

  it.each(['openai', 'anthropic'])(
    'sends reasoning effort for MiniMax Flash over %s',
    async (protocol) => {
      mockSettings.ai = {
        activeAiProvider: 'minimax',
        minimaxApiKey: 'test-key',
        minimaxProtocol: protocol,
        minimaxReasoningEffort: 'xhigh',
        model: 'MiniMax-M3.1-Flash',
        temperature: 0.7,
      };

      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json({}));
      await generateAiResponse({ prompt: 'hello' });
      const body = JSON.parse(fetchSpy.mock.calls[0][1]?.body as string);
      expect(body.temperature).toBeUndefined();
      expect(body.reasoning_effort).toBe(protocol === 'openai' ? 'xhigh' : undefined);
      expect(body.output_config).toEqual(
        protocol === 'anthropic' ? { effort: 'xhigh' } : undefined
      );
      fetchSpy.mockRestore();
    }
  );

  describe.each(['openai', 'anthropic'])('MiniMax-M4 over %s', (protocol) => {
    it.each(['low', 'medium', 'high', 'xhigh', 'max', undefined, 'none'])(
      'encodes effort %s and media for the selected protocol',
      async (effort) => {
        mockSettings.ai = {
          activeAiProvider: 'minimax',
          minimaxApiKey: 'test-key',
          minimaxRegion: 'cn_zh',
          minimaxProtocol: protocol,
          minimaxReasoningEffort: effort,
          model: 'MiniMax-M4',
          temperature: 0.7,
        };
        const response =
          protocol === 'openai'
            ? { choices: [{ message: { content: 'OK' } }] }
            : {
                content: [
                  { type: 'thinking', thinking: 'reasoning' },
                  { type: 'text', text: 'OK' },
                ],
              };
        const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(Response.json(response));
        const img = 'data:image/png;base64,AQID';
        const video = 'https://example.com/clip.mp4';
        const result = await generateAiResponse({
          prompt: '',
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: 'Describe the media.' },
                { type: 'image_url', image_url: { url: img, detail: 'auto' } },
                { type: 'video_url', video_url: { url: video } },
              ],
            },
          ],
        });
        expect(result).toBe('OK');
        const body = JSON.parse(fetchSpy.mock.calls[0][1]?.body as string);
        const selectedEffort = effort === 'none' ? undefined : effort;
        expect(body.model).toBe('MiniMax-M4');
        expect(body.temperature).toBeUndefined();
        expect(body.thinking).toBeUndefined();
        expect(body.reasoning_effort).toBe(protocol === 'openai' ? selectedEffort : undefined);
        expect(body.output_config).toEqual(
          protocol === 'anthropic' && selectedEffort ? { effort: selectedEffort } : undefined
        );
        expect(body.messages[0].content).toEqual([
          { type: 'text', text: 'Describe the media.' },
          ...(protocol === 'anthropic'
            ? [
                {
                  type: 'image',
                  source: { type: 'base64', media_type: 'image/png', data: 'AQID' },
                },
                { type: 'video', source: { type: 'url', url: video } },
              ]
            : [
                { type: 'image_url', image_url: { url: img } },
                { type: 'video_url', video_url: { url: video } },
              ]),
        ]);
        fetchSpy.mockRestore();
      }
    );
  });

  it('cleans JSON code fences from response', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(
        JSON.stringify({ choices: [{ message: { content: '```json\n{"key": "value"}\n```' } }] }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      )
    );

    const result = await generateAiResponse({ prompt: 'generate json' });
    expect(result).toBe('{"key": "value"}');
  });

  it('routes OpenAI-compatible requests to the local Ollama server', async () => {
    mockSettings.ai = {
      activeAiProvider: 'ollama',
      ollamaMode: 'local',
      model: 'llama3.2',
      temperature: 0.7,
    };

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ choices: [{ message: { content: 'Local response' } }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const result = await generateAiResponse({ prompt: 'hello', systemContext: 'Be concise.' });

    expect(result).toBe('Local response');
    expect(fetchSpy.mock.calls[0][0]).toBe('http://localhost:11434/v1/chat/completions');
    const request = fetchSpy.mock.calls[0][1];
    let headers: Record<string, string>;
    if (request && typeof request === 'object' && 'headers' in request) {
      headers = (request as { headers: Record<string, string> }).headers;
    } else {
      headers = {};
    }
    expect(headers.Authorization).toBeUndefined();
    const callBody = JSON.parse(request?.body as string);
    expect(callBody.model).toBe('llama3.2');
    expect(callBody.messages[0]).toEqual({ role: 'system', content: 'Be concise.' });

    fetchSpy.mockRestore();
  });

  it('routes OpenAI-compatible requests to a remote Ollama server', async () => {
    mockSettings.ai = {
      activeAiProvider: 'ollama',
      ollamaMode: 'remote',
      ollamaBaseUrl: 'http://192.168.1.10:11434/',
      ollamaApiKey: 'optional-token',
      model: 'llama3.1',
      temperature: 0.7,
    };

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ choices: [{ message: { content: 'Remote response' } }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const result = await generateAiResponse({ prompt: 'hello' });

    expect(result).toBe('Remote response');
    expect(fetchSpy.mock.calls[0][0]).toBe('http://192.168.1.10:11434/v1/chat/completions');
    const headers = fetchSpy.mock.calls[0][1]?.headers as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer optional-token');

    fetchSpy.mockRestore();
  });

  it('does not require an API key for Ollama', async () => {
    mockSettings.ai = {
      activeAiProvider: 'ollama',
      ollamaMode: 'local',
      model: 'llama3.2',
      temperature: 0.7,
    };

    vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify({ choices: [{ message: { content: 'ok' } }] }), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    await expect(generateAiResponse({ prompt: 'hello' })).resolves.toBe('ok');
  });
});

describe('isAiAvailable', () => {
  beforeEach(() => {
    mockSettings.ai = {
      activeAiProvider: 'openrouter',
      openRouterApiKey: 'test-key',
      model: 'test-model',
      temperature: 0.7,
    };
  });

  it('returns false without a configured API key', () => {
    mockSettings.ai = { activeAiProvider: 'openrouter', openRouterApiKey: '' };
    expect(isAiAvailable()).toBe(false);
  });

  it('returns true when an API key is configured', () => {
    expect(isAiAvailable()).toBe(true);
  });

  it('returns true for Ollama even without an API key', () => {
    mockSettings.ai = { activeAiProvider: 'ollama', ollamaMode: 'local' };
    expect(isAiAvailable()).toBe(true);
  });
});

const registryProviders = Object.entries(AI_PROVIDERS) as [AiProviderId, AiProvider][];

describe('registry-driven routing', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it.each(registryProviders)(
    '%s routes to a valid endpoint with the expected auth',
    async (id, provider) => {
      const apiKey = 'test-key';
      mockSettings.ai = {
        activeAiProvider: id,
        ...(provider.requiresApiKey === false ? {} : { [provider.apiKeyField]: apiKey }),
        model: 'test-model',
        temperature: 0.7,
        minimaxRegion: 'global_en',
        minimaxProtocol: 'openai',
        ollamaMode: 'local',
      };

      const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async () =>
        Response.json({
          choices: [{ message: { content: 'ok' } }],
          content: [{ type: 'text', text: 'ok' }],
          candidates: [{ content: { parts: [{ text: 'ok' }] } }],
        })
      );

      await expect(generateAiResponse({ prompt: 'hello' })).resolves.toBe('ok');

      const [url, init] = fetchSpy.mock.calls[0];
      const headers = (init?.headers ?? {}) as Record<string, string>;

      if (provider.protocol === 'gemini') {
        expect(String(url)).toContain('generativelanguage.googleapis.com');
        expect(headers['x-goog-api-key']).toBe(apiKey);
      } else if (provider.protocol === 'anthropic') {
        expect(String(url)).toBe(`${provider.baseUrl}/v1/messages`);
        expect(headers['x-api-key']).toBe(apiKey);
      } else if (provider.protocol === 'minimax') {
        expect(String(url)).toBe('https://api.minimax.io/v1/chat/completions');
        expect(headers.Authorization).toBe(`Bearer ${apiKey}`);
      } else if (provider.protocol === 'ollama') {
        expect(String(url)).toBe('http://localhost:11434/v1/chat/completions');
        expect(headers.Authorization).toBeUndefined();
      } else {
        expect(String(url)).toBe(`${provider.baseUrl}/chat/completions`);
        expect(headers.Authorization).toBe(`Bearer ${apiKey}`);
      }

      fetchSpy.mockRestore();
    }
  );
});

describe('registry-driven availability', () => {
  it.each(registryProviders)('%s availability follows requiresApiKey', (id, provider) => {
    mockSettings.ai = { activeAiProvider: id };
    expect(isAiAvailable()).toBe(provider.requiresApiKey === false);

    mockSettings.ai = { activeAiProvider: id, [provider.apiKeyField]: 'test-key' };
    expect(isAiAvailable()).toBe(true);
  });
});
