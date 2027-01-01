import { render } from '@testing-library/react';

import {
  OpenAIIcon,
  GeminiIcon,
  ClaudeIcon,
  MiniMaxIcon,
  OpenRouterIcon,
  OllamaIcon,
  UberLLMIcon,
  AtlasCloudIcon,
  MorseIcon,
  WorldRouterIcon,
  AtlaraIcon,
  StraitlyIcon,
  HopscotchIcon,
  Bf16Icon,
  InfronIcon,
  RequestyIcon,
  TrustedRouterIcon,
  GitHubIcon,
  GitLabIcon,
} from '.';

describe('Icons', () => {
  it('renders OpenAIIcon', () => {
    const { asFragment } = render(<OpenAIIcon />);
    expect(asFragment()).toBeDefined();
  });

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

  it('renders OpenRouterIcon', () => {
    const { asFragment } = render(<OpenRouterIcon />);
    expect(asFragment()).toBeDefined();
  });

  it('renders OllamaIcon', () => {
    const { asFragment } = render(<OllamaIcon />);
    expect(asFragment()).toBeDefined();
  });

  it('renders UberLLMIcon', () => {
    const { asFragment } = render(<UberLLMIcon />);
    expect(asFragment()).toBeDefined();
  });

  it('renders AtlasCloudIcon', () => {
    const { asFragment } = render(<AtlasCloudIcon />);
    expect(asFragment()).toBeDefined();
  });

  it('renders MorseIcon', () => {
    const { asFragment } = render(<MorseIcon />);
    expect(asFragment()).toBeDefined();
  });

  it('renders WorldRouterIcon', () => {
    const { asFragment } = render(<WorldRouterIcon />);
    expect(asFragment()).toBeDefined();
  });

  it('renders AtlaraIcon', () => {
    const { asFragment } = render(<AtlaraIcon />);
    expect(asFragment()).toBeDefined();
  });

  it('renders StraitlyIcon', () => {
    const { asFragment } = render(<StraitlyIcon />);
    expect(asFragment()).toBeDefined();
  });

  it('renders Bf16Icon', () => {
    const { asFragment } = render(<Bf16Icon />);
    expect(asFragment()).toBeDefined();
  });

  it('renders HopscotchIcon', () => {
    const { asFragment } = render(<HopscotchIcon />);
    expect(asFragment()).toBeDefined();
  });

  it('labels the Infron icon', () => {
    const { getByRole } = render(<InfronIcon />);
    expect(getByRole('img', { name: 'Infron' })).toBeDefined();
  });

  it('renders RequestyIcon', () => {
    const { asFragment } = render(<RequestyIcon />);
    expect(asFragment()).toBeDefined();
  });

  it('renders TrustedRouterIcon', () => {
    const { asFragment } = render(<TrustedRouterIcon />);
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
