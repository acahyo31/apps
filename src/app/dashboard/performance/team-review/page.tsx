
import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';
import { getEmployees } from '@/actions/employees';
import TeamReviewClientPage from './client-page';
import { getKpiDefinitions } from '@/actions/performance';
import type { User, Employee, KpiDefinition } from '@/lib/types';


export default async function TeamReviewPage() {
  const user = await getAdminSession();
  
  if (!user || !user.reviewerRole) {
    redirect('/dashboard');
  }

  const [allEmployees, kpis] = await Promise.all([
    getEmployees(),
    getKpiDefinitions()
  ]);

  const teamMembers = allEmployees.filter(emp => emp.reportsTo === user.id);
  
  return (
    <TeamReviewClientPage 
        reviewer={user}
        teamMembers={teamMembers}
        kpiDefinitions={kpis}
    />
  );
}

