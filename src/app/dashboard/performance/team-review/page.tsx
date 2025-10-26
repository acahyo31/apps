

import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';
import { getEmployees } from '@/actions/employees';
import TeamReviewClientPage from './team-review/client-page';
import { getKpiDefinitions, getReviewsForEmployee } from '@/actions/performance';
import type { User, Employee, PerformanceReview, Site } from '@/lib/types';
import { getUser } from '@/actions/users';
import { getSites, getSitesByIds } from '@/actions/sites';


export default async function TeamReviewPage() {
  const sessionUser = await getAdminSession();
  
  if (!sessionUser || !sessionUser.reviewerRole) {
    redirect('/dashboard');
  }
  
  // Fetch the full user object to ensure all properties are up-to-date
  const reviewer = await getUser(sessionUser.id);
  if (!reviewer || !reviewer.reviewerRole) {
    redirect('/dashboard');
  }


  const [allEmployees, kpis, allSites] = await Promise.all([
    getEmployees({}),
    getKpiDefinitions(),
    getSites(),
  ]);

  let teamMembers: Employee[] = [];

  // HR and Direksi can review all employees
  if (reviewer.reviewerRole === 'Direksi' || reviewer.reviewerRole === 'HR') {
    teamMembers = allEmployees.filter(emp => emp.id !== reviewer.id && emp.employeeStatus === 'active');
  } else if (reviewer.reviewScope) {
    const scope = reviewer.reviewScope;
    const projectNames = scope.projects ? allSites.filter(s => scope.projects?.includes(s.id)).map(s => s.name) : [];
    
    teamMembers = allEmployees.filter(emp => {
      if (emp.id === reviewer.id || emp.employeeStatus !== 'active') return false;
      // Direct employee assignment
      if (scope.employees?.includes(emp.id)) return true;
      // Project and Position based assignment
      const inProject = projectNames.length > 0 && emp.siteLocation && projectNames.includes(emp.siteLocation);
      const inPosition = scope.positions && scope.positions.length > 0 && emp.positions?.some(p => scope.positions!.includes(p));

      if(inProject && inPosition) return true;
      if(inProject && !scope.positions) return true; // all positions in project
      if(inPosition && !scope.projects) return true; // specific positions across all projects
      
      return false;
    });
  }
  
  // Pre-fetch all reviews for the team members to check for existing submissions
  const allReviewsPromises = teamMembers.map(emp => getReviewsForEmployee(emp.id));
  const allReviewsArrays = await Promise.all(allReviewsPromises);
  const allReviews: PerformanceReview[] = allReviewsArrays.flat().map(review => ({
    ...review,
    reviewDate: (review.reviewDate as Date).toISOString()
  }));
  
  return (
    <TeamReviewClientPage 
        reviewer={reviewer}
        teamMembers={teamMembers}
        kpiDefinitions={kpis}
        existingReviews={allReviews}
    />
  );
}
