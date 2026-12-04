import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AreaCollection } from '@/lib/schemas';
import CountiesLayout from '@/app/counties/layout';
import { states } from './fixtures';

const api = vi.hoisted(() => ({
  getAreas: vi.fn(),
  getCounties: vi.fn(),
  resolvePeriod: vi.fn(),
}));

vi.mock('@/lib/api', () => api);
vi.mock('@/components/counties/CountiesShell', () => ({
  CountiesShell: ({ counties, children }: { counties: unknown[]; children: ReactNode }) => (
    <section aria-label="Forecast county directory" data-count={counties.length}>{children}</section>
  ),
}));

const areas: AreaCollection = {
  type: 'FeatureCollection',
  features: [{
    type: 'Feature',
    properties: { pcode: 'A1', name: 'A County', parent: 'S1' },
    geometry: { type: 'Polygon', coordinates: [[[27, 5], [28, 5], [28, 6], [27, 6], [27, 5]]] },
  }],
};

describe('/counties route data selection', () => {
  beforeEach(() => vi.clearAllMocks());

  it('loads actual geography only when no period is published', async () => {
    api.resolvePeriod.mockResolvedValue({ period: null, periods: [] });
    api.getAreas.mockImplementation((level: 'states' | 'counties') =>
      Promise.resolve(level === 'counties' ? areas : states),
    );
    const page = await CountiesLayout({ children: <p>county detail</p> });
    render(page);

    expect(screen.getByRole('status')).toHaveTextContent('Forecast estimates are unavailable');
    expect(screen.getByText('A County')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: /Geographic map/ })).not.toBeInTheDocument();
    expect(api.getAreas).toHaveBeenCalledWith('counties');
    expect(api.getAreas).toHaveBeenCalledWith('states');
    expect(api.getCounties).not.toHaveBeenCalled();
  });

  it('loads county forecast records for the discovered period', async () => {
    api.resolvePeriod.mockResolvedValue({ period: '2026-10', periods: ['2026-10'] });
    api.getCounties.mockResolvedValue({ items: [{ pcode: 'A1' }] });
    api.getAreas.mockResolvedValue(states);
    const page = await CountiesLayout({ children: <p>county detail</p> });
    render(page);

    expect(api.getCounties).toHaveBeenCalledWith('2026-10');
    expect(screen.getByRole('region', { name: 'Forecast county directory' })).toHaveAttribute('data-count', '1');
    expect(screen.getByText('county detail')).toBeInTheDocument();
  });

  it('surfaces unexpected period discovery errors', async () => {
    const failure = new Error('API unavailable');
    api.resolvePeriod.mockRejectedValue(failure);
    await expect(CountiesLayout({ children: <p>county detail</p> })).rejects.toBe(failure);
    expect(api.getAreas).not.toHaveBeenCalled();
  });
});
