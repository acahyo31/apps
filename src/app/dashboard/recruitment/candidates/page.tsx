

import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';
import CandidatesClientPage from './client-page';
import { getCandidates } from '@/actions/candidates';
import { getPositions } from '@/actions/positions';
import { getSites, getSitesByIds } from '@/actions/sites';
import type { Candidate, Position, Site, User } from '@/lib/types';


export default async function CandidatesPage() {
  const user = await getAdminSession();
  
  if (!user || !['Administrator', 'HR', 'Rekrutmen'].includes(user.role)) {
    redirect('/dashboard');
  }

  let availableSites: Site[] = [];
  if (user.role === 'Rekrutmen' && user.projectAccess === 'assigned' && user.siteIds && user.siteIds.length > 0) {
    availableSites = await getSitesByIds(user.siteIds);
  } else if (user.role === 'Administrator' || user.role === 'HR') {
    availableSites = await getSites();
  }


  const [allCandidates, positionsData] = await Promise.all([
    getCandidates(),
    getPositions(),
  ]);
  
  // Filter candidates based on user's site access
  const filteredCandidates = allCandidates.filter(candidate => {
    if (user.role === 'Administrator' || user.role === 'HR' || user.projectAccess === 'all') {
      return true; // Show all candidates
    }
    if (user.role === 'Rekrutmen' && user.projectAccess === 'assigned') {
      const userSiteNames = availableSites.map(s => s.name);
      return candidate.siteLocation && userSiteNames.includes(candidate.siteLocation);
    }
    return false; // Default to not showing if no explicit permission
  });


  // Serialize date objects in statusHistory to prevent hydration errors.
  const serializedCandidates = filteredCandidates.map(candidate => ({
    ...candidate,
    appliedDate: new Date(candidate.appliedDate).toISOString(),
    dateOfBirth: candidate.dateOfBirth ? new Date(candidate.dateOfBirth).toISOString() : undefined,
    statusHistory: candidate.statusHistory?.map(historyItem => ({
      ...historyItem,
      date: new Date(historyItem.date as Date).toISOString(),
    }))
  }));

  return (
    <CandidatesClientPage 
      initialUser={user}
      initialCandidates={serializedCandidates}
      initialPositions={positionsData}
      initialSites={availableSites}
    />
  );
}
