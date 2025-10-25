
import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';
import { getHseRecords } from '@/actions/hse';
import { getViolationRecords } from '@/actions/violations';
import IncidentsViolationsClientPage from './client-page';

export default async function IncidentsViolationsPage() {
  const user = await getAdminSession();
  if (!user || user.reviewerRole !== 'Direksi') {
    redirect('/');
  }

  const [hseRecords, violationRecords] = await Promise.all([
    getHseRecords(),
    getViolationRecords(),
  ]);

  const incidents = hseRecords.filter(record => record.category === 'incident');

  return (
    <IncidentsViolationsClientPage
      initialIncidents={incidents}
      initialViolations={violationRecords}
    />
  );
}
