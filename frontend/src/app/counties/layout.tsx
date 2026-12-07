import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { CountiesShell } from '@/components/counties/CountiesShell';
import { CountyGeographyDirectory } from '@/components/counties/CountyGeographyDirectory';
import { PageHeader } from '@/components/ui/PageHeader';
import { getAreas, getCounties, resolvePeriod } from '@/lib/api';

export const metadata: Metadata = { title: 'Counties' };
export const dynamic = 'force-dynamic';

export default async function CountiesLayout({ children }: { children: ReactNode }) {
  const { period } = await resolvePeriod();

  if (!period) {
    const [counties, states] = await Promise.all([
      getAreas('counties'),
      getAreas('states'),
    ]);

    return (
      <div className="space-y-7">
        <PageHeader title="Counties" />
        <CountyGeographyDirectory counties={counties} states={states} />
      </div>
    );
  }

  const countyResponse = await getCounties(period);
  return (
    <div className="space-y-7">
      <PageHeader title="Counties" />
      <CountiesShell counties={countyResponse.items}>{children}</CountiesShell>
    </div>
  );
}
