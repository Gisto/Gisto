import type { AiProviderConfig } from '../types';

export const atlascloud: AiProviderConfig = {
  label: 'Atlas Cloud',
  description: 'Multiple Models',
  apiKeyUrl:
    'https://console.atlascloud.ai/api-keys?utm_source=github&utm_medium=link&utm_campaign=Gisto',
  protocol: 'openai',
  baseUrl: 'https://api.atlascloud.ai/v1',
};
