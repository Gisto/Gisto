export const MINIMAX_M4 = 'MiniMax-M4';
export const MINIMAX_TEXT_MODELS = ['MiniMax-M3.1-Flash', MINIMAX_M4, 'MiniMax-M3'] as const;

export const MINIMAX_M4_EFFORTS = ['low', 'medium', 'high', 'xhigh', 'max'] as const;
export type MiniMaxM4Effort = (typeof MINIMAX_M4_EFFORTS)[number];
