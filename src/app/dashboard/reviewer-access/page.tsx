
import { getEmployees } from '@/actions/employees';
import ReviewerAccessClientPage from './client-page';
import { getAdminSession, getUsers } from '@/actions/auth';
import { redirect } from 'next/navigation';
import { getPositions } from '@/actions/positions';
import type { Employee } from '@/lib/types';


export default async function ReviewerAccessPage() {
    const user = await getAdminSession();
    if (!user || (user.role !== 'Administrator' && user.role !== 'HR')) {
        redirect('/dashboard');
    }

    const [allEmployees, allPositions, allUsers] = await Promise.all([
        getEmployees(),
        getPositions(),
        getUsers(),
    ]);
    
    // Filter users who can be leaders (reviewers)
    const leaders = allUsers.filter(u => u.reviewerRole);

    const teams = leaders.map(leader => {
        const members = allEmployees.filter(emp => emp.reportsTo === leader.id);
        const leaderEmployee = allEmployees.find(e => e.email === leader.email);
        return {
            leader: { ...leader, ...leaderEmployee, id: leader.id }, // Combine user and employee data for leader
            members,
        };
    }).filter(team => team.members.length > 0 || team.leader.reviewerRole);


    return <ReviewerAccessClientPage 
              allEmployees={allEmployees} 
              allPositions={allPositions} 
              teams={teams}
              leaders={leaders}
           />;
}
