export const MINIMAX_M4 = 'MiniMax-M4';
const MINIMAX_FLASH = 'MiniMax-M3.1-Flash';
export const MINIMAX_TEXT_MODELS = [MINIMAX_FLASH, MINIMAX_M4, 'MiniMax-M3'] as const;

export const MINIMAX_REASONING_EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'] as const;
export type MiniMaxReasoningEffort = (typeof MINIMAX_REASONING_EFFORTS)[number];

export function supportsMiniMaxReasoningEffort(model: unknown): boolean {
  return model === MINIMAX_M4 || model === MINIMAX_FLASH;
}
