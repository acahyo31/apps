

import { getEmployees } from '@/actions/employees';
import ReviewerAccessClientPage from './client-page';
import { getAdminSession } from '@/actions/auth';
import { redirect } from 'next/navigation';
import { getPositions } from '@/actions/positions';
import type { Employee } from '@/lib/types';


export default async function ReviewerAccessPage() {
    const user = await getAdminSession();
    if (!user || (user.role !== 'Administrator' && user.role !== 'HR')) {
        redirect('/dashboard');
    }

    const [allEmployees, allPositions] = await Promise.all([
        getEmployees(),
        getPositions(),
    ]);

    const teams = allEmployees.reduce((acc, employee) => {
        if (employee.reportsTo) {
            if (!acc[employee.reportsTo]) {
                const leader = allEmployees.find(e => e.id === employee.reportsTo);
                if (leader) {
                    acc[employee.reportsTo] = { leader, members: [] };
                }
            }
            if(acc[employee.reportsTo]) {
                acc[employee.reportsTo].members.push(employee);
            }
        }
        return acc;
    }, {} as Record<string, { leader: Employee; members: Employee[] }>);
    
    return <ReviewerAccessClientPage allEmployees={allEmployees} allPositions={allPositions} teams={Object.values(teams)} />;
}

