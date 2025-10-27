

import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';
import { getEmployees } from '@/actions/employees';
import TeamReviewClientPage from './review-client-page';
import { getKpiDefinitions, getReviewsForEmployee } from '@/actions/performance';
import type { User, Employee, PerformanceReview, Site } from '@/lib/types';
import { getUser, getUsers } from '@/actions/users';
import { getSites } from '@/actions/sites';
import { Separator } from '@/components/ui/separator';

// This is now a duplicate page. Redirecting to the correct one.
// The new page is /management-dashboard/team-review
export default async function TeamReviewPage() {
  redirect('/management-dashboard/team-review');
}
