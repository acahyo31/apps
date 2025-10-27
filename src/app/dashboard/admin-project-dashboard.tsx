

'use client';

import { useState, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { getSite, getSitesByIds } from '@/actions/sites';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { User, Employee, PurchaseRequest, Site, LeaveRequest, WarehouseItem, AttendanceRecord, EmployeeWithPosition } from '@/lib/types';
import { Building, Users, UserPlus, ListChecks, UserRound, Search, Clock } from 'lucide-react';
import NewPurchaseRequestForm from './new-purchase-request-form';
import ProjectPurchaseRequests from './project-purchase-requests';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ScrollArea } from '@/components/ui/scroll-area';
import { differenceInDays } from 'date-fns';
import ProjectAttendanceForm from './project-attendance-form';
import ProjectAttendanceHistory from './project-attendance-history';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import EmployeeProfileClientPage from './employees/[id]/client-page';
import { Skeleton } from '@/components/ui/skeleton';
import { Separator } from '@/components/ui/separator';


export type ProjectDashboardData = {
    site: Site | null;
    employees: Employee[];
    purchaseRequests: PurchaseRequest[];
    employeesByPosition: { name: string, value: number }[];
    employeesByShift: Record<string, number>;
    leaveRecommendation: (Employee & { daysActive: number })[];
    warehouseItems: WarehouseItem[];
    attendanceRecords: AttendanceRecord[];
};

export default function AdminProjectDashboard({ 
    user, 
    assignedSites: initialAssignedSites, 
    initialData
}: { 
    user: User, 
    assignedSites: Site[],
    initialData: ProjectDashboardData
}) {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { toast } = useToast();
    
    const [assignedSites, setAssignedSites] = useState(initialAssignedSites);
    const [data, setData] = useState<ProjectDashboardData | null>(initialData);
    const [selectedProjectId, setSelectedProjectId] = useState(initialData.site?.id || '');
    
    const [searchTerm, setSearchTerm] = useState('');
    const [foundEmployee, setFoundEmployee] = useState<EmployeeWithPosition | null>(null);
    const [isDetailOpen, setIsDetailOpen] = useState(false);
    
    useEffect(() => {
        // This effect will run when the projectId in the URL changes,
        // as the parent page will refetch data and pass it down, causing a re-render.
        setData(initialData);
        setSelectedProjectId(initialData.site?.id || '');
    }, [initialData]);

    const handleProjectChange = (projectId: string) => {
        const params = new URLSearchParams(searchParams.toString());
        params.set('projectId', projectId);
        router.push(`/dashboard?${params.toString()}`);
    };

    const handleSearch = () => {
        if (!searchTerm.trim()) {
            toast({ variant: 'destructive', title: 'Error', description: 'Mohon masukkan nama atau NIK.' });
            return;
        }

        const result = data?.employees.find(
            emp => emp.name.toLowerCase().includes(searchTerm.toLowerCase()) || emp.nik === searchTerm
        );

        if (result) {
            setFoundEmployee(result as EmployeeWithPosition);
            setIsDetailOpen(true);
        } else {
            toast({
                title: 'Tidak Ditemukan',
                description: `Karyawan dengan nama atau NIK "${searchTerm}" tidak ditemukan di proyek ini.`,
            });
        }
    };

    if (assignedSites.length === 0) {
        return (
             <Card>
                <CardHeader>
                    <CardTitle>Error</CardTitle>
                </CardHeader>
                <CardContent>
                    <p>Anda tidak ditugaskan ke proyek manapun. Silakan hubungi Administrator.</p>
                </CardContent>
            </Card>
        )
    }

    if (!data || !data.site) {
        return (
             <Card>
                <CardHeader>
                    <CardTitle>Memuat Data Proyek...</CardTitle>
                </CardHeader>
                <CardContent>
                    <Skeleton className="h-8 w-1/2" />
                    <Skeleton className="h-4 w-1/3 mt-2" />
                </CardContent>
            </Card>
        )
    }

    return (
        <div className="space-y-6">
            <Card>
                <CardHeader className="flex flex-col md:flex-row md:items-start md:justify-between gap-4">
                    <div>
                        <CardTitle className="flex items-center gap-2"><Building /> {data.site.name}</CardTitle>
                        <CardDescription>Dasbor untuk Admin Proyek. PIC: {data.site.picName || 'N/A'}</CardDescription>
                    </div>
                    <div className="flex items-center gap-4">
                        <Select value={selectedProjectId} onValueChange={handleProjectChange}>
                            <SelectTrigger className="w-[250px]">
                                <SelectValue placeholder="Pilih Proyek" />
                            </SelectTrigger>
                            <SelectContent>
                                {assignedSites.map(site => (
                                    <SelectItem key={site.id} value={site.id}>{site.name}</SelectItem>
                                ))}
                            </SelectContent>
                        </Select>
                        <Button asChild>
                            <Link href="/dashboard/employees/register">
                                <UserPlus className="mr-2 h-4 w-4" /> Daftarkan Karyawan
                            </Link>
                        </Button>
                    </div>
                </CardHeader>
            </Card>
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Karyawan di Proyek</CardTitle>
                        <Users className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{data.employees.length}</div>
                        <Separator className="my-2" />
                        <div className="text-xs text-muted-foreground space-y-1">
                            {Object.entries(data.employeesByShift).map(([shift, count]) => (
                                <div key={shift} className="flex justify-between items-center">
                                    <span className="flex items-center gap-1"><Clock className="h-3 w-3" /> {shift}</span>
                                    <span className="font-semibold">{count}</span>
                                </div>
                            ))}
                        </div>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle className="text-sm font-medium">Cari Karyawan</CardTitle>
                        <CardDescription className="text-xs">Cari berdasarkan nama atau NIK.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex w-full items-center space-x-2">
                            <Input
                                id="employee-search"
                                type="text"
                                placeholder="Nama atau NIK..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
                            />
                            <Button onClick={handleSearch} size="icon">
                                <Search className="h-4 w-4" />
                            </Button>
                        </div>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader>
                        <CardTitle>Karyawan Berdasarkan Jabatan</CardTitle>
                    </CardHeader>
                    <CardContent>
                       <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Jabatan</TableHead>
                                    <TableHead className="text-right">Jumlah</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {data.employeesByPosition.map((pos) => (
                                    <TableRow key={pos.name}>
                                        <TableCell className="font-medium">{pos.name}</TableCell>
                                        <TableCell className="text-right">{pos.value}</TableCell>
                                    </TableRow>
                                ))}
                                {data.employeesByPosition.length === 0 && (
                                     <TableRow>
                                        <TableCell colSpan={2} className="h-24 text-center">
                                            Tidak ada data jabatan.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
             <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <NewPurchaseRequestForm user={user} site={data.site} warehouseItems={data.warehouseItems} />
                <ProjectPurchaseRequests initialRequests={data.purchaseRequests} />
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <ListChecks /> Rekomendasi Cuti
                        </CardTitle>
                        <CardDescription>Karyawan aktif lebih dari 120 hari.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <ScrollArea className="h-[300px]">
                            <div className="space-y-4">
                                {data.leaveRecommendation.length > 0 ? (
                                    data.leaveRecommendation.map(emp => (
                                        <div key={emp.id} className="flex items-center">
                                            <Avatar className="h-9 w-9">
                                                <AvatarImage src={emp.avatar} alt={emp.name} />
                                                <AvatarFallback>{emp.name.charAt(0)}</AvatarFallback>
                                            </Avatar>
                                            <div className="ml-4 space-y-1">
                                                <Link href={`/dashboard/employees/${emp.id}`} className="text-sm font-medium leading-none hover:underline">{emp.name}</Link>
                                                <p className="text-xs text-muted-foreground">{emp.positions?.join(', ')}</p>
                                            </div>
                                            <div className="ml-auto font-medium text-xs">{emp.daysActive} hari</div>
                                        </div>
                                    ))
                                ) : (
                                     <div className="flex flex-col items-center justify-center text-center text-muted-foreground p-8">
                                        <UserRound className="h-8 w-8 mb-2" />
                                        <div className="text-sm">Tidak ada karyawan yang memenuhi kriteria saat ini.</div>
                                    </div>
                                )}
                            </div>
                        </ScrollArea>
                    </CardContent>
                </Card>
            </div>
             <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <ProjectAttendanceForm employees={data.employees} />
                <ProjectAttendanceHistory attendanceRecords={data.attendanceRecords} />
            </div>

            <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
                <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Detail Karyawan</DialogTitle>
                </DialogHeader>
                <div className="flex-1 overflow-y-auto pr-6">
                    {foundEmployee && (
                    <EmployeeProfileClientPage employee={foundEmployee} isDialogView={true} />
                    )}
                </div>
                </DialogContent>
            </Dialog>
        </div>
    )
}
