import { Cloud } from 'lucide-react';

import {
  OpenAIIcon,
  GeminiIcon,
  ClaudeIcon,
  MiniMaxIcon,
  OpenRouterIcon,
  OllamaIcon,
  UberLLMIcon,
  AtlasCloudIcon,
  MorseIcon,
  WorldRouterIcon,
  AtlaraIcon,
  StraitlyIcon,
  Bf16Icon,
  HopscotchIcon,
  AigrowIcon,
  RequestyIcon,
  TrustedRouterIcon,
} from '@/components/icons';
import { MINIMAX_TEXT_MODELS } from '@/constants/minimax-models';

export type AiProtocol = 'openai' | 'anthropic' | 'gemini' | 'minimax' | 'ollama';

export type AiApiKeyField = `${string}ApiKey`;

export interface AiProvider {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  description: string;
  apiKeyUrl: string;
  /** Settings field that stores this provider's API key. */
  apiKeyField: AiApiKeyField;
  /** Wire format: most providers speak the OpenAI chat-completions API. */
  protocol: AiProtocol;
  /** Base URL for openai/anthropic providers; chat and models paths are appended. */
  baseUrl?: string;
  /** Local providers need no key. Defaults to true. */
  requiresApiKey?: boolean;
  modelOptions: { value: string; label: string }[];
}

const aiProviders = {
  openai: {
    label: 'OpenAI',
    description: 'GPT models',
    icon: OpenAIIcon,
    apiKeyUrl: 'https://platform.openai.com/api-keys',
    apiKeyField: 'openaiApiKey',
    protocol: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    modelOptions: [
      { value: 'gpt-4o', label: '🔥 GPT-4o (Latest & Smartest)' },
      { value: 'gpt-4-turbo', label: '🔥 GPT-4 Turbo (Fast & Smart)' },
      { value: 'gpt-4o-mini', label: '💸 GPT-4o Mini (Fast & Cheap)' },
      { value: 'gpt-4', label: '🏃‍♂️ GPT-4 (Legacy)' },
    ],
  },
  gemini: {
    label: 'Gemini',
    description: 'Google AI',
    icon: GeminiIcon,
    apiKeyUrl: 'https://aistudio.google.com/app/apikey',
    apiKeyField: 'geminiApiKey',
    protocol: 'gemini',
    modelOptions: [
      { value: 'gemini-2.0-flash', label: '🔥 Gemini 2.0 Flash (Latest)' },
      { value: 'gemini-1.5-pro', label: '🔥 Gemini 1.5 Pro' },
      { value: 'gemini-1.5-flash', label: '💸 Gemini 1.5 Flash' },
    ],
  },
  claude: {
    label: 'Claude',
    description: 'Anthropic AI',
    icon: ClaudeIcon,
    apiKeyUrl: 'https://console.anthropic.com/',
    apiKeyField: 'claudeApiKey',
    protocol: 'anthropic',
    baseUrl: 'https://api.anthropic.com',
    modelOptions: [
      { value: 'claude-opus-4-5-20251101', label: '🔥 Claude Opus 4.5 (Latest & Most Capable)' },
      { value: 'claude-haiku-4-5-20251001', label: '💸 Claude Haiku 4.5 (Fast & Cheap)' },
      { value: 'claude-sonnet-4-5-20250929', label: '🔥 Claude Sonnet 4.5' },
      { value: 'claude-opus-4-1-20250805', label: '🔥 Claude Opus 4.1' },
      { value: 'claude-opus-4-20250514', label: '🔥 Claude Opus 4' },
      { value: 'claude-sonnet-4-20250514', label: '🔥 Claude Sonnet 4' },
      { value: 'claude-3-haiku-20240307', label: '🏃‍♂️ Claude 3 Haiku (Legacy)' },
    ],
  },
  minimax: {
    label: 'MiniMax',
    description: 'MiniMax models',
    icon: MiniMaxIcon,
    apiKeyUrl: 'https://platform.minimax.io/user-center/basic-information/interface-key',
    apiKeyField: 'minimaxApiKey',
    protocol: 'minimax',
    modelOptions: MINIMAX_TEXT_MODELS.map((value) => ({ value, label: value })),
  },
  ollama: {
    label: 'Ollama',
    description: 'Local & remote models',
    icon: OllamaIcon,
    apiKeyUrl: 'https://ollama.com/download',
    apiKeyField: 'ollamaApiKey',
    protocol: 'ollama',
    requiresApiKey: false,
    modelOptions: [
      { value: 'llama3.2', label: 'Llama 3.2' },
      { value: 'llama3.1', label: 'Llama 3.1' },
      { value: 'qwen2.5', label: 'Qwen 2.5' },
      { value: 'mistral', label: 'Mistral' },
      { value: 'gemma2', label: 'Gemma 2' },
      { value: 'codellama', label: 'Code Llama' },
      { value: 'phi3', label: 'Phi-3' },
      { value: 'deepseek-coder-v2', label: 'DeepSeek Coder V2' },
    ],
  },
  openrouter: {
    label: 'OpenRouter',
    description: 'Multiple Models',
    icon: OpenRouterIcon,
    apiKeyUrl: 'https://openrouter.ai/keys',
    apiKeyField: 'openRouterApiKey',
    protocol: 'openai',
    baseUrl: 'https://openrouter.ai/api/v1',
    modelOptions: [
      {
        value: 'meta-llama/llama-3.2-3b-instruct:free',
        label: '💸 Llama 3.2 3B (Free)',
      },
      { value: 'mistralai/mistral-7b-instruct:free', label: '💸 Mistral 7B (Free)' },
      {
        value: 'google/gemini-2.0-flash-exp:free',
        label: '💸 Gemini 2.0 Flash (Free)',
      },
      { value: 'qwen/qwen3-4b:free', label: '💸 Qwen3 4B (Free)' },
      { value: 'moonshotai/kimi-k2:free', label: '💸 Kimi K2 (Free)' },
      { value: 'deepseek/deepseek-r1-0528:free', label: '💸 DeepSeek R1 (Free)' },
      {
        value: 'mistralai/mistral-small-3.1-24b-instruct:free',
        label: '💸 Mistral Small 24B (Free)',
      },
      {
        value: 'meta-llama/llama-3.3-70b-instruct:free',
        label: '💸 Llama 3.3 70B (Free)',
      },
      { value: 'google/gemma-3-12b-it:free', label: '💸 Gemma 3 12B (Free)' },
      { value: 'openai/gpt-4o-mini', label: '🏃‍♂️ GPT-4o Mini' },
      { value: 'anthropic/claude-3-5-haiku-20241022', label: '💸 Claude 3.5 Haiku' },
      { value: 'anthropic/claude-3-5-sonnet-20241022', label: '🔥 Claude 3.5 Sonnet' },
      { value: 'meta-llama/llama-3.1-70b-instruct', label: '🔥 Llama 3.1 70B' },
      { value: 'openai/gpt-4o', label: '🔥 GPT-4o' },
    ],
  },
  uberllm: {
    label: 'MartLLM',
    description: 'Multiple Models',
    icon: UberLLMIcon,
    apiKeyUrl: 'https://martllm.com/signup?ref=agent:gisto&next=/dashboard/keys',
    apiKeyField: 'uberllmApiKey',
    protocol: 'openai',
    baseUrl: 'https://api.martllm.com/v1',
    modelOptions: [
      { value: 'deepseek/deepseek-v4.1-flash', label: '💸 DeepSeek V4.1 Flash' },
      { value: 'google/gemini-3.5-flash', label: '💸 Gemini 3.5 Flash' },
      { value: 'qwen/qwen3.6-flash', label: '💸 Qwen3.6 Flash' },
      { value: 'deepseek/deepseek-v4-pro', label: '🔥 DeepSeek V4 Pro' },
    ],
  },
  atlascloud: {
    label: 'Atlas Cloud',
    description: 'Multiple Models',
    icon: AtlasCloudIcon,
    apiKeyUrl: 'https://console.atlascloud.ai/api-keys?utm_source=github&utm_medium=link&utm_campaign=Gisto',
    apiKeyField: 'atlascloudApiKey',
    protocol: 'openai',
    baseUrl: 'https://api.atlascloud.ai/v1',
    modelOptions: [
      { value: 'deepseek-ai/deepseek-v4-flash', label: '💸 DeepSeek V4 Flash' },
      { value: 'deepseek-ai/deepseek-v4-pro', label: '🔥 DeepSeek V4 Pro' },
      { value: 'moonshotai/kimi-k2.6', label: '🔥 Kimi K2.6' },
      { value: 'qwen/qwen3.6-plus', label: '🔥 Qwen3.6 Plus' },
      { value: 'openai/gpt-5.4-mini', label: '💸 GPT-5.4 Mini' },
    ],
  },
  kunavo: {
    label: 'Kunavo',
    description: 'Claude and GPT chat models (pay per use)',
    icon: Cloud,
    apiKeyUrl: 'https://kunavo.com/app/keys',
    apiKeyField: 'kunavoApiKey',
    protocol: 'openai',
    baseUrl: 'https://api.kunavo.com/v1',
    modelOptions: [
      { value: 'claude-haiku-4-5', label: 'Claude Haiku 4.5' },
      { value: 'claude-sonnet-4-6', label: 'Claude Sonnet 4.6' },
      { value: 'gpt-5-5', label: 'GPT-5.5' },
    ],
  },
  lunomi: {
    label: 'Lunomi',
    description: 'DeepSeek and Qwen chat models',
    icon: Cloud,
    apiKeyUrl: 'https://lunomi.io/keys',
    apiKeyField: 'lunomiApiKey',
    protocol: 'openai',
    baseUrl: 'https://api.lunomi.io/v1',
    modelOptions: [
      { value: 'deepseek-v4.1-flash-uncensored', label: 'deepseek-v4.1-flash-uncensored' },
      {
        value: 'deepseek-v4.1-flash-uncensored-nothink',
        label: 'deepseek-v4.1-flash-uncensored-nothink',
      },
      { value: 'qwen4-35b-a3b-uncensored', label: 'qwen4-35b-a3b-uncensored' },
      { value: 'qwen4-35b-a3b-uncensored-nothink', label: 'qwen4-35b-a3b-uncensored-nothink' },
    ],
  },
  morse: {
    label: 'Morse',
    description: 'Private & uncensored models',
    icon: MorseIcon,
    apiKeyUrl: 'https://trymorse.ai/inference?src=gh-gisto',
    apiKeyField: 'morseApiKey',
    protocol: 'openai',
    baseUrl: 'https://inference.trymorse.ai/v1',
    modelOptions: [
      { value: 'z-ai/glm-5.3-flash-uncensored', label: '💸 GLM 5.3 Flash Uncensored' },
      {
        value: 'deepseek-ai/deepseek-v4.1-flash-uncensored',
        label: '💸 DeepSeek V4.1 Flash Uncensored',
      },
      { value: 'google/gemma-4-26b-a4b-uncensored', label: '🔥 Gemma 4 26B A4B Uncensored' },
      { value: 'moonshotai/kimi-k3.1-pro-uncensored', label: '🔥 Kimi K3.1 Pro Uncensored' },
      { value: 'z-ai/glm-5.3', label: '🔥 GLM 5.3' },
    ],
  },
  worldrouter: {
    label: 'WorldRouter',
    description: 'Claude, GPT, Gemini, DeepSeek & GLM with one key',
    icon: WorldRouterIcon,
    apiKeyUrl: 'https://router.worldclaw.ai',
    apiKeyField: 'worldrouterApiKey',
    protocol: 'openai',
    baseUrl: 'https://inference-api.worldrouter.ai/v1',
    modelOptions: [
      { value: 'claude-opus-5-5:value-lite', label: 'Claude Opus 5.5' },
      { value: 'claude-sonnet-4-6:value-lite', label: 'Claude Sonnet 4.6' },
      { value: 'deepseek-v4-flash', label: 'DeepSeek V4 Flash' },
      { value: 'deepseek-v4-pro', label: 'DeepSeek V4 Pro' },
      { value: 'glm-5.3', label: 'GLM 5.3' },
      { value: 'kimi-k3', label: 'Kimi K3' },
    ],
  },
  atlara: {
    label: 'Atlara',
    description: 'Local-first API: open models, Claude, GPT & Gemini with one key',
    icon: AtlaraIcon,
    apiKeyUrl: 'https://cloud.atlara.ai',
    apiKeyField: 'atlaraApiKey',
    protocol: 'openai',
    baseUrl: 'https://api.atlara.ai/v1',
    modelOptions: [
      { value: 'DeepSeek-V4.1-Flash', label: '💸 DeepSeek V4.1 Flash' },
      { value: 'qwen/qwen3.8-27b', label: '💸 Qwen 3.8 27B' },
      { value: 'GLM-5.3', label: '🔥 GLM 5.3' },
      { value: 'claude-haiku-5.5', label: '🏃‍♂️ Claude Haiku 5.5' },
      { value: 'sonnet-5.5', label: '🔥 Claude Sonnet 5.5' },
      { value: 'gpt-sol-6.2', label: '🔥 GPT Sol 6.2' },
    ],
  },
  straitly: {
    label: 'Straitly',
    description: 'One OpenAI-compatible key for Claude, GPT, Gemini, DeepSeek & more',
    icon: StraitlyIcon,
    apiKeyUrl: 'https://straitly.ai/app/keys',
    apiKeyField: 'straitlyApiKey',
    protocol: 'openai',
    baseUrl: 'https://api.straitly.ai/v1',
    modelOptions: [
      { value: 'deepseek/deepseek-v4-1-flash-1017', label: '💸 DeepSeek V4.1 Flash' },
      { value: 'qwen/qwen3.8-flash', label: '💸 Qwen 3.8 Flash' },
      { value: 'z-ai/glm-5.3', label: '🔥 GLM 5.3' },
      { value: 'claude-haiku-5-5', label: '🏃‍♂️ Claude Haiku 5.5' },
      { value: 'claude-sonnet-5-5', label: '🔥 Claude Sonnet 5.5' },
      { value: 'gpt-6.1-sol', label: '🔥 GPT-6.1 Sol' },
    ],
  },
  bf16: {
    label: 'bf16.ai',
    description: 'Open-weight chat models & smart router (1M context)',
    icon: Bf16Icon,
    apiKeyUrl: 'https://bf16.ai/dashboard/keys',
    apiKeyField: 'bf16ApiKey',
    protocol: 'openai',
    baseUrl: 'https://api.bf16.ai/v1',
    modelOptions: [
      { value: 'bf16/auto', label: 'Smart Router (Balanced)' },
      { value: 'bf16/auto:coding', label: 'Smart Router (Coding)' },
      { value: 'deepseek/deepseek-v4.1-flash-uncensored', label: '💸 DeepSeek V4.1 Flash' },
      { value: 'qwen/qwen4-35b-a3b-uncensored', label: '💸 Qwen4 35B-A3B' },
      { value: 'zai-org/glm-5.3-flash-uncensored', label: '💸 GLM-5.3 Flash' },
      { value: 'zai-org/glm-5.3-uncensored', label: '🔥 GLM-5.3 Flagship' },
      { value: 'moonshotai/kimi-k3.1-pro-uncensored', label: '🔥 Kimi K3.1 Pro' },
    ],
  },
  hopscotch: {
    label: 'Hopscotch',
    description: 'OpenAI-compatible LLM router with 500+ models at provider rate-card prices',
    icon: HopscotchIcon,
    apiKeyUrl: 'https://platform.hopscotchlabs.ai/keys',
    apiKeyField: 'hopscotchApiKey',
    protocol: 'openai',
    baseUrl: 'https://api.hopscotchlabs.ai/v1',
    modelOptions: [
      { value: 'z-ai/glm-5.3', label: 'GLM 5.3' },
      { value: 'google-aistudio/gemini-4-neon', label: 'Gemini 4 Neon' },
      { value: 'openai-main/gpt-5.4-mini', label: 'GPT-5.4 Mini' },
      { value: 'z-ai/glm-5.3-flash', label: 'GLM 5.3 Flash' },
    ],
  },
  aigrow: {
    label: 'AIGROW',
    description: 'Claude, GPT, Gemini & Grok on one prepaid key',
    icon: AigrowIcon,
    apiKeyUrl: 'https://aigrow.gg/dashboard',
    apiKeyField: 'aigrowApiKey',
    protocol: 'openai',
    baseUrl: 'https://aigrow.gg/v1',
    modelOptions: [
      { value: 'claude-haiku-5.5', label: '🏃‍♂️ Claude Haiku 5.5' },
      { value: 'claude-sonnet-5.6', label: '🔥 Claude Sonnet 5.6' },
      { value: 'claude-sonnet-5.5', label: '🔥 Claude Sonnet 5.5' },
      { value: 'claude-opus-5.6', label: '🧠 Claude Opus 5.6' },
      { value: 'claude-opus-5.5', label: '🧠 Claude Opus 5.5' },
      { value: 'gpt-6.1-sol', label: '🔥 GPT-6.1 Sol' },
      { value: 'gemini-3.8-flash', label: '🏃‍♂️ Gemini 3.8 Flash' },
      { value: 'grok-4.7', label: '🔥 Grok 4.7' },
      { value: 'glm-5.4', label: '🔥 GLM-5.4' },
    ],
  },
  requesty: {
    label: 'Requesty',
    description: 'Multiple Models',
    icon: RequestyIcon,
    apiKeyUrl: 'https://app.requesty.ai/api-keys',
    apiKeyField: 'requestyApiKey',
    protocol: 'openai',
    baseUrl: 'https://router.requesty.ai/v1',
    modelOptions: [
      { value: 'openai/gpt-4o-mini', label: '🏃‍♂️ GPT-4o Mini' },
      { value: 'google/gemini-3.5-flash', label: '💸 Gemini 3.5 Flash' },
      { value: 'deepseek/deepseek-chat', label: '💸 DeepSeek Chat' },
      { value: 'openai/gpt-5.4', label: '🔥 GPT-5.4' },
      { value: 'anthropic/claude-sonnet-5-5', label: '🔥 Claude Sonnet 5.5' },
    ],
  },
  trustedrouter: {
    label: 'TrustedRouter',
    description: 'OpenAI-compatible router with attested, encrypted gateways',
    icon: TrustedRouterIcon,
    apiKeyUrl: 'https://trustedrouter.com/console/api-keys?utm_source=gisto',
    apiKeyField: 'trustedrouterApiKey',
    protocol: 'openai',
    baseUrl: 'https://api.trustedrouter.com/v1',
    modelOptions: [
      { value: 'deepseek/deepseek-v4-flash', label: '💸 DeepSeek V4 Flash' },
      { value: 'openai/gpt-4.1-mini', label: '🏃‍♂️ GPT-4.1 Mini' },
      { value: 'google/gemini-3.8-flash', label: '🏃‍♂️ Gemini 3.8 Flash' },
      { value: 'z-ai/glm-5.4', label: 'GLM 5.4' },
      { value: 'moonshotai/kimi-k3.1-pro', label: 'Kimi K3.1 Pro' },
      { value: 'qwen/qwen4-35b-a3b', label: 'Qwen4 35B A3B' },
      { value: 'mistralai/mistral-large-4', label: 'Mistral Large 4' },
      { value: 'minimax/minimax-m4', label: 'MiniMax M4' },
      { value: 'meta/muse-spark-1.3', label: 'Muse Spark 1.3' },
      { value: 'x-ai/grok-4.7', label: '🔥 Grok 4.7' },
      { value: 'anthropic/claude-sonnet-4.6', label: '🔥 Claude Sonnet 4.6' },
    ],
  },
} satisfies Record<string, AiProvider>;

export type AiProviderId = keyof typeof aiProviders;

export const AI_PROVIDERS: Record<string, AiProvider> = aiProviders;

export const DEFAULT_AI_PROVIDER_ID: AiProviderId = 'openrouter';

const aiProviderIds = new Set<string>(Object.keys(AI_PROVIDERS));
const aiApiKeyFields = new Set<string>(Object.values(AI_PROVIDERS).map((p) => p.apiKeyField));

export function isAiProviderId(value: unknown): value is AiProviderId {
  return typeof value === 'string' && aiProviderIds.has(value);
}

/** Reset removed providers and drop their abandoned settings after an upgrade. */
export function sanitizeAiSettings(ai: Record<string, unknown>): void {
  if (!isAiProviderId(ai.activeAiProvider)) {
    ai.activeAiProvider = DEFAULT_AI_PROVIDER_ID;
    ai.model = AI_PROVIDERS[DEFAULT_AI_PROVIDER_ID].modelOptions[0]?.value ?? '';
  }

  for (const key of Object.keys(ai)) {
    if (key.endsWith('ApiKey') && !aiApiKeyFields.has(key)) {
      delete ai[key];
    }
  }
}

/** Find the provider that owns the API key settings field. */
export function getAiProviderByApiKeyField(field: string): [AiProviderId, AiProvider] | undefined {
  return Object.entries(AI_PROVIDERS).find(([, provider]) => provider.apiKeyField === field) as
    | [AiProviderId, AiProvider]
    | undefined;
}

/** Find the provider whose API key field is `field` and is currently active. */
export function getActiveAiApiKeyProvider(
  field: string,
  activeProvider: string,
  ollamaMode?: string
): [AiProviderId, AiProvider] | undefined {
  const entry = getAiProviderByApiKeyField(field);
  if (!entry) return undefined;

  const [id] = entry;
  if (id !== activeProvider) return undefined;
  if (id === 'ollama' && ollamaMode !== 'remote') return undefined;

  return entry;
}
