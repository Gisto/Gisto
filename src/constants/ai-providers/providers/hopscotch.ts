import type { AiProviderConfig } from '../types';

export const hopscotch: AiProviderConfig = {
  label: 'Hopscotch',
  description: 'OpenAI-compatible LLM router with 500+ models at provider rate-card prices',
  apiKeyUrl: 'https://platform.hopscotchlabs.ai/keys',
  protocol: 'openai',
  baseUrl: 'https://api.hopscotchlabs.ai/v1',
};
