export type AiProtocol = 'openai' | 'anthropic' | 'gemini' | 'minimax' | 'ollama';

export interface AiProviderConfig {
  icon?: React.ComponentType<{ className?: string }>;
  label: string;
  description?: string;
  apiKeyUrl?: string;
  iconUrl?: string;
  /** Wire format; defaults to 'openai'. */
  protocol?: AiProtocol;
  /** Base URL for openai/anthropic providers; chat and models paths are appended. */
  baseUrl?: string;
  /** Local providers need no key. Defaults to true. */
  requiresApiKey?: boolean;
}

export interface AiProvider extends AiProviderConfig {
  protocol: AiProtocol;
}
