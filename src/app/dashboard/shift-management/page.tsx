

import { getAdminSession } from '@/actions/auth';
import { getEmployees } from '@/actions/employees';
import { redirect } from 'next/navigation';
import ShiftManagementClientPage from './client-page';
import type { Employee, Site, Position } from '@/lib/types';
import { UserProvider } from '@/contexts/user-context';
import { getSitesByIds } from '@/actions/sites';
import { getPositions } from '@/actions/positions';

export default async function ShiftManagementPage() {
  const user = await getAdminSession();
  if (!user || user.role !== 'Admin Proyek') {
    redirect('/dashboard');
  }

  const [employees, sites, positions] = await Promise.all([
    getEmployees({ siteIds: user.siteIds }),
    user.siteIds ? getSitesByIds(user.siteIds) : [],
    getPositions(),
  ]);

  return (
    <UserProvider user={user}>
      <ShiftManagementClientPage 
        initialEmployees={employees}
        sites={sites}
        positions={positions}
      />
    </UserProvider>
  );
}
