

import { notFound } from 'next/navigation';
import { getPosition } from '@/actions/positions';
import EditPositionPageClient from './client-page.tsx';
import { UserProvider } from '@/contexts/user-context';
import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';

export default async function EditPositionPage({ params }: { params: { id: string } }) {
  const [position, user] = await Promise.all([
    getPosition(params.id),
    getAdminSession()
  ]);

  if (!user || !['Administrator', 'HR', 'Admin Proyek'].includes(user.role)) {
    redirect('/dashboard/position');
  }

  if (!position) {
    notFound();
  }

  // Ensure Admin Proyek can only edit positions for their projects or general positions
  if (user.role === 'Admin Proyek') {
    if (position.projectName && user.siteIds && user.siteNames) {
        if (!user.siteNames.includes(position.projectName)) {
            redirect('/dashboard/position');
        }
    }
  }

  return (
    <UserProvider user={user}>
      <EditPositionPageClient role={position} />
    </UserProvider>
  );
}
