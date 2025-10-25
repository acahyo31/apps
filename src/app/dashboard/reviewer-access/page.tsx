
import { getEmployees } from '@/actions/employees';
import ReviewerAccessClientPage from './client-page';
import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';

export default async function ReviewerAccessPage() {
    const user = await getAdminSession();
    if (!user || (user.role !== 'Administrator' && user.role !== 'HR')) {
        redirect('/dashboard');
    }

    const allEmployees = await getEmployees();
    
    return <ReviewerAccessClientPage allEmployees={allEmployees} currentUser={user} />;
}
