import type { AiProviderConfig } from '../types';

export const openai: AiProviderConfig = {
  label: 'OpenAI',
  description: 'GPT models',
  apiKeyUrl: 'https://platform.openai.com/api-keys',
  iconUrl: 'https://openai.com/favicon.ico',
  protocol: 'openai',
  baseUrl: 'https://api.openai.com/v1',
};
