'use client';

import { useEffect } from 'react';
import { Button } from '@/components/ui/Button';

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <div className="grid min-h-[50dvh] place-items-center py-8">
      <div role="alert" className="w-full max-w-xl rounded-[22px] border border-line bg-surface p-5 sm:p-8">
        <p className="mb-2 text-xs font-medium uppercase tracking-[0.14em] text-tx3">Live data service</p>
        <h1 tabIndex={-1} className="text-[clamp(1.5rem,5vw,2rem)] font-medium tracking-tight outline-none">Live information is temporarily unavailable</h1>
        <p className="mt-2 leading-6 text-tx2">This page needs current geographic or forecast data that the service did not provide. No risk values have been substituted. Try again, or open the methodology while the service recovers.</p>
        {error.digest && <p className="mt-3 text-xs text-tx3">Reference: {error.digest}</p>}
        <div className="mt-6 flex flex-wrap gap-2.5">
          <Button variant="primary" onClick={reset}>Retry this page</Button>
          <a href="/methodology" className="inline-flex min-h-11 items-center rounded-xl border border-line px-4 text-sm font-medium hover:bg-elev">View methodology</a>
        </div>
      </div>
    </div>
  );
}
