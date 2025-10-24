
import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';
import PerformanceReviewClientPage from './client-page';
import { getEmployees } from '@/actions/employees';
import { getSites } from '@/actions/sites';

export default async function ReportsPage() {
  const user = await getAdminSession();
  if (!user || (user.role !== 'Administrator' && user.role !== 'HR')) {
    redirect('/dashboard');
  }

  // Fetch all data required for reports
  const [employees, sites] = await Promise.all([
    getEmployees(),
    getSites(),
  ]);

  return (
    <PerformanceReviewClientPage
      employees={employees}
      sites={sites}
    />
  );
}
