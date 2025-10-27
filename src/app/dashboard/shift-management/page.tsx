

import { getAdminSession } from '@/actions/auth';
import { getEmployees } from '@/actions/employees';
import { redirect } from 'next/navigation';
import ShiftManagementClientPage from './client-page';
import type { EmployeeWithPosition, Site, Position } from '@/lib/types';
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

  const employeesWithDetails: EmployeeWithPosition[] = employees.map(emp => {
      const positionDetails: Position[] = (emp.positions || [])
        .map(posName => positions.find(p => p.name === posName))
        .filter((p): p is Position => !!p);
      return { ...emp, positionDetails };
  });

  return (
    <UserProvider user={user}>
      <ShiftManagementClientPage 
        initialEmployees={employeesWithDetails}
        sites={sites}
        positions={positions}
      />
    </UserProvider>
  );
}
