import type { AiProviderConfig } from '../types';

export const lunomi: AiProviderConfig = {
  label: 'Lunomi',
  description: 'DeepSeek and Qwen chat models',
  apiKeyUrl: 'https://lunomi.io/keys',
  protocol: 'openai',
  baseUrl: 'https://api.lunomi.io/v1',
};
