import type { AiProviderConfig } from '../types';

export const atlara: AiProviderConfig = {
  label: 'Atlara',
  description: 'Local-first API: open models, Claude, GPT & Gemini with one key',
  apiKeyUrl: 'https://cloud.atlara.ai',
  protocol: 'openai',
  baseUrl: 'https://api.atlara.ai/v1',
};
