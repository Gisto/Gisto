import { GeminiIcon, ClaudeIcon, MiniMaxIcon, OllamaIcon } from '@/components/icons';

export type AiProtocol = 'openai' | 'anthropic' | 'gemini' | 'minimax' | 'ollama';

export interface AiProviderConfig {
  icon?: React.ComponentType<{ className?: string }>;
  label: string;
  description?: string;
  apiKeyUrl?: string;
  /** Wire format; defaults to 'openai'. */
  protocol?: AiProtocol;
  /** Base URL for openai/anthropic providers; chat and models paths are appended. */
  baseUrl?: string;
  /** Local providers need no key. Defaults to true. */
  requiresApiKey?: boolean;
}

export interface AiProvider extends AiProviderConfig {
  protocol: AiProtocol;
}

const aiProviders = {
  openai: {
    label: 'OpenAI',
    description: 'GPT models',
    apiKeyUrl: 'https://platform.openai.com/api-keys',
    protocol: 'openai',
    baseUrl: 'https://api.openai.com/v1',
  },
  gemini: {
    label: 'Gemini',
    icon: GeminiIcon,
    description: 'Google AI',
    apiKeyUrl: 'https://aistudio.google.com/app/apikey',
    protocol: 'gemini',
  },
  claude: {
    label: 'Claude',
    icon: ClaudeIcon,
    description: 'Anthropic AI',
    apiKeyUrl: 'https://console.anthropic.com/',
    protocol: 'anthropic',
    baseUrl: 'https://api.anthropic.com',
  },
  minimax: {
    label: 'MiniMax',
    icon: MiniMaxIcon,
    description: 'MiniMax models',
    apiKeyUrl: 'https://platform.minimax.io/user-center/basic-information/interface-key',
    protocol: 'minimax',
  },
  ollama: {
    label: 'Ollama',
    icon: OllamaIcon,
    description: 'Local & remote models',
    apiKeyUrl: 'https://ollama.com/download',
    protocol: 'ollama',
    requiresApiKey: false,
  },
  openrouter: {
    label: 'OpenRouter',
    description: 'Multiple Models',
    apiKeyUrl: 'https://openrouter.ai/keys',
    protocol: 'openai',
    baseUrl: 'https://openrouter.ai/api/v1',
  },
  uberllm: {
    label: 'MartLLM',
    description: 'Multiple Models',
    apiKeyUrl: 'https://martllm.com/signup?ref=agent:gisto&next=/dashboard/keys',
    protocol: 'openai',
    baseUrl: 'https://api.martllm.com/v1',
  },
  atlascloud: {
    label: 'Atlas Cloud',
    description: 'Multiple Models',
    apiKeyUrl:
      'https://console.atlascloud.ai/api-keys?utm_source=github&utm_medium=link&utm_campaign=Gisto',
    protocol: 'openai',
    baseUrl: 'https://api.atlascloud.ai/v1',
  },
  kunavo: {
    label: 'Kunavo',
    description: 'Claude and GPT chat models (pay per use)',
    apiKeyUrl: 'https://kunavo.com/app/keys',
    protocol: 'openai',
    baseUrl: 'https://api.kunavo.com/v1',
  },
  lunomi: {
    label: 'Lunomi',
    description: 'DeepSeek and Qwen chat models',
    apiKeyUrl: 'https://lunomi.io/keys',
    protocol: 'openai',
    baseUrl: 'https://api.lunomi.io/v1',
  },
  xai: {
    label: 'Grok',
    description: 'xAI models',
    apiKeyUrl: 'https://console.x.ai/',
    baseUrl: 'https://api.x.ai/v1',
  },
  morse: {
    label: 'Morse',
    description: 'Private & uncensored models',
    apiKeyUrl: 'https://trymorse.ai/inference?src=gh-gisto',
    protocol: 'openai',
    baseUrl: 'https://inference.trymorse.ai/v1',
  },
  worldrouter: {
    label: 'WorldRouter',
    description: 'Claude, GPT, Gemini, DeepSeek & GLM with one key',
    apiKeyUrl: 'https://router.worldclaw.ai',
    protocol: 'openai',
    baseUrl: 'https://inference-api.worldrouter.ai/v1',
  },
  atlara: {
    label: 'Atlara',
    description: 'Local-first API: open models, Claude, GPT & Gemini with one key',
    apiKeyUrl: 'https://cloud.atlara.ai',
    protocol: 'openai',
    baseUrl: 'https://api.atlara.ai/v1',
  },
  straitly: {
    label: 'Straitly',
    description: 'One OpenAI-compatible key for Claude, GPT, Gemini, DeepSeek & more',
    apiKeyUrl: 'https://straitly.ai/app/keys',
    protocol: 'openai',
    baseUrl: 'https://api.straitly.ai/v1',
  },
  bf16: {
    label: 'bf16.ai',
    description: 'Open-weight chat models & smart router (1M context)',
    apiKeyUrl: 'https://bf16.ai/dashboard/keys',
    protocol: 'openai',
    baseUrl: 'https://api.bf16.ai/v1',
  },
  hopscotch: {
    label: 'Hopscotch',
    description: 'OpenAI-compatible LLM router with 500+ models at provider rate-card prices',
    apiKeyUrl: 'https://platform.hopscotchlabs.ai/keys',
    protocol: 'openai',
    baseUrl: 'https://api.hopscotchlabs.ai/v1',
  },
  requesty: {
    label: 'Requesty',
    description: 'Multiple Models',
    apiKeyUrl: 'https://app.requesty.ai/api-keys',
    protocol: 'openai',
    baseUrl: 'https://router.requesty.ai/v1',
  },
  trustedrouter: {
    label: 'TrustedRouter',
    description: 'OpenAI-compatible router with attested, encrypted gateways',
    apiKeyUrl: 'https://trustedrouter.com/console/api-keys?utm_source=gisto',
    protocol: 'openai',
    baseUrl: 'https://api.trustedrouter.com/v1',
  },
} satisfies Record<string, AiProviderConfig>;

export type AiProviderId = keyof typeof aiProviders;

export const AI_PROVIDERS: Record<string, AiProvider> = Object.fromEntries(
  (Object.entries(aiProviders) as [string, AiProviderConfig][]).map(([id, config]) => [
    id,
    {
      ...config,
      protocol: config.protocol ?? 'openai',
    },
  ])
);

export const DEFAULT_AI_PROVIDER_ID: AiProviderId = 'openrouter';

const aiProviderIds = new Set<string>(Object.keys(AI_PROVIDERS));

export function isAiProviderId(value: unknown): value is AiProviderId {
  return typeof value === 'string' && aiProviderIds.has(value);
}

const KNOWN_AI_SETTING_KEYS = new Set([
  'activeAiProvider',
  'apiKeys',
  'minimaxRegion',
  'minimaxProtocol',
  'minimaxReasoningEffort',
  'ollamaMode',
  'ollamaBaseUrl',
  'model',
  'temperature',
  'cleanJson',
]);

const legacyApiKeyFields = new Map<string, AiProviderId>();
for (const id of Object.keys(AI_PROVIDERS) as AiProviderId[]) {
  legacyApiKeyFields.set(`${id}ApiKey`, id);
}
legacyApiKeyFields.set('openRouterApiKey', 'openrouter');

export function sanitizeAiSettings(ai: Record<string, unknown>): void {
  if (!isAiProviderId(ai.activeAiProvider)) {
    ai.activeAiProvider = DEFAULT_AI_PROVIDER_ID;
    ai.model = '';
  }

  const storedKeys = ai.apiKeys;
  const apiKeys: Record<string, unknown> =
    storedKeys && typeof storedKeys === 'object' && !Array.isArray(storedKeys)
      ? { ...(storedKeys as Record<string, unknown>) }
      : {};

  for (const key of Object.keys(ai)) {
    const providerId = legacyApiKeyFields.get(key);
    if (providerId) {
      const value = ai[key];
      if (
        typeof value === 'string' &&
        value &&
        (typeof apiKeys[providerId] !== 'string' || !apiKeys[providerId])
      ) {
        apiKeys[providerId] = value;
      }
      delete ai[key];
      continue;
    }
    if (!KNOWN_AI_SETTING_KEYS.has(key)) {
      delete ai[key];
    }
  }

  for (const key of Object.keys(apiKeys)) {
    if (!isAiProviderId(key) || typeof apiKeys[key] !== 'string') {
      delete apiKeys[key];
    }
  }
  ai.apiKeys = apiKeys;
}
