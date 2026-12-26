import type { AiProviderConfig } from '../types';

export const morse: AiProviderConfig = {
  label: 'Morse',
  description: 'Private & uncensored models',
  apiKeyUrl: 'https://trymorse.ai/inference?src=gh-gisto',
  protocol: 'openai',
  baseUrl: 'https://inference.trymorse.ai/v1',
};
