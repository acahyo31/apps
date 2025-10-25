
import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';
import PerformanceReportClientPage from './client-page';
import { getEmployees } from '@/actions/employees';
import { getSites } from '@/actions/sites';
import { getReviewsForEmployee, getKpiDefinitions } from '@/actions/performance';
import type { PerformanceReview } from '@/lib/types';


export default async function ReportsPage() {
  const user = await getAdminSession();
  if (!user || (user.role !== 'Administrator' && user.role !== 'HR')) {
    redirect('/dashboard');
  }

  // Fetch all data required for reports
  const [allEmployees, sites, kpiDefinitions] = await Promise.all([
    getEmployees({}),
    getSites(),
    getKpiDefinitions()
  ]);

  // Filter employees to only include those who are part of a team (have a reportsTo field)
  const employeesInTeams = allEmployees.filter(emp => emp.reportsTo);
  
  // In a real app with many employees/reviews, you'd fetch reviews on-demand.
  // For now, we fetch all reviews for simplicity for the filtered employees.
  const allReviewsPromises = employeesInTeams.map(emp => getReviewsForEmployee(emp.id));
  const allReviewsArrays = await Promise.all(allReviewsPromises);
  const allReviews = allReviewsArrays.flat();


  return (
    <PerformanceReportClientPage
      employees={employeesInTeams}
      sites={sites}
      allReviews={allReviews}
      kpiDefinitions={kpiDefinitions}
    />
  );
}
