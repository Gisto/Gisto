import type { AiProviderConfig } from '../types';

export const openrouter: AiProviderConfig = {
  label: 'OpenRouter',
  description: 'Multiple Models',
  apiKeyUrl: 'https://openrouter.ai/keys',
  protocol: 'openai',
  baseUrl: 'https://openrouter.ai/api/v1',
};
