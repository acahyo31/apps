
import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';
import { getDepartments } from '@/actions/departments';
import { getIncomingLetters, getOutgoingLetters } from '@/actions/letters';
import LettersClientPage from './client-page';

export default async function LettersPage() {
  const user = await getAdminSession();
  if (!user) {
    redirect('/dashboard');
  }

  const [departments, incomingLetters, outgoingLetters] = await Promise.all([
    getDepartments(),
    getIncomingLetters(),
    getOutgoingLetters()
  ]);

  return (
    <LettersClientPage
      user={user}
      departments={departments}
      initialIncomingLetters={incomingLetters}
      initialOutgoingLetters={outgoingLetters}
    />
  );
}

    