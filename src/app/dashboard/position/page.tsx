
import { getPositions } from '@/actions/positions';
import PositionClientPage from './client-page';
import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';

export default async function PositionPage() {
  const user = await getAdminSession();
  if (!user || (user.role !== 'Administrator' && user.role !== 'HR')) {
    redirect('/dashboard');
  }

  const initialPositions = await getPositions();
  
  return (
      <PositionClientPage initialPositions={initialPositions} />
  );
}
