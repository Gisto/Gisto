import { fireEvent, render, screen } from '@testing-library/react';

import { ProviderIcon } from './provider-icon';

import { AI_PROVIDERS } from '@/constants/ai-providers';

describe('ProviderIcon', () => {
  it('uses the explicit icon when provided', () => {
    const { container } = render(<ProviderIcon provider={AI_PROVIDERS.gemini} />);
    expect(container.querySelector('svg')).toBeTruthy();
    expect(container.querySelector('img')).toBeNull();
  });

  it('loads the favicon from the apiKeyUrl origin when no icon is provided', () => {
    const { container } = render(<ProviderIcon provider={AI_PROVIDERS.xai} />);
    const img = container.querySelector('img');
    expect(img?.getAttribute('src')).toBe('https://console.x.ai/favicon.ico');
  });

  it('uses an explicit iconUrl when configured', () => {
    const { container } = render(<ProviderIcon provider={AI_PROVIDERS.openai} />);
    const img = container.querySelector('img');
    expect(img?.getAttribute('src')).toBe('https://openai.com/favicon.ico');
  });

  it('falls back to the default icon when the favicon fails', () => {
    const { container } = render(<ProviderIcon provider={AI_PROVIDERS.xai} />);
    fireEvent.error(container.querySelector('img')!);
    expect(container.querySelector('img')).toBeNull();
    expect(container.querySelector('svg')).toBeTruthy();
    expect(screen.queryByRole('img')).toBeNull();
  });
});
