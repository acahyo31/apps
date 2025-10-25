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
  const [employees, sites, kpiDefinitions] = await Promise.all([
    getEmployees(),
    getSites(),
    getKpiDefinitions()
  ]);
  
  // In a real app with many employees/reviews, you'd fetch reviews on-demand.
  // For now, we fetch all reviews for simplicity.
  const allReviewsPromises = employees.map(emp => getReviewsForEmployee(emp.id));
  const allReviewsArrays = await Promise.all(allReviewsPromises);
  const allReviews = allReviewsArrays.flat();


  return (
    <PerformanceReportClientPage
      employees={employees}
      sites={sites}
      allReviews={allReviews}
      kpiDefinitions={kpiDefinitions}
    />
  );
}
