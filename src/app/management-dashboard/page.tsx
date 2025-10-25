
import { getAdminSession } from '@/actions/auth';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { redirect } from 'next/navigation';
import { getEmployees } from '@/actions/employees';
import { getSites, getSitesByIds } from '@/actions/sites';
import type { Employee, Site, User } from '@/lib/types';
import ManagementDashboardClient from './dashboard-client';
import { Users } from 'lucide-react';

export type EmployeeStats = {
    active: number;
    separated: number; // resign + phk
    pending: number;
};

export type ProjectStats = {
    site: Site;
    stats: EmployeeStats;
};


async function getDashboardData(user: User): Promise<{ projectStats: ProjectStats[], totalEmployees: number }> {
    
    let sites: Site[] = [];
    let siteIds: string[] | undefined = undefined;

    // 'Direksi' or 'HR' with reviewer roles see all sites they have access to.
    // 'Team Leader' sees sites of their team members.
    if (user.reviewerRole === 'Direksi' || user.reviewerRole === 'HR') {
        sites = user.siteIds ? await getSitesByIds(user.siteIds) : await getSites();
        siteIds = sites.map(s => s.id);
    }

    const employees = await getEmployees({ siteIds });
    
    if (user.reviewerRole === 'Team Leader') {
        const teamMemberIds = new Set(employees.filter(e => e.reportsTo === user.id).map(e => e.id));
        const teamSites = new Set(employees.filter(e => teamMemberIds.has(e.id)).map(e => e.siteLocation));
        const allSites = await getSites();
        sites = allSites.filter(s => teamSites.has(s.name));
    }


    const statsByProject = sites.map(site => {
        const projectEmployees = employees.filter(emp => emp.siteLocation === site.name);

        const stats: EmployeeStats = projectEmployees.reduce((acc, emp) => {
            switch(emp.employeeStatus) {
                case 'active':
                    acc.active++;
                    break;
                case 'resign':
                case 'phk':
                    acc.separated++;
                    break;
                case 'pending':
                case 'Verifikasi Data':
                    acc.pending++;
                    break;
            }
            return acc;
        }, { active: 0, separated: 0, pending: 0 });

        return { site, stats };
    });

    return { projectStats: statsByProject, totalEmployees: employees.length };
}


export default async function ManagementDashboardPage() {
    const user = await getAdminSession();
    if (!user || !user.reviewerRole) {
        redirect('/');
    }

    // Only Direksi can access this.
    if (user.reviewerRole !== 'Direksi') {
        redirect('/dashboard');
    }

    const { projectStats, totalEmployees } = await getDashboardData(user);

    return (
         <div className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2">
                <Card>
                    <CardHeader>
                        <CardTitle>Selamat Datang, {user.name}</CardTitle>
                        <CardDescription>
                            Gunakan menu di bawah untuk membuat laporan kerja atau memberikan penilaian kinerja kepada tim Anda.
                        </CardDescription>
                    </CardHeader>
                </Card>
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Seluruh Karyawan</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{totalEmployees}</div>
                        <p className="text-xs text-muted-foreground">Jumlah karyawan di semua proyek.</p>
                    </CardContent>
                </Card>
            </div>

            <ManagementDashboardClient projectStats={projectStats} />
        </div>
    );
}
