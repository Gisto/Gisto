import type { AiProviderConfig } from '../types';

import { OllamaIcon } from '@/components/icons';

export const ollama: AiProviderConfig = {
  label: 'Ollama',
  icon: OllamaIcon,
  description: 'Local & remote models',
  apiKeyUrl: 'https://ollama.com/download',
  protocol: 'ollama',
  requiresApiKey: false,
};
