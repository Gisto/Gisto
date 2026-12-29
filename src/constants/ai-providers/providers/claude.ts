import type { AiProviderConfig } from '../types';

import { ClaudeIcon } from '@/components/icons';

export const claude: AiProviderConfig = {
  label: 'Claude',
  icon: ClaudeIcon,
  description: 'Anthropic AI',
  apiKeyUrl: 'https://console.anthropic.com/',
  protocol: 'anthropic',
  baseUrl: 'https://api.anthropic.com',
};
