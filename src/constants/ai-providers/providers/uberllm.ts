import type { AiProviderConfig } from '../types';

export const uberllm: AiProviderConfig = {
  label: 'MartLLM',
  description: 'Multiple Models',
  apiKeyUrl: 'https://martllm.com/signup?ref=agent:gisto&next=/dashboard/keys',
  protocol: 'openai',
  baseUrl: 'https://api.martllm.com/v1',
};
