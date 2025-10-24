

import Link from 'next/link';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { User, Candidate, CandidateStatus } from '@/lib/types';
import { Users, UserPlus, Clock, CalendarDays } from 'lucide-react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Button } from '@/components/ui/button';
import { startOfWeek, isAfter } from 'date-fns';
import QuickNikCheck from './quick-nik-check';
import { getEmployees } from '@/actions/employees';
import { getCandidates } from '@/actions/candidates';
import { Badge } from '@/components/ui/badge';
import { getSitesByIds } from '@/actions/sites';


async function getDashboardData(user: User) {
    const [allEmployees, allCandidates] = await Promise.all([
        getEmployees(),
        getCandidates(),
    ]);

    let filteredCandidates = allCandidates;
    if (user.role === 'Rekrutmen' && user.projectAccess === 'assigned' && user.siteIds) {
        const userSites = await getSitesByIds(user.siteIds);
        const userSiteNames = userSites.map(s => s.name);
        filteredCandidates = allCandidates.filter(c => c.siteLocation && userSiteNames.includes(c.siteLocation));
    }


    const today = new Date();
    const startOfThisWeek = startOfWeek(today, { weekStartsOn: 1 }); // Monday

    const newThisWeek = filteredCandidates.filter(c => {
        const appliedDate = new Date(c.appliedDate);
        return isAfter(appliedDate, startOfThisWeek);
    });
    
    const pendingCandidates = filteredCandidates.filter(c => c.status === 'Menunggu' || c.status === 'Interview');
    
    const aggregateByPositionAndProject = (candidates: Candidate[]) => {
      return candidates.reduce((acc, candidate) => {
        const key = `${candidate.positionApplied}-${candidate.siteLocation || 'N/A'}`;
        if (!acc[key]) {
          acc[key] = {
            position: candidate.positionApplied,
            project: candidate.siteLocation || 'N/A',
            count: 0,
          };
        }
        acc[key].count++;
        return acc;
      }, {} as Record<string, { position: string; project: string; count: number }>);
    };

    const totalCandidatesAggregated = Object.values(aggregateByPositionAndProject(filteredCandidates));
    const newThisWeekAggregated = Object.values(aggregateByPositionAndProject(newThisWeek));
    
    const candidateStatusCounts = filteredCandidates.reduce((acc, candidate) => {
        const status = candidate.status;
        if (!acc[status]) {
            acc[status] = 0;
        }
        acc[status]++;
        return acc;
    }, {} as Record<CandidateStatus, number>);


    return {
        allEmployees,
        allCandidates,
        totalCandidates: filteredCandidates.length,
        totalCandidatesAggregated,
        newThisWeekCount: newThisWeek.length,
        newThisWeekAggregated,
        pendingCandidates,
        candidateStatusCounts,
    };
}

export default async function RecruitmentDashboard({ user }: { user: User }) {
    const data = await getDashboardData(user);

    return (
        <div className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                <Card className="lg:col-span-1">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Kandidat</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{data.totalCandidates}</div>
                        <ScrollArea className="h-40 mt-2">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Proyek</TableHead>
                                        <TableHead>Posisi</TableHead>
                                        <TableHead className="text-right">Jumlah</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {data.totalCandidatesAggregated.map((item, index) => (
                                        <TableRow key={index} className="text-xs">
                                            <TableCell className="font-medium p-1">{item.project}</TableCell>
                                            <TableCell className="p-1">{item.position}</TableCell>
                                            <TableCell className="p-1 text-right">{item.count}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </ScrollArea>
                    </CardContent>
                </Card>
                 <Card className="lg:col-span-1">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Kandidat Baru (Minggu Ini)</CardTitle>
                        <CalendarDays className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{data.newThisWeekCount}</div>
                         <ScrollArea className="h-40 mt-2">
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Proyek</TableHead>
                                        <TableHead>Posisi</TableHead>
                                        <TableHead className="text-right">Jumlah</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {data.newThisWeekAggregated.map((item, index) => (
                                        <TableRow key={index} className="text-xs">
                                            <TableCell className="font-medium p-1">{item.project}</TableCell>
                                            <TableCell className="p-1">{item.position}</TableCell>
                                            <TableCell className="p-1 text-right">{item.count}</TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </ScrollArea>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle className="text-sm font-medium">Ringkasan Status Kandidat</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                        <div className="flex justify-between"><span>Menunggu:</span> <Badge variant="secondary">{data.candidateStatusCounts.Menunggu || 0}</Badge></div>
                        <div className="flex justify-between"><span>Interview:</span> <Badge variant="secondary">{data.candidateStatusCounts.Interview || 0}</Badge></div>
                        <div className="flex justify-between"><span>Tes Unit/Alat:</span> <Badge variant="secondary">{data.candidateStatusCounts['Tes Unit/Alat'] || 0}</Badge></div>
                        <div className="flex justify-between"><span>Diterima:</span> <Badge variant="default">{data.candidateStatusCounts.Diterima || 0}</Badge></div>
                        <div className="flex justify-between"><span>Diproses:</span> <Badge variant="outline">{data.candidateStatusCounts.Diproses || 0}</Badge></div>
                        <div className="flex justify-between"><span>Ditolak:</span> <Badge variant="destructive">{data.candidateStatusCounts.Ditolak || 0}</Badge></div>
                    </CardContent>
                </Card>
            </div>
            
            <QuickNikCheck allEmployees={data.allEmployees} allCandidates={data.allCandidates} />

            <Card>
                <CardHeader>
                    <div className="flex justify-between items-center">
                        <div>
                            <CardTitle>Kandidat Sedang Diproses</CardTitle>
                            <CardDescription>Daftar calon karyawan yang menunggu interview atau verifikasi lebih lanjut.</CardDescription>
                        </div>
                        <Button asChild>
                            <Link href="/dashboard/recruitment/candidates">
                                <UserPlus className="mr-2 h-4 w-4" />
                                Kelola Data Kandidat
                            </Link>
                        </Button>
                    </div>
                </CardHeader>
                 <CardContent>
                    <ScrollArea className="h-72">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Nama Kandidat</TableHead>
                                    <TableHead>Posisi Dilamar</TableHead>
                                    <TableHead>Proyek</TableHead>
                                    <TableHead>Status</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {data.pendingCandidates.length > 0 ? (
                                    data.pendingCandidates.map(candidate => (
                                        <TableRow key={candidate.id}>
                                            <TableCell className="font-medium">{candidate.name}</TableCell>
                                            <TableCell>{candidate.positionApplied}</TableCell>
                                            <TableCell>{candidate.siteLocation}</TableCell>
                                            <TableCell><Badge variant="secondary">{candidate.status}</Badge></TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={4} className="h-24 text-center">
                                            Tidak ada kandidat yang sedang diproses.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </ScrollArea>
                </CardContent>
            </Card>
        </div>
    );
}
