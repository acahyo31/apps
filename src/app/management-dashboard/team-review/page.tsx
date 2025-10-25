

import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';
import { getEmployees } from '@/actions/employees';
import TeamReviewClientPage from '@/app/dashboard/performance/team-review/client-page';
import PerformanceReportClientPage from '@/app/dashboard/reports/client-page';
import { getKpiDefinitions, getReviewsForEmployee } from '@/actions/performance';
import type { User, Employee, KpiDefinition, PerformanceReview } from '@/lib/types';
import { getUser } from '@/actions/users';
import { getSites } from '@/actions/sites';
import { Separator } from '@/components/ui/separator';

export default async function TeamReviewPage() {
  const sessionUser = await getAdminSession();
  
  if (!sessionUser || !sessionUser.reviewerRole) {
    redirect('/management-dashboard');
  }
  
  const reviewer = await getUser(sessionUser.id);
  if (!reviewer || !reviewer.reviewerRole) {
    redirect('/management-dashboard');
  }

  const [allEmployees, kpis, sites] = await Promise.all([
    getEmployees(),
    getKpiDefinitions(),
    getSites(),
  ]);

  let teamMembers: Employee[] = [];
  let reportableEmployees: Employee[] = [];

  if (reviewer.reviewerRole === 'HR' || reviewer.reviewerRole === 'Direksi') {
    const activeEmployees = allEmployees.filter(emp => emp.employeeStatus === 'active');
    teamMembers = activeEmployees.filter(emp => emp.id !== reviewer.id);
    reportableEmployees = activeEmployees.filter(emp => emp.reportsTo);
  } else {
    teamMembers = allEmployees.filter(emp => emp.reportsTo === reviewer.id && emp.employeeStatus === 'active');
    reportableEmployees = teamMembers;
  }
  
  // Fetch all reviews for all employees. This could be optimized if performance is an issue.
  const allReviewsPromises = allEmployees.map(emp => getReviewsForEmployee(emp.id));
  const allReviewsArrays = await Promise.all(allReviewsPromises);
  const allReviews = allReviewsArrays.flat().map(review => ({
      ...review,
      reviewDate: (review.reviewDate as Date).toISOString()
  })) as PerformanceReview[];
  
  return (
    <div className="space-y-6">
      <TeamReviewClientPage 
          reviewer={reviewer}
          teamMembers={teamMembers}
          kpiDefinitions={kpis}
          existingReviews={allReviews}
      />

      <Separator className="my-8" />
      
      <PerformanceReportClientPage
        employees={reportableEmployees}
        sites={sites}
        allReviews={allReviews}
        kpiDefinitions={kpis}
      />
    </div>
  );
}
