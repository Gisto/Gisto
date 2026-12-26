import { useEffect, useState } from 'react';

import { Store } from './store.ts';

import type { MiniMaxReasoningEffort } from '@/constants/minimax-models.ts';

import {
  sanitizeAiSettings,
  type AiApiKeyField,
  type AiProviderId,
} from '@/constants/ai-providers.ts';
import { SnippetEnrichedType } from '@/types/snippet.ts';

const SETTINGS_STORAGE_KEY = 'gisto-app-settings';

export type StoreStateType = {
  user: Record<string, unknown> | null;
  isLoggedIn: boolean;
  isLoading: boolean;
  loadingProgress: number;
  totalSnippetCount: number;
  snippets: SnippetEnrichedType[] | [];
  openInEditor: Record<string, boolean>;
  search: string;
  apiRateLimits: {
    limit: number;
    remaining: number;
    reset: string;
  } | null;
  settings: {
    language: 'en' | 'fr' | 'es' | 'de' | 'it' | 'ru' | 'zh' | 'ja';
    theme: 'system' | 'light' | 'dark';
    baseColor: string;
    headingFont: string;
    numbersFont: string;
    bodyFont: string;
    newSnippetDefaultLanguage: string;
    sidebarCollapsedByDefault: boolean;
    filesCollapsedByDefault: boolean;
    newSnippetPublicByDefault: boolean;
    jsonPreviewCollapsedByDefault: boolean;
    filesPreviewEnabledByDefault: boolean;
    sortFilesByMarkdownFirst: boolean;
    /** Enables the structured snippet kinds (todo, kanban, doc, flashcards). */
    specialSnippetKinds: boolean;
    sidebarViewMode: 'list' | 'tags' | 'languages';
    editor: {
      fontFamily: string;
      fontLigatures: boolean;
      fontSize: number;
      lineHeight: number;
      tabSize: number;
      insertSpaces: boolean;
      detectIndentation: boolean;
      wordWrap: 'wordWrapColumn' | 'on' | 'off' | 'bounded';
      wordWrapColumn: number;
      lineNumbers: 'on' | 'off';
      formatOnPaste: boolean;
      formatOnType: boolean;
      codeLens: boolean;
      smoothScrolling: boolean;
      renderWhitespace: 'none' | 'boundary' | 'selection' | 'trailing' | 'all';
      renderLineHighlight: 'all' | 'line' | 'none' | 'gutter';
      minimap: { enabled: boolean };
    };
    externalEditor: {
      command: string;
    };
    ai: {
      activeAiProvider: AiProviderId;
      minimaxRegion: 'global_en' | 'cn_zh';
      minimaxProtocol: 'openai' | 'anthropic';
      minimaxReasoningEffort: MiniMaxReasoningEffort;
      ollamaMode: 'local' | 'remote';
      ollamaBaseUrl?: string;
      model: string;
      temperature: number;
      cleanJson: boolean;
    } & Partial<Record<AiApiKeyField, string>>;
    activeSnippetProvider: 'github' | 'gitlab' | 'local' | 'snippet-bin';
    snippetBinBaseUrl: string;
    dashboardSnippetsOverTimeRange: '7days' | '30days' | '6months' | '1year';
  };
};

export type SettingsType = StoreStateType['settings'];

function saveSettingsToLocalStorage(settings: SettingsType) {
  if (typeof localStorage === 'undefined') return;

  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

function deepMerge(target: Record<string, unknown>, source: Record<string, unknown>) {
  for (const key of Object.keys(source)) {
    const value = source[key];
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const current = target[key];
      const base =
        current && typeof current === 'object' && !Array.isArray(current)
          ? { ...(current as Record<string, unknown>) }
          : {};
      target[key] = deepMerge(base, value as Record<string, unknown>);
    } else {
      target[key] = value;
    }
  }
  return target;
}

function migrateSettings(settings: Record<string, unknown>): SettingsType {
  // Replace a corrupted AI block so defaults can fill it in later.
  if (settings.ai !== undefined && settings.ai !== null) {
    if (typeof settings.ai !== 'object' || Array.isArray(settings.ai)) {
      delete settings.ai;
    }
  }

  // Migrate old API key structure to new AI section
  if (settings.geminiApiKey || settings.openRouterApiKey || settings.openaiApiKey) {
    if (!settings.ai) {
      settings.ai = {};
    }
    const ai = settings.ai as Record<string, unknown>;
    if (settings.geminiApiKey && !ai.geminiApiKey) {
      ai.geminiApiKey = settings.geminiApiKey;
    }
    if (settings.openRouterApiKey && !ai.openRouterApiKey) {
      ai.openRouterApiKey = settings.openRouterApiKey;
    }
    if (settings.openaiApiKey && !ai.openaiApiKey) {
      ai.openaiApiKey = settings.openaiApiKey;
    }
    // Remove old keys
    delete settings.geminiApiKey;
    delete settings.openRouterApiKey;
    delete settings.openaiApiKey;
  }

  const ai = settings.ai as Record<string, unknown> | undefined;
  if (ai?.minimaxM4Effort !== undefined) {
    ai.minimaxReasoningEffort ??= ai.minimaxM4Effort;
    delete ai.minimaxM4Effort;
  }
  if (ai) {
    sanitizeAiSettings(ai);
  }

  // NOTE: cleanJson, model and temperature are intentional settings — do not remove them during migration.

  // Upgrade the pre-2.19 default typeface and accent to the current design system.
  if (
    settings.bodyFont === 'Titillium Web' &&
    settings.headingFont === 'Titillium Web' &&
    settings.numbersFont === 'Bodoni Moda'
  ) {
    settings.bodyFont = 'Geist';
    settings.headingFont = 'Geist';
    settings.numbersFont = 'Geist Mono';
  }

  return settings as SettingsType;
}

export function loadSettingsFromLocalStorage(): SettingsType {
  if (typeof localStorage === 'undefined') {
    return defaultSettings;
  }

  const storedSettings = localStorage.getItem(SETTINGS_STORAGE_KEY);
  if (!storedSettings) {
    return defaultSettings;
  }

  let parsedSettings: unknown;
  try {
    parsedSettings = JSON.parse(storedSettings);
  } catch {
    return defaultSettings;
  }

  if (!parsedSettings || typeof parsedSettings !== 'object' || Array.isArray(parsedSettings)) {
    return defaultSettings;
  }

  const migrated = migrateSettings(parsedSettings as Record<string, unknown>);
  return deepMerge({ ...defaultSettings }, migrated) as SettingsType;
}

export const defaultSettings: SettingsType = {
  theme: 'system',
  baseColor: '201 45.5% 45.3%',
  headingFont: 'Geist',
  numbersFont: 'Geist Mono',
  bodyFont: 'Geist',
  language: 'en',
  newSnippetDefaultLanguage: 'Text',
  sidebarCollapsedByDefault: false,
  filesCollapsedByDefault: false,
  newSnippetPublicByDefault: false,
  jsonPreviewCollapsedByDefault: true,
  filesPreviewEnabledByDefault: true,
  sortFilesByMarkdownFirst: false,
  specialSnippetKinds: true,
  sidebarViewMode: 'list',
  editor: {
    fontFamily: 'JetBrains Mono',
    fontLigatures: false,
    fontSize: 13,
    lineHeight: 20,
    tabSize: 2,
    insertSpaces: true,
    detectIndentation: true,
    wordWrap: 'wordWrapColumn',
    wordWrapColumn: 80,
    lineNumbers: 'on',
    formatOnPaste: true,
    formatOnType: true,
    codeLens: false,
    smoothScrolling: true,
    renderWhitespace: 'selection',
    renderLineHighlight: 'line',
    minimap: { enabled: false },
  },
  externalEditor: {
    command: 'code',
  },
  ai: {
    activeAiProvider: 'openrouter',
    geminiApiKey: '',
    openRouterApiKey: '',
    openaiApiKey: '',
    claudeApiKey: '',
    minimaxApiKey: '',
    minimaxRegion: 'global_en',
    minimaxProtocol: 'openai',
    minimaxReasoningEffort: 'max',
    ollamaMode: 'local',
    ollamaBaseUrl: '',
    ollamaApiKey: '',
    uberllmApiKey: '',
    atlascloudApiKey: '',
    kunavoApiKey: '',
    lunomiApiKey: '',
    morseApiKey: '',
    worldrouterApiKey: '',
    atlaraApiKey: '',
    straitlyApiKey: '',
    bf16ApiKey: '',
    hopscotchApiKey: '',
    requestyApiKey: '',
    trustedrouterApiKey: '',
    droprouterApiKey: '',
    model: 'meta-llama/llama-3.2-3b-instruct:free',
    temperature: 0.2,
    cleanJson: true,
  },
  activeSnippetProvider: 'github',
  snippetBinBaseUrl: '/api',
  dashboardSnippetsOverTimeRange: '6months',
};

export const globalState = new Store<StoreStateType>({
  user: null,
  isLoggedIn: false,
  isLoading: false,
  loadingProgress: 0,
  totalSnippetCount: 0,
  snippets: [],
  openInEditor: {},
  search: '',
  apiRateLimits: null,
  settings: loadSettingsFromLocalStorage() as SettingsType,
});

if (import.meta.env.MODE !== 'production') {
  // @ts-expect-error I just need this, let me :)
  window.globalState = globalState;
}

export function useStoreValue<K extends keyof StoreStateType>(store: K) {
  const [value, setValue] = useState<StoreStateType[K]>(globalState.getState()[store]);

  useEffect(() => {
    return globalState.subscribe((state) => setValue(state[store]));
  }, [store]);

  return value;
}

export function updateSettings(newSettings: Partial<SettingsType>) {
  const currentSettings = globalState.getState().settings as SettingsType;
  const updatedSettings = { ...currentSettings };

  Object.entries(newSettings).forEach(([path, value]) => {
    if (path.includes('.')) {
      setNestedProperty(updatedSettings, path, value);
    } else {
      if (path in updatedSettings) {
        // @ts-expect-error TODO
        updatedSettings[path as string] = value;
      }
    }
  });

  globalState.setState({ settings: updatedSettings });
}

export function setSnippetOpenInEditor(snippetId: string, open: boolean) {
  const next = { ...globalState.getState().openInEditor };
  if (open) {
    next[snippetId] = true;
  } else {
    delete next[snippetId];
  }
  globalState.setState({ openInEditor: next });
}

function setNestedProperty(obj: { [key: string]: unknown }, path: string, value: unknown): void {
  const keys = path.split('.');
  let current = obj;
  for (let i = 0; i < keys.length - 1; i++) {
    const key = keys[i];
    const existing = current[key];
    const next =
      existing && typeof existing === 'object' && !Array.isArray(existing)
        ? { ...(existing as Record<string, unknown>) }
        : {};
    current[key] = next;
    current = next;
  }
  current[keys[keys.length - 1]] = value;
}

globalState.subscribe((state) => {
  saveSettingsToLocalStorage(state.settings);
});
