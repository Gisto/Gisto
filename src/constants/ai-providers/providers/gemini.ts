import type { AiProviderConfig } from '../types';

import { GeminiIcon } from '@/components/icons';

export const gemini: AiProviderConfig = {
  label: 'Gemini',
  icon: GeminiIcon,
  description: 'Google AI',
  apiKeyUrl: 'https://aistudio.google.com/app/apikey',
  protocol: 'gemini',
};
