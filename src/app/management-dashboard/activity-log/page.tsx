
import { getActivityLogs } from '@/actions/logs';
import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';
import ActivityLogClientPage from '@/app/dashboard/activity-log/client-page';
import type { ActivityLog } from '@/lib/types';

export default async function ActivityLogPage() {
  const user = await getAdminSession();
  if (!user || user.reviewerRole !== 'Direksi') {
    redirect('/dashboard');
  }

  const logs = await getActivityLogs();

  // Serialize date objects
  const serializedLogs: ActivityLog[] = logs.map(log => ({
    ...log,
    timestamp: log.timestamp.toISOString() as any,
  }));

  return <ActivityLogClientPage initialLogs={serializedLogs} />;
}
