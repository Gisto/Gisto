export const DEFAULT_LITELLM_BASE_URL = 'http://localhost:4000';

/** Accept the proxy root with or without a trailing `/v1` and slashes. */
function normalizeBaseUrl(url: string): string {
  return url.replace(/\/+$/, '').replace(/\/v1$/i, '');
}

export function resolveLiteLLMEndpoint(baseUrl?: string) {
  const base = baseUrl?.trim() ? normalizeBaseUrl(baseUrl.trim()) : DEFAULT_LITELLM_BASE_URL;

  return {
    baseUrl: base,
    chatUrl: `${base}/v1/chat/completions`,
    modelsUrl: `${base}/v1/models`,
    // Proxy-only route: model aliases with their mode (chat, embedding, ...),
    // context window and per-token cost from the proxy config.
    modelInfoUrl: `${base}/model/info`,
  };
}
