
import { getAdminSession } from '@/actions/auth';
import { getEmployees } from '@/actions/employees';
import { redirect } from 'next/navigation';
import ShiftManagementClientPage from './client-page';
import type { Employee } from '@/lib/types';
import { UserProvider } from '@/contexts/user-context';

export default async function ShiftManagementPage() {
  const user = await getAdminSession();
  if (!user || user.role !== 'Admin Proyek') {
    redirect('/dashboard');
  }

  const employees = await getEmployees({ siteIds: user.siteIds });

  return (
    <UserProvider user={user}>
      <ShiftManagementClientPage initialEmployees={employees} />
    </UserProvider>
  );
}
