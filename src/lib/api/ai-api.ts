import { globalState } from '../store/globalState.ts';

import { resolveMiniMaxEndpoint } from '@/constants/minimax-endpoints.ts';
import {
  MINIMAX_M4,
  MINIMAX_REASONING_EFFORTS,
  supportsMiniMaxReasoningEffort,
} from '@/constants/minimax-models.ts';
import { resolveOllamaEndpoint } from '@/constants/ollama-endpoints.ts';

const GEMINI_ENDPOINT =
  'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent';
const OPENROUTER_ENDPOINT = 'https://openrouter.ai/api/v1/chat/completions';
const UBERLLM_ENDPOINT = 'https://api.uberllm.dev/v1/chat/completions';
const ATLASCLOUD_ENDPOINT = 'https://api.atlascloud.ai/v1/chat/completions';
const MORSE_ENDPOINT = 'https://inference.trymorse.ai/v1/chat/completions';
const WORLDROUTER_ENDPOINT = 'https://inference-api.worldrouter.ai/v1/chat/completions';
const REQUESTY_ENDPOINT = 'https://router.requesty.ai/v1/chat/completions';
const OPENAI_ENDPOINT = 'https://api.openai.com/v1/chat/completions';
const CLAUDE_ENDPOINT = 'https://api.anthropic.com/v1/messages';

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
  activeAiProvider?:
    | 'openrouter'
    | 'gemini'
    | 'openai'
    | 'claude'
    | 'minimax'
    | 'ollama'
    | 'uberllm'
    | 'atlascloud'
    | 'morse'
    | 'worldrouter'
    | 'requesty';
}

type AiProvider = NonNullable<GenerateAiResponseOptions['activeAiProvider']>;
type AiApiKeyField =
  | 'openRouterApiKey'
  | 'geminiApiKey'
  | 'openaiApiKey'
  | 'claudeApiKey'
  | 'minimaxApiKey'
  | 'ollamaApiKey'
  | 'uberllmApiKey'
  | 'atlascloudApiKey'
  | 'morseApiKey'
  | 'worldrouterApiKey'
  | 'requestyApiKey';

const AI_PROVIDER_API_KEYS: Record<AiProvider, AiApiKeyField> = {
  openrouter: 'openRouterApiKey',
  gemini: 'geminiApiKey',
  openai: 'openaiApiKey',
  claude: 'claudeApiKey',
  minimax: 'minimaxApiKey',
  ollama: 'ollamaApiKey',
  uberllm: 'uberllmApiKey',
  atlascloud: 'atlascloudApiKey',
  morse: 'morseApiKey',
  worldrouter: 'worldrouterApiKey',
  requesty: 'requestyApiKey',
};

export type ResolvedMiniMaxEndpoint = ReturnType<typeof resolveMiniMaxEndpoint>;
export type ResolvedOllamaEndpoint = ReturnType<typeof resolveOllamaEndpoint>;

function resolveOpenAiCompatibleEndpoint(
  provider: AiProvider,
  minimaxEndpoint: ResolvedMiniMaxEndpoint | null,
  ollamaEndpoint: ResolvedOllamaEndpoint | null
): string {
  switch (provider) {
    case 'openrouter':
      return OPENROUTER_ENDPOINT;
    case 'uberllm':
      return UBERLLM_ENDPOINT;
    case 'atlascloud':
      return ATLASCLOUD_ENDPOINT;
    case 'morse':
      return MORSE_ENDPOINT;
    case 'worldrouter':
      return WORLDROUTER_ENDPOINT;
    case 'requesty':
      return REQUESTY_ENDPOINT;
    case 'minimax':
      return minimaxEndpoint?.chatUrl ?? OPENAI_ENDPOINT;
    case 'ollama':
      return ollamaEndpoint?.chatUrl ?? OPENAI_ENDPOINT;
    default:
      return OPENAI_ENDPOINT;
  }
}

function buildOpenAiCompatibleHeaders(
  provider: AiProvider,
  apiKey: string
): Record<string, string> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }
  if (provider === 'openrouter') {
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

const parseErrorMessage = (response: Response, errorBody: unknown) =>
  (errorBody as { error?: { message?: string } } | null)?.error?.message ||
  `HTTP ${response.status} ${response.statusText}`;

const parseJsonResponse = async <T>(response: Response, provider: AiProvider): Promise<T> => {
  if (!response.ok) {
    const errorBody = await response.json().catch(() => null);
    const message = parseErrorMessage(response, errorBody);
    throw new AiApiError(message, provider, response.status);
  }

  return response.json();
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

  const activeAiProvider = (ai.activeAiProvider || 'openrouter') as AiProvider;

  // Ollama runs locally (or on a self-hosted server) and needs no API key
  if (activeAiProvider === 'ollama') {
    return true;
  }

  const apiKey = ai[AI_PROVIDER_API_KEYS[activeAiProvider]] || '';

  return Boolean(apiKey);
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
  const apiKey = ai[AI_PROVIDER_API_KEYS[activeAiProvider]] || '';
  const minimaxEndpoint =
    activeAiProvider === 'minimax'
      ? resolveMiniMaxEndpoint(ai.minimaxRegion, ai.minimaxProtocol)
      : null;
  const isMiniMaxM4 = minimaxEndpoint != null && model === MINIMAX_M4;
  const supportsEffort = minimaxEndpoint != null && supportsMiniMaxReasoningEffort(model);
  const effort =
    supportsEffort && MINIMAX_REASONING_EFFORTS.includes(ai.minimaxReasoningEffort)
      ? ai.minimaxReasoningEffort
      : undefined;
  const ollamaEndpoint =
    activeAiProvider === 'ollama' ? resolveOllamaEndpoint(ai.ollamaMode, ai.ollamaBaseUrl) : null;

  if (activeAiProvider !== 'ollama' && !apiKey) {
    throw new AiApiError(
      `No API key provided for ${activeAiProvider}. Please add your ${activeAiProvider.charAt(0).toUpperCase() + activeAiProvider.slice(1)} API key in Settings > AI Assistant.`,
      activeAiProvider as GenerateAiResponseOptions['activeAiProvider']
    );
  }

  let rawResponse: string;

  const isOpenAiCompatible =
    activeAiProvider === 'openai' ||
    activeAiProvider === 'openrouter' ||
    activeAiProvider === 'uberllm' ||
    activeAiProvider === 'atlascloud' ||
    activeAiProvider === 'morse' ||
    activeAiProvider === 'worldrouter' ||
    activeAiProvider === 'requesty' ||
    activeAiProvider === 'ollama' ||
    (activeAiProvider === 'minimax' && minimaxEndpoint?.protocol === 'openai');

  if (isOpenAiCompatible) {
    const messages = buildMessages(prompt, chatMessages, systemContext);
    const response = await fetch(
      resolveOpenAiCompatibleEndpoint(activeAiProvider, minimaxEndpoint, ollamaEndpoint),
      {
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
      }
    );

    const res = await parseJsonResponse<OpenAiChatResponse>(response, activeAiProvider);
    rawResponse = res.choices?.[0]?.message?.content ?? '';
  } else if (activeAiProvider === 'gemini') {
    const response = await fetch(GEMINI_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        contents: buildGeminiMessages(prompt, chatMessages, systemContext),
      }),
    });

    const res = await parseJsonResponse<GeminiResponse>(response, 'gemini');
    rawResponse = res.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  } else if (
    activeAiProvider === 'claude' ||
    (activeAiProvider === 'minimax' && minimaxEndpoint?.protocol === 'anthropic')
  ) {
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
    const endpoint =
      activeAiProvider === 'minimax' && minimaxEndpoint ? minimaxEndpoint.chatUrl : CLAUDE_ENDPOINT;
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
  } else {
    throw new AiApiError('Invalid AI provider configured.', activeAiProvider);
  }

  // Always clean JSON responses to handle any markdown formatting from AI
  rawResponse = rawResponse
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/```$/, '')
    .trim();

  return rawResponse;
}
