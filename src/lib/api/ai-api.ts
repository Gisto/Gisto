import { globalState } from '../store/globalState.ts';

import {
  AI_PROVIDERS,
  type AiProtocol,
  type AiProvider as AiProviderConfig,
  type AiProviderId,
} from '@/constants/ai-providers.ts';
import { resolveMiniMaxEndpoint } from '@/constants/minimax-endpoints.ts';
import {
  MINIMAX_M4,
  MINIMAX_REASONING_EFFORTS,
  supportsMiniMaxReasoningEffort,
} from '@/constants/minimax-models.ts';
import { resolveOllamaEndpoint } from '@/constants/ollama-endpoints.ts';

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
const OPENAI_ENDPOINT = 'https://api.openai.com/v1/chat/completions';

export interface ChatMessage {
  role: 'user' | 'assistant' | 'system';
  content: ChatContent;
}

/** Content blocks accepted by OpenAI-compatible multimodal endpoints. */
export type ChatContent =
  | string
  | Array<
      | { type: 'text'; text: string }
      | { type: 'image_url'; image_url: { url: string; detail?: 'auto' | 'low' | 'high' } }
      | { type: 'video_url'; video_url: { url: string } }
    >;

export interface GenerateAiResponseOptions {
  prompt: string;
  messages?: ChatMessage[];
  systemContext?: string;
  model?: string;
  temperature?: number;
  activeAiProvider?: AiProviderId;
}

type AiProvider = NonNullable<GenerateAiResponseOptions['activeAiProvider']>;

export type ResolvedMiniMaxEndpoint = ReturnType<typeof resolveMiniMaxEndpoint>;
export type ResolvedOllamaEndpoint = ReturnType<typeof resolveOllamaEndpoint>;

function resolveChatEndpoint(
  provider: AiProviderConfig,
  minimaxEndpoint: ResolvedMiniMaxEndpoint | null,
  ollamaEndpoint: ResolvedOllamaEndpoint | null
): string {
  const baseUrl = (provider.baseUrl ?? '').replace(/\/+$/, '');
  switch (provider.protocol) {
    case 'gemini':
      return GEMINI_ENDPOINT;
    case 'anthropic':
      return `${baseUrl}/v1/messages`;
    case 'minimax':
      return minimaxEndpoint?.chatUrl ?? OPENAI_ENDPOINT;
    case 'ollama':
      return ollamaEndpoint?.chatUrl ?? OPENAI_ENDPOINT;
    default:
      return `${baseUrl}/chat/completions`;
  }
}

function buildOpenAiCompatibleHeaders(
  providerId: AiProvider,
  apiKey: string
): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }
  if (providerId === 'openrouter' || providerId === 'trustedrouter') {
    headers['HTTP-Referer'] = window.location.origin;
    headers['X-Title'] = 'Gisto';
  }
  return headers;
}

type OpenAiChatResponse = {
  choices?: Array<{ message?: { content?: string } }>;
};

type GeminiResponse = {
  candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
};

type AnthropicChatResponse = {
  content?: Array<{ type?: string; text?: string }>;
};

function extractEmbeddedError(body: unknown): { message: string; statusCode?: number } | null {
  if (!body || typeof body !== 'object') return null;
  const err = (body as Record<string, unknown>).error;
  if (!err) return null;

  if (typeof err === 'string' && err.trim()) {
    return { message: err.trim() };
  }

  if (typeof err === 'object') {
    const errObj = err as Record<string, unknown>;
    let message = 'Upstream API error';
    if (typeof errObj.message === 'string' && errObj.message.trim()) {
      message = errObj.message.trim();
    } else if (typeof errObj.type === 'string' && errObj.type.trim()) {
      message = errObj.type.trim();
    }

    const rawCode = errObj.code ?? errObj.status;
    let statusCode: number | undefined;
    if (
      typeof rawCode === 'number' &&
      Number.isInteger(rawCode) &&
      rawCode >= 400 &&
      rawCode < 600
    ) {
      statusCode = rawCode;
    }
    return { message, statusCode };
  }

  return null;
}

const parseErrorMessage = (response: Response, errorBody: unknown) => {
  const embedded = extractEmbeddedError(errorBody);
  if (embedded) return embedded.message;
  const topMessage = (errorBody as { message?: unknown } | null)?.message;
  if (typeof topMessage === 'string' && topMessage.trim()) return topMessage.trim();
  return `HTTP ${response.status} ${response.statusText}`.trim();
};

const parseJsonResponse = async <T>(response: Response, provider: AiProvider): Promise<T> => {
  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    const message = parseErrorMessage(response, errorBody);
    throw new AiApiError(message, provider, response.status);
  }

  const body = (await response.json()) as unknown;
  const embedded = extractEmbeddedError(body);
  if (embedded) {
    throw new AiApiError(embedded.message, provider, embedded.statusCode ?? response.status);
  }

  return body as T;
};

export class AiApiError extends Error {
  constructor(
    message: string,
    public readonly provider: GenerateAiResponseOptions['activeAiProvider'],
    public readonly statusCode?: number
  ) {
    super(message);
    this.name = 'AiApiError';
  }
}

/**
 * Check if an AI provider is available
 */
export function isAiAvailable(): boolean {
  const { ai } = globalState.getState().settings;

  const provider = AI_PROVIDERS[(ai.activeAiProvider || 'openrouter') as string];
  if (!provider) return false;
  if (provider.requiresApiKey === false) return true;

  return Boolean(ai[provider.apiKeyField] || '');
}

type ApiMessage = { role: 'user' | 'assistant' | 'system'; content: ChatContent };

export function buildMessages(
  prompt: string,
  messages?: ChatMessage[],
  systemContext?: string
): ApiMessage[] {
  const base: ApiMessage[] =
    messages && messages.length > 0
      ? messages.map((m) => ({ role: m.role as ApiMessage['role'], content: m.content }))
      : [{ role: 'user', content: prompt }];
  if (systemContext) {
    base.unshift({ role: 'system', content: systemContext });
  }
  return base;
}

function contentToText(content: ChatContent): string {
  if (typeof content === 'string') return content;
  return content
    .filter((block): block is { type: 'text'; text: string } => block.type === 'text')
    .map((block) => block.text)
    .join('\n');
}

function miniMaxM4Content(content: ChatContent, protocol: 'openai' | 'anthropic') {
  if (typeof content === 'string') return content;
  return content.map((part) => {
    if (part.type === 'text') return part;
    if (protocol === 'openai') {
      return part.type === 'image_url' && part.image_url.detail === 'auto'
        ? { type: 'image_url', image_url: { url: part.image_url.url } }
        : part;
    }
    const media = part.type === 'image_url' ? part.image_url : part.video_url;
    const encoded = /^data:([^;,]+);base64,/.exec(media.url);
    const source = encoded
      ? { type: 'base64', media_type: encoded[1], data: media.url.slice(encoded[0].length) }
      : { type: 'url', url: media.url };
    const detail = part.type === 'image_url' ? part.image_url.detail : undefined;
    return {
      type: part.type === 'image_url' ? 'image' : 'video',
      source: { ...source, ...(detail && detail !== 'auto' && { detail }) },
    };
  });
}

function buildGeminiMessages(prompt: string, messages?: ChatMessage[], systemContext?: string) {
  const base =
    messages && messages.length > 0
      ? messages.map((m) => ({
          role: m.role === 'assistant' ? 'model' : 'user',
          parts: [{ text: contentToText(m.content) }],
        }))
      : [{ parts: [{ text: prompt }] }];
  if (systemContext) {
    base.unshift({ role: 'user', parts: [{ text: systemContext }] });
  }
  return base;
}

export async function generateAiResponse(options: GenerateAiResponseOptions): Promise<string> {
  const {
    prompt,
    messages: chatMessages,
    systemContext,
    model: overrideModel,
    temperature: overrideTemperature,
  } = options;

  const { ai } = globalState.getState().settings;
  const model = overrideModel ?? ai.model;
  const temperature = overrideTemperature ?? ai.temperature;

  // Get the active provider and its API key
  const activeAiProvider = (ai.activeAiProvider || 'openrouter') as AiProvider;
  const provider = AI_PROVIDERS[activeAiProvider];
  if (!provider) {
    throw new AiApiError('Invalid AI provider configured.', activeAiProvider);
  }
  const apiKey = ai[provider.apiKeyField] || '';
  const minimaxEndpoint =
    provider.protocol === 'minimax'
      ? resolveMiniMaxEndpoint(ai.minimaxRegion, ai.minimaxProtocol)
      : null;
  const isMiniMaxM4 = minimaxEndpoint != null && model === MINIMAX_M4;
  const supportsEffort = minimaxEndpoint != null && supportsMiniMaxReasoningEffort(model);
  const effort =
    supportsEffort && MINIMAX_REASONING_EFFORTS.includes(ai.minimaxReasoningEffort)
      ? ai.minimaxReasoningEffort
      : undefined;
  const ollamaEndpoint =
    provider.protocol === 'ollama' ? resolveOllamaEndpoint(ai.ollamaMode, ai.ollamaBaseUrl) : null;

  if (provider.requiresApiKey !== false && !apiKey) {
    throw new AiApiError(
      `No API key provided for ${activeAiProvider}. Please add your ${provider.label} API key in Settings > AI Assistant.`,
      activeAiProvider
    );
  }

  let wireProtocol: AiProtocol = provider.protocol;
  if (provider.protocol === 'minimax') {
    wireProtocol = minimaxEndpoint?.protocol ?? 'openai';
  } else if (provider.protocol === 'ollama') {
    wireProtocol = 'openai';
  }

  let rawResponse: string;

  if (wireProtocol === 'openai') {
    const messages = buildMessages(prompt, chatMessages, systemContext);
    const response = await fetch(resolveChatEndpoint(provider, minimaxEndpoint, ollamaEndpoint), {
      method: 'POST',
      headers: buildOpenAiCompatibleHeaders(activeAiProvider, apiKey),
      body: JSON.stringify({
        model,
        messages: isMiniMaxM4
          ? messages.map((m) => ({ ...m, content: miniMaxM4Content(m.content, 'openai') }))
          : messages,
        temperature: supportsEffort ? undefined : temperature,
        reasoning_effort: effort,
      }),
    });

    const res = await parseJsonResponse<OpenAiChatResponse>(response, activeAiProvider);
    rawResponse = res.choices?.[0]?.message?.content ?? '';
  } else if (wireProtocol === 'gemini') {
    const response = await fetch(resolveChatEndpoint(provider, minimaxEndpoint, ollamaEndpoint), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: buildGeminiMessages(prompt, chatMessages, systemContext),
      }),
    });

    const res = await parseJsonResponse<GeminiResponse>(response, activeAiProvider);
    rawResponse = res.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  } else {
    const anthropicMessages = buildMessages(prompt, chatMessages, systemContext);
    const anthropicSystem =
      anthropicMessages
        .filter((m) => m.role === 'system')
        .map((m) => contentToText(m.content))
        .join('\n') || undefined;
    const anthropicBody: Record<string, unknown> = {
      model,
      max_tokens: 4096,
      messages: anthropicMessages
        .filter((m) => m.role !== 'system')
        .map((m) =>
          isMiniMaxM4 ? { ...m, content: miniMaxM4Content(m.content, 'anthropic') } : m
        ),
      temperature: supportsEffort ? undefined : temperature,
      ...(effort && { output_config: { effort } }),
    };
    if (anthropicSystem) {
      anthropicBody.system = anthropicSystem;
    }
    const endpoint = resolveChatEndpoint(provider, minimaxEndpoint, ollamaEndpoint);
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify(anthropicBody),
    });

    const res = await parseJsonResponse<AnthropicChatResponse>(response, activeAiProvider);
    rawResponse =
      res.content?.find((block) => block.type === 'text')?.text ??
      res.content?.find((block) => block.text)?.text ??
      '';
  }

  // Always clean JSON responses to handle any markdown formatting from AI
  rawResponse = rawResponse
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/```$/, '')
    .trim();

  return rawResponse;
}
