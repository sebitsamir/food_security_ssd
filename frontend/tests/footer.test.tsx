import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Footer } from '@/components/layout/Footer';

vi.mock('next/link', () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>{children}</a>
  ),
}));

describe('Footer', () => {
  it('provides clear site navigation, boundary attribution, and a risk disclaimer', () => {
    render(<Footer meta={{
      synthetic: false,
      source: 'Boundary source',
      attribution: 'Boundaries: geoBoundaries / OCHA.',
      license: 'CC BY 4.0',
    }} />);

    expect(screen.getByRole('contentinfo')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Forecasts' })).toHaveAttribute('href', '/forecasts');
    expect(screen.getByRole('link', { name: 'Counties' })).toHaveAttribute('href', '/counties');
    expect(screen.getByText('Boundaries: geoBoundaries / OCHA.')).toBeInTheDocument();
    expect(screen.getByText('Modeled probabilities are not official IPC classifications.')).toBeInTheDocument();
  });
});
