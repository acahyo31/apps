

import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';
import { getEmployees } from '@/actions/employees';
import TeamReviewClientPage from './review-client-page';
import PerformanceReportClientPage from '@/app/dashboard/reports/client-page';
import { getKpiDefinitions, getReviewsForEmployee } from '@/actions/performance';
import type { User, Employee, PerformanceReview, Site } from '@/lib/types';
import { getUser, getUsers } from '@/actions/users';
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


  const [allEmployees, kpis, allSites, allUsers] = await Promise.all([
    getEmployees({}),
    getKpiDefinitions(),
    getSites(),
    getUsers(),
  ]);

  let teamMembers: Employee[] = [];

  // HR and Direksi can review employees who are structured in teams
  if (reviewer.reviewerRole === 'Direksi' || reviewer.reviewerRole === 'HR') {
    const teamLeaders = allUsers.filter(u => u.reviewerRole === 'Team Leader' && u.reviewScope);
    const teamMemberIds = new Set<string>();

    teamLeaders.forEach(leader => {
      // Add the leader themselves to be reviewed
      const leaderAsEmployee = allEmployees.find(e => e.id === leader.id);
      if (leaderAsEmployee) {
        teamMemberIds.add(leaderAsEmployee.id);
      }
      
      // Add their team members
      const scope = leader.reviewScope;
      if (scope) {
        if(scope.employees) scope.employees.forEach(id => teamMemberIds.add(id));
        
        const projectNames = scope.projects ? allSites.filter(s => scope.projects?.includes(s.id)).map(s => s.name) : [];
        allEmployees.forEach(emp => {
            if (emp.employeeStatus !== 'active') return;

            const inProject = projectNames.length > 0 && emp.siteLocation && projectNames.includes(emp.siteLocation);
            const inPosition = scope.positions && scope.positions.length > 0 && emp.positions?.some(p => scope.positions!.includes(p));

            if(inProject && inPosition) teamMemberIds.add(emp.id);
            else if(inProject && !scope.positions) teamMemberIds.add(emp.id); // all positions in project
            else if(inPosition && !scope.projects) teamMemberIds.add(emp.id); // specific positions across all projects
        });
      }
    });

    teamMembers = allEmployees.filter(emp => teamMemberIds.has(emp.id));

  } else if (reviewer.reviewScope) { // Team Leaders review based on their defined scope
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
  
  // Pre-fetch all reviews for the team members to check for existing submissions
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
