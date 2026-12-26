import type { AiProviderConfig } from '../types';

export const worldrouter: AiProviderConfig = {
  label: 'WorldRouter',
  description: 'Claude, GPT, Gemini, DeepSeek & GLM with one key',
  apiKeyUrl: 'https://router.worldclaw.ai',
  protocol: 'openai',
  baseUrl: 'https://inference-api.worldrouter.ai/v1',
};
