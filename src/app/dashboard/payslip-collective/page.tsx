

import { getEmployees } from '@/actions/employees';
import PayslipCollectiveClientPage from './client-page';
import { getSettings } from '@/actions/settings';
import { getPositions } from '@/actions/positions';
import type { EmployeeWithPosition, Position, Site } from '@/lib/types';
import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';
import { getSites, getSitesByIds } from '@/actions/sites';


export default async function PayslipCollectivePage() {
  const user = await getAdminSession();
  if (!user) {
    redirect('/');
  }

  const userSiteIds = (user.role === 'Admin Proyek' && user.siteIds && user.siteIds.length > 0) ? user.siteIds : undefined;

  const [employees, settings, positions, allSites] = await Promise.all([
    getEmployees({ siteIds: userSiteIds }),
    getSettings(),
    getPositions(),
    userSiteIds ? getSitesByIds(userSiteIds) : getSites(),
  ]);

  const employeesWithDetails: EmployeeWithPosition[] = employees.map(emp => {
      const positionDetails: Position[] = (emp.positions || [])
        .map(posName => positions.find(p => p.name === posName))
        .filter((p): p is Position => !!p);
      return { ...emp, positionDetails };
  });

  return (
    <PayslipCollectiveClientPage
      initialEmployees={employeesWithDetails}
      settings={settings}
      sites={allSites}
      positions={positions}
    />
  );
}
