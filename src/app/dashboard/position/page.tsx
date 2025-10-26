
import { getPositions } from '@/actions/positions';
import PositionClientPage from './client-page';
import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';
import { UserProvider } from '@/contexts/user-context';


export default async function PositionPage() {
  const user = await getAdminSession();
  if (!user || (user.role !== 'Administrator' && user.role !== 'HR')) {
    redirect('/dashboard');
  }

  const initialPositions = await getPositions();
  
  return (
    <UserProvider user={user}>
      <PositionClientPage initialPositions={initialPositions} />
    </UserProvider>
  );
}
