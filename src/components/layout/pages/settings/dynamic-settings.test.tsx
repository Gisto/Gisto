import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

vi.mock('@/components/theme/theme-provider.tsx', () => ({
  useTheme: () => ({ setTheme: vi.fn() }),
}));
vi.mock('@/hooks/use-google-fonts', () => ({
  useGoogleFonts: () => ({ fonts: [], isLoading: false }),
}));
vi.mock('@/hooks/use-ai-models', () => ({
  useAiModels: () => ({ models: [], isLoading: false, error: null, refresh: vi.fn() }),
  includeSelectedModel: (models: unknown[]) => models,
}));

import { DynamicSettings } from './dynamic-settings';

import { TooltipProvider } from '@/components/ui/tooltip';
import { AI_PROVIDERS } from '@/constants/ai-providers';

const renderSettings = (settings: Record<string, unknown>) =>
  render(
    <TooltipProvider>
      <DynamicSettings settings={settings} onChange={() => {}} path="ai" />
    </TooltipProvider>
  );

describe('DynamicSettings AI API key fields', () => {
  it('renders only the active provider key field', () => {
    renderSettings({
      activeAiProvider: 'atlascloud',
      atlascloudApiKey: 'atlas-key',
      openaiApiKey: 'openai-key',
      groqApiKey: 'orphaned-key',
    });

    expect(screen.getByDisplayValue('atlas-key')).toBeInTheDocument();
    expect(screen.queryByDisplayValue('openai-key')).not.toBeInTheDocument();
    expect(screen.queryByDisplayValue('orphaned-key')).not.toBeInTheDocument();
    expect(screen.getAllByText('API Key')).toHaveLength(1);
  });

  it('shows the Ollama key only in remote mode', () => {
    const settings = { activeAiProvider: 'ollama', ollamaApiKey: 'ollama-key' };
    const { rerender } = renderSettings({ ...settings, ollamaMode: 'local' });
    expect(screen.queryByDisplayValue('ollama-key')).not.toBeInTheDocument();

    rerender(
      <TooltipProvider>
        <DynamicSettings
          settings={{ ...settings, ollamaMode: 'remote' }}
          onChange={() => {}}
          path="ai"
        />
      </TooltipProvider>
    );
    expect(screen.getByDisplayValue('ollama-key')).toBeInTheDocument();
  });

  it('shows the LiteLLM proxy URL and optional key only for LiteLLM', () => {
    const settings = {
      litellmBaseUrl: 'https://llm.example.com',
      litellmApiKey: 'sk-litellm-virtual',
    };
    const { rerender } = renderSettings({ ...settings, activeAiProvider: 'openai' });
    expect(screen.queryByDisplayValue('https://llm.example.com')).not.toBeInTheDocument();
    expect(screen.queryByDisplayValue('sk-litellm-virtual')).not.toBeInTheDocument();

    rerender(
      <TooltipProvider>
        <DynamicSettings
          settings={{ ...settings, activeAiProvider: 'litellm' }}
          onChange={() => {}}
          path="ai"
        />
      </TooltipProvider>
    );
    expect(screen.getByDisplayValue('https://llm.example.com')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('http://localhost:4000')).toBeInTheDocument();
    expect(screen.getByDisplayValue('sk-litellm-virtual')).toBeInTheDocument();
    expect(screen.getByText('(optional)')).toBeInTheDocument();
  });

  it.each(Object.entries(AI_PROVIDERS))(
    'renders exactly the active %s key field and hides stale keys',
    (id, provider) => {
      renderSettings({
        activeAiProvider: id,
        [provider.apiKeyField]: 'active-secret',
        ollamaMode: 'remote',
        legacyProviderApiKey: 'stale-secret',
      });

      expect(screen.getByDisplayValue('active-secret')).toBeInTheDocument();
      expect(screen.queryByDisplayValue('stale-secret')).not.toBeInTheDocument();
      expect(screen.getAllByText('API Key')).toHaveLength(1);
    }
  );
});
