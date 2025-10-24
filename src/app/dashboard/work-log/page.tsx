

import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';
import { getWorkLogs } from '@/actions/work-logs';
import WorkLogClientPage from './client-page';
import { WorkLog } from '@/lib/types';
import { getUsers } from '@/actions/users';
import { UserProvider } from '@/contexts/user-context';

export default async function WorkLogPage() {
  const user = await getAdminSession();
  if (!user || (user.role !== 'Administrator' && user.role !== 'HR' && user.role !== 'Admin Proyek' && user.role !== 'Rekrutmen')) {
    redirect('/dashboard');
  }

  let logs: WorkLog[] = [];
  let usersForFilter: { id: string, name: string }[] = [];

  if (user.role === 'Administrator' || user.role === 'HR') {
    // Admins and HR can see all logs
    const [allLogs, allUsers] = await Promise.all([
        getWorkLogs(),
        getUsers()
    ]);
    logs = allLogs;
    usersForFilter = allUsers.filter(u => u.role === 'Admin Proyek' || u.role === 'Rekrutmen');
  } else {
    // Admin Proyek and Rekrutmen see only their own logs
    logs = await getWorkLogs({ userId: user.id });
  }

  const serializedLogs: WorkLog[] = logs.map(log => ({
    ...log,
    date: log.date.toISOString() as any,
  }));

  return (
    <UserProvider user={user}>
      <WorkLogClientPage
        initialLogs={serializedLogs}
        usersForFilter={usersForFilter}
      />
    </UserProvider>
  );
}
