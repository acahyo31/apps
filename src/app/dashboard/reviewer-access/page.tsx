
import { getEmployees } from '@/actions/employees';
import ReviewerAccessClientPage from './client-page';
import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';
import { getPositions } from '@/actions/positions';

export default async function ReviewerAccessPage() {
    const user = await getAdminSession();
    if (!user || (user.role !== 'Administrator' && user.role !== 'HR')) {
        redirect('/dashboard');
    }

    const [allEmployees, allPositions] = await Promise.all([
        getEmployees(),
        getPositions(),
    ]);
    
    return <ReviewerAccessClientPage allEmployees={allEmployees} allPositions={allPositions} />;
}
