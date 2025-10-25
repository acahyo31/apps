
import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';
import { getWorkLogs } from '@/actions/work-logs';
import WorkLogClientPage from '@/app/dashboard/work-log/client-page';
import { WorkLog } from '@/lib/types';
import { getUsers } from '@/actions/users';
import { UserProvider } from '@/contexts/user-context';

export default async function WorkLogPage() {
  const user = await getAdminSession();
  if (!user || user.reviewerRole !== 'Direksi') {
    redirect('/');
  }

  // Fetch all logs and users for filtering, similar to the admin dashboard view
  const [allLogs, allUsers] = await Promise.all([
    getWorkLogs(),
    getUsers()
  ]);

  const serializedLogs: WorkLog[] = allLogs.map(log => ({
    ...log,
    date: log.date.toISOString() as any,
  }));
  
  // Create a list of users that can be filtered by
  const filterableRoles = ['Admin Proyek', 'Rekrutmen', 'Purchasing', 'Disipliner', 'HSE', 'Staf GA', 'HR'];
  const usersForFilter = allUsers.filter(u => filterableRoles.includes(u.role));


  return (
    <UserProvider user={user}>
      <WorkLogClientPage
        initialLogs={serializedLogs}
        usersForFilter={usersForFilter}
      />
    </UserProvider>
  );
}
