

import { getLatestDriverRoutes } from '@/actions/driver';
import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';
import MapClientPage from './map-client';

export default async function DriverTrackingPage() {
    const user = await getAdminSession();
    if (!user || !['Administrator', 'HR', 'Staf Operasional'].includes(user.role)) {
        redirect('/dashboard');
    }

    const latestRoutes = await getLatestDriverRoutes();

    return (
        <div className="h-[85vh] w-full">
            <MapClientPage initialRoutes={latestRoutes} />
        </div>
    );
}
