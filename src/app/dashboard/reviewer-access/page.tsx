

import { getEmployees } from '@/actions/employees';
import ReviewerAccessClientPage from './client-page';
import { getAdminSession } from '@/actions/auth';
import { getUsers } from '@/actions/users';
import { redirect } from 'next/navigation';
import { getPositions } from '@/actions/positions';
import { getSites } from '@/actions/sites';
import type { Employee } from '@/lib/types';


export default async function ReviewerAccessPage() {
    const user = await getAdminSession();
    if (!user || (user.role !== 'Administrator' && user.role !== 'HR')) {
        redirect('/dashboard');
    }

    const [allEmployees, allPositions, allUsers, allSites] = await Promise.all([
        getEmployees(),
        getPositions(),
        getUsers(),
        getSites(),
    ]);
    
    // Filter users who can be leaders (reviewers)
    const leaders = allUsers.filter(u => u.reviewerRole);

    const teams = leaders.map(leader => {
        const members = allEmployees.filter(emp => emp.reportsTo === leader.id);
        const leaderEmployeeData = allEmployees.find(e => e.email === leader.email);
        
        // Combine user data with corresponding employee data for the leader
        const leaderWithEmployeeData = { 
            ...leader, 
            avatar: leaderEmployeeData?.avatar, // get avatar from employee data
            id: leader.id // ensure user id is prioritized
        };

        return {
            leader: leaderWithEmployeeData,
            members,
        };
    }).filter(team => team.members.length > 0 || team.leader.reviewerRole);


    return <ReviewerAccessClientPage 
              allEmployees={allEmployees} 
              allPositions={allPositions} 
              teams={teams}
              leaders={leaders}
              allSites={allSites}
           />;
}
