
import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';
import { getCandidates } from '@/actions/candidates';
import RecruitmentStatsClientPage from './client-page';
import type { Candidate } from '@/lib/types';


export default async function RecruitmentStatsPage() {
  const user = await getAdminSession();
  if (!user || user.reviewerRole !== 'Direksi') {
    redirect('/');
  }

  const candidates = await getCandidates();

  // Aggregate candidate counts by recruiter
  const recruiterStats = candidates.reduce((acc, candidate) => {
    const recruiterName = candidate.recruiterName || 'Unknown';
    if (!acc[recruiterName]) {
      acc[recruiterName] = { name: recruiterName, count: 0 };
    }
    acc[recruiterName].count++;
    return acc;
  }, {} as Record<string, { name: string; count: number }>);

  const recruiterStatsArray = Object.values(recruiterStats).sort((a, b) => b.count - a.count);

  // Serialize date objects to strings to prevent hydration errors on the client
  const serializedCandidates: Candidate[] = candidates.map(candidate => ({
    ...candidate,
    appliedDate: new Date(candidate.appliedDate).toISOString(),
    dateOfBirth: candidate.dateOfBirth ? new Date(candidate.dateOfBirth).toISOString() : undefined,
    statusHistory: candidate.statusHistory?.map(historyItem => ({
      ...historyItem,
      date: new Date(historyItem.date as Date).toISOString(),
    }))
  }));

  return (
    <RecruitmentStatsClientPage 
        initialCandidates={serializedCandidates} 
        recruiterStats={recruiterStatsArray}
    />
  );
}
