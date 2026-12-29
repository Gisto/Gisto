import type { AiProvider, AiProviderConfig } from './types';
import type { MiniMaxReasoningEffort } from '@/constants/minimax-models.ts';

export type { AiProtocol, AiProvider, AiProviderConfig } from './types';

const modules = import.meta.glob<Record<string, AiProviderConfig>>('./providers/*.ts', {
  eager: true,
});

const aiProviders: Record<string, AiProviderConfig> = {};
for (const [path, mod] of Object.entries(modules)) {
  const id = path.replace('./providers/', '').replace(/\.ts$/, '');
  const config = mod[id];
  if (config) aiProviders[id] = config;
}

const MAINSTREAM = ['openai', 'claude', 'gemini', 'openrouter', 'ollama', 'minimax', 'xai'];

const providerOrder = (id: string) => {
  const index = MAINSTREAM.indexOf(id);
  return index === -1 ? MAINSTREAM.length : index;
};

const sortedProviders = Object.entries(aiProviders).sort(([a], [b]) => {
  const order = providerOrder(a) - providerOrder(b);
  return order !== 0 ? order : a.localeCompare(b);
});

export type AiProviderId = string;

export const AI_PROVIDERS: Record<string, AiProvider> = Object.fromEntries(
  sortedProviders.map(([id, config]) => [id, { ...config, protocol: config.protocol ?? 'openai' }])
);

export const DEFAULT_AI_PROVIDER_ID = 'openrouter';

export interface AiSettings {
  activeAiProvider: AiProviderId;
  apiKeys: Record<string, string>;
  minimaxRegion: 'global_en' | 'cn_zh';
  minimaxProtocol: 'openai' | 'anthropic';
  minimaxReasoningEffort: MiniMaxReasoningEffort;
  ollamaMode: 'local' | 'remote';
  ollamaBaseUrl?: string;
  model: string;
  temperature: number;
  cleanJson: boolean;
}

export const DEFAULT_AI_SETTINGS: AiSettings = {
  activeAiProvider: DEFAULT_AI_PROVIDER_ID,
  apiKeys: {},
  minimaxRegion: 'global_en',
  minimaxProtocol: 'openai',
  minimaxReasoningEffort: 'max',
  ollamaMode: 'local',
  ollamaBaseUrl: '',
  model: '',
  temperature: 0.2,
  cleanJson: true,
};

const KNOWN_AI_SETTING_KEYS = new Set<string>(Object.keys(DEFAULT_AI_SETTINGS));
const aiProviderIds = new Set<string>(Object.keys(AI_PROVIDERS));

export function isAiProviderId(value: unknown): value is AiProviderId {
  return typeof value === 'string' && aiProviderIds.has(value);
}

const legacyApiKeyFields = new Map<string, AiProviderId>();
for (const id of Object.keys(AI_PROVIDERS)) {
  legacyApiKeyFields.set(`${id}ApiKey`, id);
}
legacyApiKeyFields.set('openRouterApiKey', 'openrouter');

function collectLegacyKeys(source: Record<string, unknown>, apiKeys: Record<string, unknown>) {
  for (const key of Object.keys(source)) {
    const providerId = legacyApiKeyFields.get(key);
    if (!providerId) continue;
    const value = source[key];
    if (
      typeof value === 'string' &&
      value &&
      (typeof apiKeys[providerId] !== 'string' || !apiKeys[providerId])
    ) {
      apiKeys[providerId] = value;
    }
    delete source[key];
  }
}

export function sanitizeAiSettings(
  ai: Record<string, unknown>,
  topLevel?: Record<string, unknown>
): void {
  if (!isAiProviderId(ai.activeAiProvider)) {
    ai.activeAiProvider = DEFAULT_AI_PROVIDER_ID;
    ai.model = '';
  }

  const storedKeys = ai.apiKeys;
  const apiKeys: Record<string, unknown> =
    storedKeys && typeof storedKeys === 'object' && !Array.isArray(storedKeys)
      ? { ...(storedKeys as Record<string, unknown>) }
      : {};

  collectLegacyKeys(ai, apiKeys);
  if (topLevel) collectLegacyKeys(topLevel, apiKeys);

  for (const key of Object.keys(ai)) {
    if (!KNOWN_AI_SETTING_KEYS.has(key)) delete ai[key];
  }

  for (const key of Object.keys(apiKeys)) {
    if (!isAiProviderId(key) || typeof apiKeys[key] !== 'string') delete apiKeys[key];
  }
  ai.apiKeys = apiKeys;
}
