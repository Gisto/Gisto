import { renderHook, waitFor, act } from '@testing-library/react';
import { vi } from 'vitest';

import {
  globalState,
  useStoreValue,
  updateSettings,
  setSnippetOpenInEditor,
  defaultSettings,
  loadSettingsFromLocalStorage,
} from './globalState';

describe('globalState', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    globalState.setState({
      isLoading: false,
      loadingProgress: 0,
      search: '',
      snippets: [],
      openInEditor: {},
    });
  });

  describe('useStoreValue', () => {
    it('should return the current value from store', () => {
      const { result } = renderHook(() => useStoreValue('isLoggedIn'));

      expect(result.current).toBe(false);
    });

    it('should update when store changes', async () => {
      const { result } = renderHook(() => useStoreValue('isLoggedIn'));

      act(() => {
        globalState.setState({ isLoggedIn: true });
      });

      await waitFor(() => {
        expect(result.current).toBe(true);
      });
    });

    it('should return isLoading state', () => {
      const { result } = renderHook(() => useStoreValue('isLoading'));
      expect(result.current).toBe(false);
    });

    it('should return loadingProgress state', () => {
      const { result } = renderHook(() => useStoreValue('loadingProgress'));
      expect(result.current).toBe(0);
    });

    it('should return search state', () => {
      const { result } = renderHook(() => useStoreValue('search'));
      expect(result.current).toBe('');
    });

    it('should return snippets array', () => {
      const { result } = renderHook(() => useStoreValue('snippets'));
      expect(result.current).toEqual([]);
    });

    it('should return totalSnippetCount', () => {
      const { result } = renderHook(() => useStoreValue('totalSnippetCount'));
      expect(result.current).toBe(0);
    });

    it('should return apiRateLimits', () => {
      const { result } = renderHook(() => useStoreValue('apiRateLimits'));
      expect(result.current).toBeNull();
    });
  });

  describe('updateSettings', () => {
    beforeEach(() => {
      // Reset to default
      globalState.setState({ settings: defaultSettings });
    });

    it('should update settings with flat key', () => {
      updateSettings({ language: 'fr' });

      expect(globalState.getState().settings.language).toBe('fr');
    });

    it('should update nested settings', () => {
      updateSettings({ 'editor.fontSize': 14 } as Record<string, unknown>);

      expect(globalState.getState().settings.editor.fontSize).toBe(14);
    });

    it('should handle multiple updates', () => {
      updateSettings({ language: 'es', 'editor.fontSize': 16 } as Record<string, unknown>);

      const settings = globalState.getState().settings;
      expect(settings.language).toBe('es');
      expect(settings.editor.fontSize).toBe(16);
    });

    it('should update theme setting', () => {
      updateSettings({ theme: 'dark' });

      expect(globalState.getState().settings.theme).toBe('dark');
    });

    it('should update sidebarCollapsedByDefault', () => {
      updateSettings({ sidebarCollapsedByDefault: true });

      expect(globalState.getState().settings.sidebarCollapsedByDefault).toBe(true);
    });

    it('should update ai settings', () => {
      updateSettings({ 'ai.activeAiProvider': 'claude' } as Record<string, unknown>);

      expect(globalState.getState().settings.ai.activeAiProvider).toBe('claude');
    });
  });

  describe('loadSettingsFromLocalStorage', () => {
    const SETTINGS_KEY = 'gisto-app-settings';

    afterEach(() => {
      localStorage.clear();
    });

    it('resets an unknown active provider and removes its orphaned key', () => {
      localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({
          ai: { activeAiProvider: 'groq', model: 'llama-3.3-70b-versatile', groqApiKey: 'secret' },
        })
      );

      const settings = loadSettingsFromLocalStorage();

      expect(settings.ai.activeAiProvider).toBe('openrouter');
      expect(settings.ai).not.toHaveProperty('groqApiKey');
      expect(settings.ai.model).not.toBe('llama-3.3-70b-versatile');
    });

    it('preserves a valid provider, model, and key', () => {
      localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({ ai: { activeAiProvider: 'openai', openaiApiKey: 'k', model: 'gpt-4o' } })
      );

      const settings = loadSettingsFromLocalStorage();

      expect(settings.ai.activeAiProvider).toBe('openai');
      expect(settings.ai.openaiApiKey).toBe('k');
      expect(settings.ai.model).toBe('gpt-4o');
    });

    it('does not mutate the shared default settings', () => {
      localStorage.setItem(
        SETTINGS_KEY,
        JSON.stringify({ ai: { activeAiProvider: 'openai', model: 'gpt-4o' } })
      );

      loadSettingsFromLocalStorage();

      expect(defaultSettings.ai.activeAiProvider).toBe('openrouter');
      expect(defaultSettings.ai.model).not.toBe('gpt-4o');
    });

    it('falls back to defaults when stored settings are corrupted', () => {
      localStorage.setItem(SETTINGS_KEY, '{not json');

      expect(loadSettingsFromLocalStorage()).toEqual(defaultSettings);
    });

    it('falls back to defaults when stored settings are not an object', () => {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify('nope'));

      expect(loadSettingsFromLocalStorage()).toEqual(defaultSettings);
    });

    it('replaces a corrupted AI block with defaults', () => {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ai: ['bad'] }));

      const settings = loadSettingsFromLocalStorage();

      expect(settings.ai.activeAiProvider).toBe('openrouter');
    });
  });

  describe('setSnippetOpenInEditor', () => {
    it('should mark a snippet as open in the external editor', () => {
      setSnippetOpenInEditor('snippet-1', true);

      expect(globalState.getState().openInEditor).toEqual({ 'snippet-1': true });
    });

    it('should clear the marker when the editor session closes', () => {
      setSnippetOpenInEditor('snippet-1', true);
      setSnippetOpenInEditor('snippet-1', false);

      expect(globalState.getState().openInEditor).toEqual({});
    });

    it('should keep markers for other snippets', () => {
      setSnippetOpenInEditor('snippet-1', true);
      setSnippetOpenInEditor('snippet-2', true);
      setSnippetOpenInEditor('snippet-1', false);

      expect(globalState.getState().openInEditor).toEqual({ 'snippet-2': true });
    });
  });
});
