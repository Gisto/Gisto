import type { AiProviderConfig } from '../types';

export const kunavo: AiProviderConfig = {
  label: 'Kunavo',
  description: 'Claude and GPT chat models (pay per use)',
  apiKeyUrl: 'https://kunavo.com/app/keys',
  protocol: 'openai',
  baseUrl: 'https://api.kunavo.com/v1',
};
