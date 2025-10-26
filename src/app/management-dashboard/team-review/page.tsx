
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
  
  if (reviewer.reviewerRole === 'Direksi') {
    const userIdsToReview = new Set<string>();

    // 1. Find all Team Leaders and HR staff
    const teamLeaders = allUsers.filter(u => u.reviewerRole === 'Team Leader');
    const hrUsers = allUsers.filter(u => u.role === 'HR');

    // Add their corresponding employee IDs to the review list
    const emailsToFind = [...teamLeaders.map(u => u.email), ...hrUsers.map(u => u.email)];
    allEmployees.forEach(emp => {
      if (emp.email && emailsToFind.includes(emp.email)) {
        userIdsToReview.add(emp.id);
      }
    });

    // 2. Find all team members under each Team Leader
    teamLeaders.forEach(leader => {
        const scope = leader.reviewScope;
        if (scope) {
            // Add individually assigned employees
            if(scope.employees) scope.employees.forEach(id => userIdsToReview.add(id));
            
            const projectNames = scope.projects ? allSites.filter(s => scope.projects?.includes(s.id)).map(s => s.name) : [];
            
            // Add employees matching project/position scope
            allEmployees.forEach(emp => {
                if (emp.employeeStatus !== 'active') return;

                const inProject = projectNames.length > 0 && emp.siteLocation && projectNames.includes(emp.siteLocation);
                const inPosition = scope.positions && scope.positions.length > 0 && emp.positions?.some(p => scope.positions!.includes(p));

                if(inProject && !scope.positions) userIdsToReview.add(emp.id); // All in project
                else if(inPosition && !scope.projects) userIdsToReview.add(emp.id); // All in position
                else if(inProject && inPosition) userIdsToReview.add(emp.id); // In project and position
            });
        }
    });
    
    // Filter out the reviewer themselves
    const reviewerAsEmployee = allEmployees.find(e => e.email === reviewer.email);
    if(reviewerAsEmployee) {
      userIdsToReview.delete(reviewerAsEmployee.id);
    }
    
    // Get the final list of employees to be reviewed
    teamMembers = allEmployees.filter(emp => userIdsToReview.has(emp.id));

  } else if (reviewer.reviewerRole === 'HR') {
    // HR can review all employees structured in teams
    const teamLeaders = allUsers.filter(u => u.reviewerRole === 'Team Leader' && u.reviewScope);
    const teamMemberIds = new Set<string>();

    teamLeaders.forEach(leader => {
      const leaderAsEmployee = allEmployees.find(e => e.email === leader.email);
      if (leaderAsEmployee) { teamMemberIds.add(leaderAsEmployee.id); }
      
      const scope = leader.reviewScope;
      if (scope) {
        if(scope.employees) scope.employees.forEach(id => teamMemberIds.add(id));
        
        const projectNames = scope.projects ? allSites.filter(s => scope.projects?.includes(s.id)).map(s => s.name) : [];
        allEmployees.forEach(emp => {
            if (emp.employeeStatus !== 'active') return;

            const inProject = projectNames.length > 0 && emp.siteLocation && projectNames.includes(emp.siteLocation);
            const inPosition = scope.positions && scope.positions.length > 0 && emp.positions?.some(p => scope.positions!.includes(p));

            if(inProject && inPosition) teamMemberIds.add(emp.id);
            else if(inProject && !scope.positions) teamMemberIds.add(emp.id);
            else if(inPosition && !scope.projects) teamMemberIds.add(emp.id);
        });
      }
    });
    teamMembers = allEmployees.filter(emp => teamMemberIds.has(emp.id));
  
  } else if (reviewer.reviewerRole === 'Team Leader' && reviewer.reviewScope) { 
    // Team Leaders review based on their defined scope
    const scope = reviewer.reviewScope;
    const projectNames = scope.projects ? allSites.filter(s => scope.projects?.includes(s.id)).map(s => s.name) : [];
    
    teamMembers = allEmployees.filter(emp => {
      if (emp.email === reviewer.email || emp.employeeStatus !== 'active') return false;
      if (scope.employees?.includes(emp.id)) return true;

      const inProject = projectNames.length > 0 && emp.siteLocation && projectNames.includes(emp.siteLocation);
      const inPosition = scope.positions && scope.positions.length > 0 && emp.positions?.some(p => scope.positions!.includes(p));
      
      if(inProject && inPosition) return true;
      if(inProject && !scope.positions) return true; 
      if(inPosition && !scope.projects) return true; 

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
