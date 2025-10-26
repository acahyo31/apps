

import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';
import { getEmployees } from '@/actions/employees';
import TeamReviewClientPage from './review-client-page';
import PerformanceReportClientPage from '@/app/dashboard/reports/client-page';
import { getKpiDefinitions, getReviewsForEmployee } from '@/actions/performance';
import type { User, Employee, PerformanceReview, Site } from '@/lib/types';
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

  const [allEmployees, kpis, allSites] = await Promise.all([
    getEmployees({}),
    getKpiDefinitions(),
    getSites(),
  ]);

  let teamMembers: Employee[] = [];

  // HR and Direksi can review all employees
  if (reviewer.reviewerRole === 'HR' || reviewer.reviewerRole === 'Direksi') {
    teamMembers = allEmployees.filter(emp => emp.id !== reviewer.id && emp.employeeStatus === 'active');
  } else if (reviewer.reviewScope) {
    // Team Leaders review based on their defined scope
    const scope = reviewer.reviewScope;
    const projectNames = scope.projects ? allSites.filter(s => scope.projects?.includes(s.id)).map(s => s.name) : [];
    
    teamMembers = allEmployees.filter(emp => {
      if (emp.id === reviewer.id || emp.employeeStatus !== 'active') return false;
      if (scope.employees?.includes(emp.id)) return true;

      const inProject = projectNames.length > 0 && emp.siteLocation && projectNames.includes(emp.siteLocation);
      const inPosition = scope.positions && scope.positions.length > 0 && emp.positions?.some(p => scope.positions!.includes(p));
      
      if(inProject && inPosition) return true;
      if(inProject && !scope.positions) return true; // all positions in project
      if(inPosition && !scope.projects) return true; // specific positions across all projects

      return false;
    });
  }
  
  // Pre-fetch all reviews for all team members
  const allReviewsPromises = teamMembers.map(emp => getReviewsForEmployee(emp.id));
  const allReviewsArrays = await Promise.all(allReviewsPromises);
  const allReviews: PerformanceReview[] = allReviewsArrays.flat().map(review => ({
      ...review,
      reviewDate: (review.reviewDate as Date).toISOString()
  }));
  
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
        employees={teamMembers} // Report on the same team members
        sites={allSites}
        allReviews={allReviews}
        kpiDefinitions={kpis}
      />
    </div>
  );
}
