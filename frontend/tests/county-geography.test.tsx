import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { CountyGeographyDirectory } from '@/components/counties/CountyGeographyDirectory';
import type { AreaCollection } from '@/lib/schemas';
import { states } from './fixtures';

const counties: AreaCollection = {
  type: 'FeatureCollection',
  features: [
    {
      type: 'Feature',
      properties: { pcode: 'C1', name: 'River County', parent: 'S1' },
      geometry: { type: 'Polygon', coordinates: [[[27, 5], [28, 5], [28, 6], [27, 6], [27, 5]]] },
    },
    {
      type: 'Feature',
      properties: { pcode: 'C2', name: 'Hill County', parent: 'S2' },
      geometry: { type: 'Polygon', coordinates: [[[30, 5], [31, 5], [31, 6], [30, 6], [30, 5]]] },
    },
  ],
};

describe('CountyGeographyDirectory', () => {
  it('shows real geographic identifiers and parent states without forecast values', () => {
    render(<CountyGeographyDirectory counties={counties} states={states} />);
    expect(screen.getByRole('status')).toHaveTextContent('Forecast estimates are unavailable');
    expect(screen.getByText('C1')).toBeInTheDocument();
    expect(screen.getByText('River County')).toBeInTheDocument();
    expect(screen.queryByRole('group', { name: /Geographic map/ })).not.toBeInTheDocument();
    expect(screen.getByText('Showing 1–2 of 2')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Browse by state' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Alpha 1 county/ })).toBeInTheDocument();
    expect(screen.queryByText(/^\d+(\.\d+)?%$/)).not.toBeInTheDocument();
  });

  it('searches county and state names and filters by state', async () => {
    const user = userEvent.setup();
    render(<CountyGeographyDirectory counties={counties} states={states} />);

    await user.type(screen.getByRole('searchbox', { name: 'Search counties and states' }), 'beta');
    expect(screen.getByText('Hill County')).toBeInTheDocument();
    expect(screen.queryByText('River County')).not.toBeInTheDocument();

    await user.clear(screen.getByRole('searchbox', { name: 'Search counties and states' }));
    await user.selectOptions(screen.getByRole('combobox', { name: 'Filter counties by state' }), 'S1');
    expect(screen.getByText('Alpha', { selector: 'p' })).toBeInTheDocument();
    expect(screen.getByText('Showing 1–1 of 1')).toBeInTheDocument();
    expect(screen.getByText('River County')).toBeInTheDocument();
    expect(screen.queryByText('Hill County')).not.toBeInTheDocument();
  });

  it('reports an empty search and accurate result count', async () => {
    const user = userEvent.setup();
    render(<CountyGeographyDirectory counties={counties} states={states} />);
    await user.type(screen.getByRole('searchbox', { name: 'Search counties and states' }), 'not a county');
    expect(screen.queryByText(/Showing/)).not.toBeInTheDocument();
    expect(screen.getByText('No counties match your search and state filter.')).toBeInTheDocument();
  });

  it('filters from the state cards and paginates long county lists', async () => {
    const user = userEvent.setup();
    const manyCounties: AreaCollection = {
      ...counties,
      features: Array.from({ length: 15 }, (_, index) => ({
        ...counties.features[0]!,
        properties: { pcode: `C${index + 1}`, name: `County ${String(index + 1).padStart(2, '0')}`, parent: 'S1' },
      })),
    };
    render(<CountyGeographyDirectory counties={manyCounties} states={states} />);
    await user.click(screen.getByRole('button', { name: /Alpha 15 counties/ }));
    expect(screen.getByText('County 01')).toBeInTheDocument();
    expect(screen.queryByText('Hill County')).not.toBeInTheDocument();
    expect(screen.getByText('Showing 1–12 of 15')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('County 13')).toBeInTheDocument();
    expect(screen.queryByText('County 01')).not.toBeInTheDocument();
    expect(screen.getByText('Showing 13–15 of 15')).toBeInTheDocument();
  });
});
