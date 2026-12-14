export const ITEMS_PER_PAGE = 100;

export const PATHS_WITHOUT_SNIPPET_LIST = ['/about', '/settings', '/new-snippet'];

export const EDITOR_OPTIONS = {
  scrollBeyondLastLine: false,
  readOnly: true,
  automaticLayout: true,
  fontFamily: '"JetBrains Mono", "Fira Code", "Fira Mono", monospace',
  fontSize: 13,
  codeLens: true,
};

export * from './ai-providers';
export * from './litellm-endpoints';
export * from './minimax-endpoints';
export * from './ollama-endpoints';
