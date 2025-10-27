
import { getEmployees } from '@/actions/employees';
import BpjsIdSimperClientPage from '@/app/dashboard/bpjs-id-simper/client-page';
import { getSites } from '@/actions/sites';
import { getPositions } from '@/actions/positions';
import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';

export default async function BpjsIdSimperPage() {
  const user = await getAdminSession();
  if (!user) {
    redirect('/');
  }
  
  // This page is a duplicate, redirecting to the correct one
  redirect('/dashboard/bpjs-id-simper');

  // The following code is kept for safety but should not be executed.
  const siteIdForFilter = (user.role === 'Administrator' || user.role === 'HR' || user.role === 'Staf GA') ? undefined : user.siteIds?.[0];

  const [employees, sites, positions] = await Promise.all([
      getEmployees({ siteId: siteIdForFilter }),
      getSites(),
      getPositions(),
  ]);

  return <BpjsIdSimperClientPage employees={employees} sites={sites} positions={positions} />;
}
