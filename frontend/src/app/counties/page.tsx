import { Panel } from '@/components/ui/Panel';
import { CountyProfile } from '@/components/counties/CountyProfile';
import { getCounties, getCounty, resolvePeriod } from '@/lib/api';

export default async function CountiesIndex() {
  const { period } = await resolvePeriod();
  if (period) {
    const response = await getCounties(period);
    const first = [...response.items].sort((a, b) => b.probability - a.probability)[0];
    if (!first) return <Panel><p className="text-sm text-tx2">No counties are available for this period.</p></Panel>;
    const detail = await getCounty(first.pcode, period);
    const peers = response.items.filter((county) => county.state_pcode === first.state_pcode);
    return <CountyProfile detail={detail} peers={peers} total={response.items.length} />;
  }

  return (
    <Panel className="grid min-h-28 place-items-center text-center text-tx2">
      <p>Select a county to open its modeled risk and history.</p>
    </Panel>
  );
}
