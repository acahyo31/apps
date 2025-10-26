
import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';
import { getEmployees } from '@/actions/employees';
import TeamReviewClientPage from './client-page';
import { getKpiDefinitions, getReviewsForEmployee } from '@/actions/performance';
import type { User, Employee, PerformanceReview } from '@/lib/types';
import { getUser } from '@/actions/users';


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


  const [allEmployees, kpis] = await Promise.all([
    getEmployees(),
    getKpiDefinitions()
  ]);

  let teamMembers: Employee[] = [];

  // HR and Direksi can review all employees
  if (reviewer.reviewerRole === 'HR' || reviewer.reviewerRole === 'Direksi') {
    teamMembers = allEmployees.filter(emp => emp.id !== reviewer.id && emp.employeeStatus === 'active');
  } else {
    // Team Leaders and Managers review their direct reports
    teamMembers = allEmployees.filter(emp => emp.reportsTo === reviewer.id && emp.employeeStatus === 'active');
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
