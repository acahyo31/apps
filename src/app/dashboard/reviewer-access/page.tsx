

import { getEmployees } from '@/actions/employees';
import ReviewerAccessClientPage from './client-page';
import { getAdminSession } from '@/actions/auth';
import { getUsers } from '@/actions/users';
import { redirect } from 'next/navigation';
import { getPositions } from '@/actions/positions';
import { getSites } from '@/actions/sites';
import type { Employee, ReviewScope } from '@/lib/types';


export default async function ReviewerAccessPage() {
    const user = await getAdminSession();
    if (!user || (user.role !== 'Administrator' && user.role !== 'HR')) {
        redirect('/dashboard');
    }

    const [allEmployees, allPositions, allUsers, allSites] = await Promise.all([
        getEmployees({}),
        getPositions(),
        getUsers(),
        getSites(),
    ]);
    
    // Filter users who can be leaders (reviewers)
    const leaders = allUsers.filter(u => u.reviewerRole && u.reviewerRole !== '_none_');

    const teams = leaders.map(leader => {
        const leaderEmployeeData = allEmployees.find(e => e.email === leader.email);
        
        const leaderWithEmployeeData = { 
            ...leader, 
            avatar: leaderEmployeeData?.avatar, // get avatar from employee data
            id: leader.id // ensure user id is prioritized
        };
        
        let members: Employee[] = [];
        const scope = leader.reviewScope;
        if (scope) {
            const projectNames = scope.projects ? allSites.filter(s => scope.projects?.includes(s.id)).map(s => s.name) : [];

            members = allEmployees.filter(emp => {
                if (emp.id === leader.id) return false;
                if (scope.employees?.includes(emp.id)) return true;

                const inProject = projectNames.length > 0 && emp.siteLocation && projectNames.includes(emp.siteLocation);
                const inPosition = scope.positions && scope.positions.length > 0 && emp.positions?.some(p => scope.positions!.includes(p));

                if(inProject && inPosition) return true;
                if(inProject && !scope.positions) return true;
                if(inPosition && !scope.projects) return true;

                return false;
            });
        }
        
        return {
            leader: leaderWithEmployeeData,
            members,
        };
    }).filter(team => team.leader.reviewerRole !== 'Direksi' && team.leader.reviewerRole !== 'HR');


    return <ReviewerAccessClientPage 
              allEmployees={allEmployees} 
              allPositions={allPositions} 
              teams={teams}
              leaders={leaders}
              allSites={allSites}
           />;
}
