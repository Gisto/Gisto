import type { AiProviderConfig } from '../types';

export const trustedrouter: AiProviderConfig = {
  label: 'TrustedRouter',
  description: 'OpenAI-compatible router with attested, encrypted gateways',
  apiKeyUrl: 'https://trustedrouter.com/console/api-keys?utm_source=gisto',
  protocol: 'openai',
  baseUrl: 'https://api.trustedrouter.com/v1',
};
