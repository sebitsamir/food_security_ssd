import type { GeoMeta } from '@/lib/schemas';
import Link from 'next/link';
import { BrandMark } from './BrandMark';

export function Footer({ meta }: { meta: GeoMeta | null }) {
  return (
    <footer className="mt-auto border-t border-line bg-surface">
      <div className="mx-auto w-full max-w-[1360px] px-[max(1.25rem,env(safe-area-inset-left))] pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-8 sm:pt-10 lg:px-8">
        <div className="grid gap-8 sm:grid-cols-[1.4fr_.8fr_1.2fr] sm:gap-10">
          <div>
            <Link href="/" className="inline-flex items-center gap-2.5 text-sm font-semibold tracking-tight text-tx">
              <BrandMark className="size-8" />
              Food Security Intelligence
            </Link>
            <p className="mt-3 max-w-[34ch] text-sm leading-6 text-tx2">
              County-level food security analysis for South Sudan.
            </p>
          </div>

          <nav aria-label="Footer navigation" className="grid content-start gap-2 text-sm">
            <h2 className="mb-1 text-xs font-semibold uppercase tracking-[.12em] text-tx3">Explore</h2>
            <Link className="w-fit transition-colors hover:text-tx" href="/forecasts">Forecasts</Link>
            <Link className="w-fit transition-colors hover:text-tx" href="/counties">Counties</Link>
            <Link className="w-fit transition-colors hover:text-tx" href="/predict">Predict</Link>
          </nav>

          <div className="grid content-start gap-2 text-sm">
            <h2 className="mb-1 text-xs font-semibold uppercase tracking-[.12em] text-tx3">About this data</h2>
            <Link className="w-fit transition-colors hover:text-tx" href="/model">Model</Link>
            <Link className="w-fit transition-colors hover:text-tx" href="/methodology">Methodology</Link>
            <p className="pt-1 text-[13px] leading-5 text-tx3">
              {meta?.attribution ?? 'Boundary source information is temporarily unavailable.'}
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap justify-between gap-x-6 gap-y-2 border-t border-line pt-4 text-xs leading-5 text-tx3">
          <span>Modeled probabilities are not official IPC classifications.</span>
          <span>South Sudan · Food Security Intelligence</span>
        </div>
      </div>
    </footer>
  );
}
