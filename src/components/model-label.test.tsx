import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { ModelLabel } from './model-label';

describe('ModelLabel', () => {
  it('renders a free badge for free models', () => {
    render(<ModelLabel label="Llama 3.2 (Free)" />);

    expect(screen.getByText('Llama 3.2')).toBeInTheDocument();
    expect(screen.getByText('Free')).toBeInTheDocument();
  });

  it('renders the plain label for paid models', () => {
    render(<ModelLabel label="GPT-4o" />);

    expect(screen.getByText('GPT-4o')).toBeInTheDocument();
    expect(screen.queryByText('Free')).not.toBeInTheDocument();
  });
});
