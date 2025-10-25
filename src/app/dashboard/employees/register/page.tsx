

import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';
import RegisterEmployeeClientPage from './client-page';
import { getDepartments } from '@/actions/departments';
import { getPositions } from '@/actions/positions';
import { getSites, getSitesByIds } from '@/actions/sites';
import { getCandidateById } from '@/actions/candidates';
import type { Candidate, Site, Employee } from '@/lib/types';
import { getEmployee } from '@/actions/employees';

export default async function RegisterEmployeePage({ searchParams }: { searchParams: { candidateId?: string, employeeId?: string } }) {
  const user = await getAdminSession();
  
  if (!user || !['Administrator', 'HR', 'Rekrutmen', 'Admin Proyek'].includes(user.role)) {
    redirect('/dashboard');
  }
  
  let availableSites: Site[] = [];
  if (user.role === 'Admin Proyek' && user.siteIds && user.siteIds.length > 0) {
    availableSites = await getSitesByIds(user.siteIds);
  } else if (user.role !== 'Admin Proyek') {
    availableSites = await getSites();
  }
  
  const [departments, positions] = await Promise.all([
    getDepartments(),
    getPositions(),
  ]);

  let candidate: Candidate | null = null;
  if (searchParams.candidateId) {
    candidate = await getCandidateById(searchParams.candidateId);
  }

  let employee: Employee | null = null;
  if (searchParams.employeeId) {
    employee = await getEmployee(searchParams.employeeId);
  }


  return (
    <RegisterEmployeeClientPage
      departments={departments}
      positions={positions}
      sites={availableSites}
      user={user}
      candidate={candidate}
      employeeToEdit={employee}
    />
  );
}
