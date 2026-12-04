'use client';

import { useMemo, useState } from 'react';
import { Panel } from '@/components/ui/Panel';
import { SearchInput, Select } from '@/components/ui/Field';
import type { AreaCollection } from '@/lib/schemas';

type Props = {
  counties: AreaCollection;
  states: AreaCollection;
};

const PAGE_SIZE = 12;

/** Geography-only directory. It never implies forecast data where none is published. */
export function CountyGeographyDirectory({ counties, states }: Props) {
  const [query, setQuery] = useState('');
  const [selectedState, setSelectedState] = useState('');
  const [page, setPage] = useState(1);

  const stateOptions = useMemo(() => {
    const countyCounts = new Map<string, number>();
    counties.features.forEach(({ properties }) => {
      const parent = properties.parent ?? '';
      countyCounts.set(parent, (countyCounts.get(parent) ?? 0) + 1);
    });
    return states.features
      .map(({ properties }) => ({
        pcode: properties.pcode,
        name: properties.name,
        count: countyCounts.get(properties.pcode) ?? 0,
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [counties, states]);

  const stateNames = useMemo(
    () => new Map(stateOptions.map(({ pcode, name }) => [pcode, name])),
    [stateOptions],
  );

  const rows = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return counties.features
      .filter(({ properties }) => {
        const parent = properties.parent ?? '';
        const stateName = stateNames.get(parent) ?? '';
        const matchesQuery =
          !needle ||
          properties.name.toLocaleLowerCase().includes(needle) ||
          stateName.toLocaleLowerCase().includes(needle);
        return matchesQuery && (!selectedState || parent === selectedState);
      })
      .map((feature) => ({
        pcode: feature.properties.pcode,
        name: feature.properties.name,
        stateName:
          stateNames.get(feature.properties.parent ?? '') ??
          'State not identified in geographic data',
      }))
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [counties, query, selectedState, stateNames]);

  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const start = (currentPage - 1) * PAGE_SIZE;
  const visibleRows = rows.slice(start, start + PAGE_SIZE);
  const activeStateName = stateNames.get(selectedState);

  const chooseState = (pcode: string) => {
    setSelectedState((current) => (current === pcode ? '' : pcode));
    setPage(1);
  };

  return (
    <div className="space-y-7">
      <div
        role="status"
        className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-surface px-4 py-3 text-sm text-tx2"
      >
        <span>Forecast estimates are unavailable for this period.</span>
        <span className="text-xs text-tx3">Geographic directory · {states.features.length} states · {counties.features.length} counties</span>
      </div>

      <section aria-labelledby="states-heading" className="space-y-3">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="states-heading" className="text-lg font-medium tracking-tight">Browse by state</h2>
          <span className="text-sm text-tx3">Choose a state to filter counties</span>
        </div>
        <ul className="grid grid-cols-2 gap-3 min-[560px]:grid-cols-3 min-[900px]:grid-cols-5">
          {stateOptions.map((state) => {
            const active = selectedState === state.pcode;
            return (
              <li key={state.pcode}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => chooseState(state.pcode)}
                  className={`group flex min-h-[88px] w-full flex-col justify-between rounded-2xl border p-4 text-left transition-[border-color,background-color,transform] duration-150 hover:-translate-y-0.5 hover:border-info motion-reduce:transform-none ${active ? 'border-info bg-elev' : 'border-line bg-surface'}`}
                >
                  <span className="font-medium leading-snug">{state.name}</span>
                  <span className="text-xs text-tx3">{state.count} {state.count === 1 ? 'county' : 'counties'}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      <Panel className="space-y-4 !p-0">
        <div className="space-y-4 border-b border-line p-4 sm:p-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <h2 className="text-lg font-medium tracking-tight">County directory</h2>
              {activeStateName && <p className="mt-0.5 text-sm text-tx2">{activeStateName}</p>}
            </div>
            <span className="text-sm text-tx2" aria-live="polite">{rows.length} {rows.length === 1 ? 'county' : 'counties'}</span>
          </div>
          <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(200px,.55fr)]">
            <SearchInput
              aria-label="Search counties and states"
              placeholder="Search county or state"
              value={query}
              onChange={(event) => { setQuery(event.target.value); setPage(1); }}
            />
            <Select
              aria-label="Filter counties by state"
              value={selectedState}
              onChange={(event) => { setSelectedState(event.target.value); setPage(1); }}
            >
              <option value="">All states</option>
              {stateOptions.map((state) => (
                <option key={state.pcode} value={state.pcode}>{state.name}</option>
              ))}
            </Select>
          </div>
        </div>

        {visibleRows.length > 0 ? (
          <ul aria-label="Geographic counties" className="px-4 sm:px-5">
            {visibleRows.map((county) => (
              <li key={county.pcode} className="grid min-h-[62px] grid-cols-[minmax(0,1fr)_minmax(0,.8fr)] items-center gap-3 border-b border-line py-3 last:border-b-0">
                <span className="min-w-0">
                  <span className="block truncate font-medium">{county.name}</span>
                  <span className="block text-xs text-tx3">{county.pcode}</span>
                </span>
                <span className="truncate text-sm text-tx2">{county.stateName}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-10 text-center text-sm text-tx2">No counties match your search and state filter.</p>
        )}

        {rows.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 sm:px-5">
            <p className="text-sm text-tx3">Showing {start + 1}–{Math.min(start + PAGE_SIZE, rows.length)} of {rows.length}</p>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                disabled={currentPage === 1}
                className="min-h-10 rounded-lg border border-line px-3 text-sm transition-colors hover:bg-elev disabled:cursor-not-allowed disabled:opacity-45"
              >Previous</button>
              <span aria-live="polite" className="min-w-14 text-center text-sm tabular-nums text-tx2">{currentPage} / {pageCount}</span>
              <button
                type="button"
                onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
                disabled={currentPage === pageCount}
                className="min-h-10 rounded-lg border border-line px-3 text-sm transition-colors hover:bg-elev disabled:cursor-not-allowed disabled:opacity-45"
              >Next</button>
            </div>
          </div>
        )}
      </Panel>
    </div>
  );
}
