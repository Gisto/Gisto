import type { AiProviderConfig } from '../types';

export const bf16: AiProviderConfig = {
  label: 'bf16.ai',
  description: 'Open-weight chat models & smart router (1M context)',
  apiKeyUrl: 'https://bf16.ai/dashboard/keys',
  protocol: 'openai',
  baseUrl: 'https://api.bf16.ai/v1',
};
