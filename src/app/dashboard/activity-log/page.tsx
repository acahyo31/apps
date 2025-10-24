
import { getActivityLogs } from '@/actions/logs';
import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';
import ActivityLogClientPage from './client-page';
import type { ActivityLog } from '@/lib/types';

export default async function ActivityLogPage() {
  const user = await getAdminSession();
  if (!user || user.role !== 'Administrator') {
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
