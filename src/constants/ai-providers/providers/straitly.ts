import type { AiProviderConfig } from '../types';

export const straitly: AiProviderConfig = {
  label: 'Straitly',
  description: 'One OpenAI-compatible key for Claude, GPT, Gemini, DeepSeek & more',
  apiKeyUrl: 'https://straitly.ai/app/keys',
  protocol: 'openai',
  baseUrl: 'https://api.straitly.ai/v1',
};
