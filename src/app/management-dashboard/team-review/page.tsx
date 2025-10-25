
import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';
import { getEmployees } from '@/actions/employees';
import TeamReviewClientPage from '@/app/dashboard/performance/team-review/client-page';
import { getKpiDefinitions, getReviewsForEmployee } from '@/actions/performance';
import type { User, Employee, KpiDefinition, PerformanceReview } from '@/lib/types';
import { getUser } from '@/actions/users';

export default async function TeamReviewPage() {
  const sessionUser = await getAdminSession();
  
  if (!sessionUser || !sessionUser.reviewerRole) {
    redirect('/management-dashboard');
  }
  
  const reviewer = await getUser(sessionUser.id);
  if (!reviewer || !reviewer.reviewerRole) {
    redirect('/management-dashboard');
  }

  const [allEmployees, kpis] = await Promise.all([
    getEmployees(),
    getKpiDefinitions()
  ]);

  let teamMembers: Employee[] = [];

  if (reviewer.reviewerRole === 'HR' || reviewer.reviewerRole === 'Direksi') {
    teamMembers = allEmployees.filter(emp => emp.id !== reviewer.id && emp.employeeStatus === 'active');
  } else {
    teamMembers = allEmployees.filter(emp => emp.reportsTo === reviewer.id && emp.employeeStatus === 'active');
  }
  
  const allReviewsPromises = teamMembers.map(emp => getReviewsForEmployee(emp.id));
  const allReviewsArrays = await Promise.all(allReviewsPromises);
  const allReviews = allReviewsArrays.flat();
  
  return (
    <TeamReviewClientPage 
        reviewer={reviewer}
        teamMembers={teamMembers}
        kpiDefinitions={kpis}
        existingReviews={allReviews}
    />
  );
}
