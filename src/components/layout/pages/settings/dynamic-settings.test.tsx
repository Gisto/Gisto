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
      apiKeys: { atlascloud: 'atlas-key', openai: 'openai-key', groq: 'orphaned-key' },
    });

    expect(screen.getByDisplayValue('atlas-key')).toBeInTheDocument();
    expect(screen.queryByDisplayValue('openai-key')).not.toBeInTheDocument();
    expect(screen.queryByDisplayValue('orphaned-key')).not.toBeInTheDocument();
    expect(screen.getAllByText('API Key')).toHaveLength(1);
  });

  it('shows the Ollama key only in remote mode', () => {
    const settings = { activeAiProvider: 'ollama', apiKeys: { ollama: 'ollama-key' } };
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

  it.each(['javascript:noop()', 'http://example.com/key', 'https://user:pass@example.com', ''])(
    'omits unusable key links (%s) without hiding the input',
    (url) => {
      const original = AI_PROVIDERS.openai.apiKeyUrl;
      try {
        AI_PROVIDERS.openai.apiKeyUrl = url;
        renderSettings({ activeAiProvider: 'openai', apiKeys: { openai: '' } });
        expect(screen.queryByRole('link')).not.toBeInTheDocument();
        expect(screen.getByLabelText('API Key')).toBeInTheDocument();
      } finally {
        AI_PROVIDERS.openai.apiKeyUrl = original;
      }
    }
  );

  it.each(Object.entries(AI_PROVIDERS))(
    'renders exactly the active %s key field and hides stale keys',
    (id, provider) => {
      renderSettings({
        activeAiProvider: id,
        apiKeys: { [id]: 'active-secret', legacyProvider: 'stale-secret' },
        ollamaMode: 'remote',
      });

      expect(screen.getByDisplayValue('active-secret')).toBeInTheDocument();
      expect(screen.queryByDisplayValue('stale-secret')).not.toBeInTheDocument();
      expect(screen.getByLabelText('API Key')).toHaveValue('active-secret');
      if (id === 'ollama') {
        expect(screen.queryByRole('link')).not.toBeInTheDocument();
      } else {
        const apiKeyUrl = provider.apiKeyUrl ?? '';
        const link = screen.getByRole('link', {
          name: `Get your ${provider.label} API key at ${apiKeyUrl}.`,
        });
        expect(link).toHaveAttribute('href', new URL(apiKeyUrl).href);
        expect(link).toHaveAttribute('target', '_blank');
        expect(link).toHaveAttribute('rel', 'noopener noreferrer');
      }
    }
  );
});
