import { AI_PROVIDERS } from '@/constants/ai-providers.ts';
import { resolveLiteLLMEndpoint } from '@/constants/litellm-endpoints.ts';
import { resolveMiniMaxEndpoint } from '@/constants/minimax-endpoints.ts';
import { MINIMAX_TEXT_MODELS } from '@/constants/minimax-models.ts';
import { resolveOllamaEndpoint } from '@/constants/ollama-endpoints.ts';
import { t } from '@/lib/i18n';
import { globalState } from '@/lib/store/globalState.ts';

type ModelInfo = {
  id: string;
  name: string;
  isPreset?: boolean;
  description?: string;
  pricing?: { prompt: number; completion: number };
  contextLength?: number;
  isFree?: boolean;
};

type ModelListEntry = Record<string, unknown>;

type RawModelList = { data?: ModelListEntry[]; models?: ModelListEntry[] };

function getApiKey(provider: string): string | null {
  const config = AI_PROVIDERS[provider];
  if (!config) return null;

  const { ai } = globalState.getState().settings;
  const val = (ai as Record<string, unknown>)[config.apiKeyField];
  return typeof val === 'string' ? val : null;
}

function mapModelList(list: ModelListEntry[], includeDetails: boolean): ModelInfo[] {
  const mapped: (ModelInfo | null)[] = list.map((m) => {
    const id = (m.id ?? m.model) as string | undefined;
    if (typeof id !== 'string' || !id) return null;

    const name = ((m.name ?? m.display_name) as string) || id;

    if (!includeDetails) {
      return { id, name };
    }

    return {
      id,
      name,
      description: m.description as string | undefined,
      pricing: m.pricing as { prompt: number; completion: number } | undefined,
      contextLength: m.context_length as number | undefined,
      isFree:
        String(id).endsWith(':free') || ((m.pricing as { prompt?: number })?.prompt ?? 1) === 0,
    };
  });

  return mapped.filter((m): m is ModelInfo => m !== null);
}

async function fetchModelList(options: {
  provider: string;
  url: string;
  headers?: Record<string, string>;
  includeDetails?: boolean;
}): Promise<ModelInfo[]> {
  const { provider, url, headers = {}, includeDetails = false } = options;

  const res = await fetch(url, { headers });

  if (!res.ok) throw new Error(`${provider} API error: ${res.status}`);

  const data = (await res.json()) as RawModelList;
  const list = (data.data ?? data.models ?? []) as ModelListEntry[];

  return mapModelList(list, includeDetails);
}

async function fetchOpenAiCompatibleModels(
  provider: string,
  options: { includeDetails?: boolean; requireKey?: boolean; filter?: RegExp } = {}
): Promise<ModelInfo[]> {
  const config = AI_PROVIDERS[provider];
  if (!config) return [];

  const apiKey = getApiKey(provider) || '';
  if (options.requireKey && !apiKey) return [];

  const models = await fetchModelList({
    provider: config.label,
    url: `${config.baseUrl}/models`,
    headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
    includeDetails: options.includeDetails,
  });

  return options.filter ? models.filter((model) => !options.filter!.test(model.id)) : models;
}

export async function fetchOpenRouterModels(): Promise<ModelInfo[]> {
  const baseUrl = AI_PROVIDERS.openrouter.baseUrl;
  const apiKey = getApiKey('openrouter') || '';
  const headers: Record<string, string> = apiKey ? { Authorization: `Bearer ${apiKey}` } : {};

  const [models, presetsResponse] = await Promise.all([
    fetchModelList({
      provider: 'OpenRouter',
      url: `${baseUrl}/models`,
      headers,
      includeDetails: true,
    }),
    apiKey
      ? fetch(`${baseUrl}/presets?limit=100`, { headers }).catch(() => null)
      : Promise.resolve(null),
  ]);

  const presetData = presetsResponse?.ok ? await presetsResponse.json().catch(() => null) : null;

  const presets = (presetData?.data || [])
    .filter(
      (preset: Record<string, unknown>) =>
        preset.status === 'active' && typeof preset.slug === 'string'
    )
    .map((preset: Record<string, unknown>) => ({
      id: `@preset/${preset.slug as string}`,
      name: (preset.name as string) || (preset.slug as string),
      description: (preset.description as string | null) || undefined,
      isPreset: true,
    }));

  return [...presets, ...models];
}

export async function fetchUberLLMModels(): Promise<ModelInfo[]> {
  // The model list is public; an invalid key gets a 401, so send it only when set
  return fetchOpenAiCompatibleModels('uberllm');
}

export async function fetchAtlasCloudModels(): Promise<ModelInfo[]> {
  // The model list is public, so the key is optional here
  return fetchOpenAiCompatibleModels('atlascloud');
}

export async function fetchMorseModels(): Promise<ModelInfo[]> {
  // The model list is public, so the key is optional here
  return fetchOpenAiCompatibleModels('morse');
}

// WorldRouter's model list also has image, audio, embedding and video models.
const WORLDROUTER_NON_CHAT_MODEL =
  /image|dall-e|embed|tts|whisper|transcri|speech|audio|rerank|moderation|video|veo|sora/i;

export async function fetchWorldRouterModels(): Promise<ModelInfo[]> {
  // The model list needs a key; without one the preset model options are used
  return fetchOpenAiCompatibleModels('worldrouter', {
    requireKey: true,
    filter: WORLDROUTER_NON_CHAT_MODEL,
  });
}

// Requesty ids are shown in the model picker, so skip any with control characters
// eslint-disable-next-line no-control-regex
const CONTROL_CHARS = /[\u0000-\u001f\u007f-\u009f]/;

export async function fetchRequestyModels(): Promise<ModelInfo[]> {
  const baseUrl = AI_PROVIDERS.requesty.baseUrl;
  const apiKey = getApiKey('requesty') || '';

  // Managed policies (short ids like claude-sonnet-5) come first, then the full
  // vendor/model catalog. Both lists are public; the key narrows the catalog to
  // the models approved for the account, so send it only when set
  const [managed, models] = await Promise.all([
    fetchModelList({
      provider: 'Requesty',
      url: `${baseUrl}/models/managed`,
    }).catch(() => []),
    fetchModelList({
      provider: 'Requesty',
      url: `${baseUrl}/models`,
      headers: apiKey ? { Authorization: `Bearer ${apiKey}` } : {},
    }),
  ]);
  return [...managed, ...models].filter((model) => !CONTROL_CHARS.test(model.id));
}

export async function fetchOpenAiModels(): Promise<ModelInfo[]> {
  const apiKey = getApiKey('openai');
  if (!apiKey) throw new Error(t('api.openAiApiKeyNotConfigured'));

  return fetchOpenAiCompatibleModels('openai');
}

export async function fetchGeminiModels(): Promise<ModelInfo[]> {
  const apiKey = getApiKey('gemini');
  if (!apiKey) throw new Error(t('api.geminiApiKeyNotConfigured'));

  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models?key=${apiKey}`);

  if (!res.ok) throw new Error(`Gemini API error: ${res.status}`);

  const data = await res.json();

  return (data.models || []).map((m: Record<string, unknown>) => ({
    id: m.name as string,
    name: ((m.displayName as string) || (m.name as string)).replace(/^models\//, ''),
  }));
}

export async function fetchClaudeModels(): Promise<ModelInfo[]> {
  const apiKey = getApiKey('claude');
  if (!apiKey) throw new Error(t('api.claudeApiKeyNotConfigured'));

  return fetchModelList({
    provider: 'Claude',
    url: '/proxy/ai/claude/v1/models',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
  });
}

export async function fetchMiniMaxModels(): Promise<ModelInfo[]> {
  const apiKey = getApiKey('minimax');
  if (!apiKey) throw new Error(t('api.configureAiProvider'));

  const { ai } = globalState.getState().settings;
  const endpoint = resolveMiniMaxEndpoint(ai.minimaxRegion, ai.minimaxProtocol);

  const models = await fetchModelList({
    provider: 'MiniMax',
    url: endpoint.modelsUrl,
    headers:
      endpoint.protocol === 'anthropic'
        ? { 'x-api-key': apiKey }
        : { Authorization: `Bearer ${apiKey}` },
  });

  return MINIMAX_TEXT_MODELS.flatMap((id) => {
    const model = models.find((entry) => entry.id === id);
    return model ? [model] : [];
  });
}

export async function fetchOllamaModels(): Promise<ModelInfo[]> {
  const { ai } = globalState.getState().settings;
  const endpoint = resolveOllamaEndpoint(ai.ollamaMode, ai.ollamaBaseUrl);
  const apiKey = getApiKey('ollama');

  const headers: Record<string, string> = {};
  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`;
  }

  return fetchModelList({ provider: 'Ollama', url: endpoint.modelsUrl, headers });
}

type LiteLLMModelInfoEntry = {
  model_name?: unknown;
  model_info?: {
    mode?: unknown;
    max_input_tokens?: unknown;
    input_cost_per_token?: unknown;
    output_cost_per_token?: unknown;
  } | null;
};

/** Modes the assistant can chat with; unset means the proxy has no metadata for the model. */
const LITELLM_CHAT_MODES = new Set([undefined, null, 'chat', 'responses']);

function mapLiteLLMModelInfo(entries: LiteLLMModelInfoEntry[]): ModelInfo[] {
  const models = new Map<string, ModelInfo>();

  for (const entry of entries) {
    const id = entry.model_name;
    const info = entry.model_info ?? {};
    // One alias can have several deployments (load balancing); list it once.
    if (typeof id !== 'string' || !id || models.has(id)) continue;
    if (!LITELLM_CHAT_MODES.has(info.mode as string | undefined | null)) continue;

    const model: ModelInfo = { id, name: id };
    if (typeof info.max_input_tokens === 'number') {
      model.contextLength = info.max_input_tokens;
    }
    if (
      typeof info.input_cost_per_token === 'number' &&
      typeof info.output_cost_per_token === 'number'
    ) {
      model.pricing = { prompt: info.input_cost_per_token, completion: info.output_cost_per_token };
      model.isFree = info.input_cost_per_token === 0 && info.output_cost_per_token === 0;
    }
    models.set(id, model);
  }

  return [...models.values()];
}

export async function fetchLiteLLMModels(): Promise<ModelInfo[]> {
  const { ai } = globalState.getState().settings;
  const endpoint = resolveLiteLLMEndpoint(ai.litellmBaseUrl);
  const apiKey = getApiKey('litellm');
  const headers: Record<string, string> = apiKey ? { Authorization: `Bearer ${apiKey}` } : {};

  // /model/info tells chat models apart from embedding/image/audio ones and
  // carries context window and cost; it only exists on the LiteLLM proxy.
  const res = await fetch(endpoint.modelInfoUrl, { headers }).catch(() => null);
  if (res?.ok) {
    const data = (await res.json().catch(() => null)) as { data?: LiteLLMModelInfoEntry[] } | null;
    if (Array.isArray(data?.data)) return mapLiteLLMModelInfo(data.data);
  }

  return fetchModelList({ provider: 'LiteLLM', url: endpoint.modelsUrl, headers });
}

export async function fetchModels(provider: string): Promise<ModelInfo[]> {
  switch (provider) {
    case 'openrouter':
      return fetchOpenRouterModels();
    case 'openai':
      return fetchOpenAiModels();
    case 'gemini':
      return fetchGeminiModels();
    case 'claude':
      return fetchClaudeModels();
    case 'minimax':
      return fetchMiniMaxModels();
    case 'ollama':
      return fetchOllamaModels();
    case 'litellm':
      return fetchLiteLLMModels();
    case 'requesty':
      return fetchRequestyModels();
    case 'lunomi':
      return fetchOpenAiCompatibleModels('lunomi', { requireKey: true, filter: /^(?:eg2|pplx)-web3-/i });
    case 'worldrouter':
      return fetchWorldRouterModels();
    default:
      return fetchOpenAiCompatibleModels(provider);
  }
}
