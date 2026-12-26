import { render } from '@testing-library/react';

import { GeminiIcon, ClaudeIcon, MiniMaxIcon, OllamaIcon, GitHubIcon, GitLabIcon } from '.';

describe('Icons', () => {
  it('renders GeminiIcon', () => {
    const { asFragment } = render(<GeminiIcon />);
    expect(asFragment()).toBeDefined();
  });

  it('renders ClaudeIcon', () => {
    const { asFragment } = render(<ClaudeIcon />);
    expect(asFragment()).toBeDefined();
  });

  it('renders MiniMaxIcon', () => {
    const { asFragment } = render(<MiniMaxIcon />);
    expect(asFragment()).toBeDefined();
  });

  it('renders OllamaIcon', () => {
    const { asFragment } = render(<OllamaIcon />);
    expect(asFragment()).toBeDefined();
  });

  it('renders GitHubIcon', () => {
    const { asFragment } = render(<GitHubIcon />);
    expect(asFragment()).toBeDefined();
  });

  it('renders GitLabIcon', () => {
    const { asFragment } = render(<GitLabIcon />);
    expect(asFragment()).toBeDefined();
  });
});
