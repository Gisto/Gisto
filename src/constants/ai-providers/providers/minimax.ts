import type { AiProviderConfig } from '../types';

import { MiniMaxIcon } from '@/components/icons';

export const minimax: AiProviderConfig = {
  label: 'MiniMax',
  icon: MiniMaxIcon,
  description: 'MiniMax models',
  apiKeyUrl: 'https://platform.minimax.io/user-center/basic-information/interface-key',
  protocol: 'minimax',
};
