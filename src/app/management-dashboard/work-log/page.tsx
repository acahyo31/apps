
import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';
import { getWorkLogs } from '@/actions/work-logs';
import WorkLogClientPage from '@/app/dashboard/work-log/client-page';
import { WorkLog } from '@/lib/types';
import { getUsers } from '@/actions/users';
import { UserProvider } from '@/contexts/user-context';

export default async function WorkLogPage() {
  const user = await getAdminSession();
  if (!user) {
    redirect('/');
  }

  // In this portal, users only see their own logs.
  const logs = await getWorkLogs({ userId: user.id });

  const serializedLogs: WorkLog[] = logs.map(log => ({
    ...log,
    date: log.date.toISOString() as any,
  }));

  return (
    <UserProvider user={user}>
      <WorkLogClientPage
        initialLogs={serializedLogs}
        usersForFilter={[]}
      />
    </UserProvider>
  );
}
