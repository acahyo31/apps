
import { getAdminSession } from '@/actions/auth';
import { getEmployees } from '@/actions/employees';
import { getPositions } from '@/actions/positions';
import { getSites, getSitesByIds } from '@/actions/sites';
import NewLeaveRequestClientPage from './client-page';
import { redirect } from 'next/navigation';

export default async function NewLeaveRequestPage() {
    const user = await getAdminSession();
    if (!user) {
        redirect('/dashboard');
    }

    const isAdminProyek = user.role === 'Admin Proyek';
    const siteIdsForFilter = isAdminProyek ? user.siteIds : undefined;

    const [employees, allSites, positions] = await Promise.all([
        getEmployees({ siteIds: siteIdsForFilter }),
        isAdminProyek && user.siteIds ? getSitesByIds(user.siteIds) : getSites(),
        getPositions(),
    ]);

    return (
        <NewLeaveRequestClientPage
            initialEmployees={employees}
            initialSites={allSites}
            initialPositions={positions}
        />
    );
}
