
import { getPositions } from '@/actions/positions';
import PositionClientPage from './client-page';
import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';
import { getSitesByIds } from '@/actions/sites';
import type { Site } from '@/lib/types';
import { UserProvider } from '@/contexts/user-context';

export default async function PositionPage() {
  const user = await getAdminSession();
  if (!user || (user.role !== 'Administrator' && user.role !== 'HR' && user.role !== 'Admin Proyek')) {
    redirect('/dashboard');
  }

  const allPositions = await getPositions();
  
  let relevantPositions = allPositions;
  
  // If user is Admin Proyek, filter positions to show only general ones or ones for their projects
  if (user.role === 'Admin Proyek' && user.siteIds && user.siteIds.length > 0) {
      const userSites = await getSitesByIds(user.siteIds);
      const userSiteNames = userSites.map(s => s.name);
      
      relevantPositions = allPositions.filter(pos => 
        !pos.projectName || userSiteNames.includes(pos.projectName)
      );
  }

  return (
    <UserProvider user={user}>
      <PositionClientPage initialPositions={relevantPositions} />
    </UserProvider>
  );
}
