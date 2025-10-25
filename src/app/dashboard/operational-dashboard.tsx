
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import type { User, Vehicle, P2hReport, FuelRequest, DriverRouteLog, DriverAttendance } from "@/lib/types";
import { Truck, Fuel, GitPullRequest, Wrench, Navigation, Eye, UserCheck, UserX, UserMinus } from "lucide-react";
import { format, isToday } from 'date-fns';
import { Badge } from "@/components/ui/badge";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { getVehicles } from "@/actions/vehicles";
import { getAllFuelRequests } from "@/actions/fuel";
import { getP2hReports, getUnitConditionReports, getLatestDriverRoutes, getAllDriverAttendance } from "@/actions/driver";
import { getEmployees } from "@/actions/employees";

async function getDashboardData() {
    const [vehicles, fuelRequests, p2hReports, unitConditionReports, latestRoutes, allAttendance, allDrivers] = await Promise.all([
        getVehicles(),
        getAllFuelRequests(),
        getP2hReports(),
        getUnitConditionReports(),
        getLatestDriverRoutes(),
        getAllDriverAttendance(),
        getEmployees({ positions: ['Driver LV Office'] })
    ]);

    const pendingFuelRequests = fuelRequests.filter(req => req.status === 'Pending');
    
    // Calculate today's attendance stats
    const todayAttendance = allAttendance.filter(rec => isToday(new Date(rec.timestamp as Date)));
    const driverHadirIds = new Set(todayAttendance.filter(rec => rec.type === 'Masuk').map(rec => rec.driverId));
    const driverIzinSakitIds = new Set(todayAttendance.filter(rec => rec.type === 'Izin' || rec.type === 'Sakit').map(rec => rec.driverId));
    
    const totalDrivers = allDrivers.length;
    const hadirCount = driverHadirIds.size;
    const izinSakitCount = driverIzinSakitIds.size;
    const alpaCount = totalDrivers - hadirCount - izinSakitCount;


    return {
        vehicles,
        pendingFuelRequests: pendingFuelRequests.slice(0, 5),
        recentP2hReports: p2hReports.slice(0, 5),
        recentConditionReports: unitConditionReports.slice(0, 5),
        latestRoutes: latestRoutes.slice(0,5),
        vehicleCount: vehicles.length,
        pendingFuelCount: pendingFuelRequests.length,
        attendanceStats: {
            hadir: hadirCount,
            izinSakit: izinSakitCount,
            alpa: alpaCount > 0 ? alpaCount : 0,
        },
    };
}

const formatCurrency = (amount?: number) => {
    if (amount === undefined) return 'N/A';
    return new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR' }).format(amount);
};


export default async function OperationalDashboard({ user }: { user: User }) {
    const data = await getDashboardData();
    
    return (
        <div className="space-y-6">
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Kendaraan</CardTitle>
                        <Truck className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{data.vehicleCount}</div>
                        <p className="text-xs text-muted-foreground">Total kendaraan operasional terdaftar.</p>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Pengajuan BBM Pending</CardTitle>
                        <Fuel className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{data.pendingFuelCount}</div>
                        <p className="text-xs text-muted-foreground">Pengajuan yang membutuhkan verifikasi.</p>
                    </CardContent>
                </Card>
                 <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Pantauan Driver</CardTitle>
                        <Navigation className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{data.latestRoutes.length} Driver Aktif</div>
                         <p className="text-xs text-muted-foreground">Driver yang melaporkan status.</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader className="pb-2">
                        <CardTitle className="text-sm font-medium">Status Absensi Driver (Hari Ini)</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
                       <div className="flex justify-between">
                            <span className="flex items-center gap-1"><UserCheck className="h-4 w-4 text-green-500"/>Hadir:</span> 
                            <Badge variant="secondary">{data.attendanceStats.hadir}</Badge>
                       </div>
                       <div className="flex justify-between">
                           <span className="flex items-center gap-1"><UserMinus className="h-4 w-4 text-yellow-500"/>Izin/Sakit:</span>
                           <Badge variant="outline">{data.attendanceStats.izinSakit}</Badge>
                        </div>
                       <div className="flex justify-between">
                           <span className="flex items-center gap-1"><UserX className="h-4 w-4 text-red-500"/>Alpa:</span>
                           <Badge variant="destructive">{data.attendanceStats.alpa}</Badge>
                        </div>
                    </CardContent>
                </Card>
            </div>
            
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><GitPullRequest /> Pengajuan BBM Menunggu Persetujuan</CardTitle>
                </CardHeader>
                <CardContent>
                     <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Tanggal</TableHead>
                                <TableHead>Driver</TableHead>
                                <TableHead>Unit</TableHead>
                                <TableHead>Jumlah</TableHead>
                                <TableHead className="text-right">Aksi</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {data.pendingFuelRequests.length > 0 ? (
                                data.pendingFuelRequests.map((req) => (
                                <TableRow key={req.id}>
                                    <TableCell>{format(new Date(req.requestDate), 'dd MMM yyyy')}</TableCell>
                                    <TableCell>{req.driverName}</TableCell>
                                    <TableCell>{req.vehicleId}</TableCell>
                                    <TableCell>{req.liters} L ({req.fuelType})</TableCell>
                                    <TableCell className="text-right">
                                        <Button asChild variant="outline" size="sm">
                                            <Link href="/dashboard/fuel-requests">Lihat</Link>
                                        </Button>
                                    </TableCell>
                                </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="h-24 text-center">
                                        Tidak ada pengajuan BBM yang menunggu.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                 <Card>
                    <CardHeader><CardTitle>Laporan P2H Terbaru</CardTitle></CardHeader>
                    <CardContent>
                         <Table>
                            <TableHeader><TableRow><TableHead>Tanggal</TableHead><TableHead>Driver</TableHead><TableHead>Unit</TableHead></TableRow></TableHeader>
                            <TableBody>
                                {data.recentP2hReports.map(report => (
                                    <TableRow key={report.id}>
                                        <TableCell>{format(new Date(report.timestamp as any), 'dd/MM, HH:mm')}</TableCell>
                                        <TableCell>{report.driverName}</TableCell>
                                        <TableCell>{report.unitId}</TableCell>
                                    </TableRow>
                                ))}
                                {data.recentP2hReports.length === 0 && (
                                     <TableRow><TableCell colSpan={3} className="h-24 text-center">Tidak ada laporan P2H baru.</TableCell></TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                 </Card>
                 <Card>
                    <CardHeader><CardTitle className="flex items-center gap-2"><Wrench /> Laporan Kondisi Unit Terbaru</CardTitle></CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader><TableRow><TableHead>Tanggal</TableHead><TableHead>Driver</TableHead><TableHead>Unit</TableHead></TableRow></TableHeader>
                            <TableBody>
                                {data.recentConditionReports.map(report => (
                                    <TableRow key={report.id}>
                                        <TableCell>{format(new Date(report.timestamp as any), 'dd/MM, HH:mm')}</TableCell>
                                        <TableCell>{report.driverName}</TableCell>
                                        <TableCell>{report.unitId}</TableCell>
                                    </TableRow>
                                ))}
                                {data.recentConditionReports.length === 0 && (
                                     <TableRow><TableCell colSpan={3} className="h-24 text-center">Tidak ada laporan kondisi unit baru.</TableCell></TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                 </Card>
            </div>
             <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Navigation /> Pantauan Driver Real-Time</CardTitle>
                    <CardDescription>Menampilkan 5 pembaruan status terakhir dari para driver.</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Waktu</TableHead>
                                <TableHead>Driver</TableHead>
                                <TableHead>Status</TableHead>
                                <TableHead>Catatan</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {data.latestRoutes.length > 0 ? (
                                data.latestRoutes.map((route) => (
                                    <TableRow key={route.id}>
                                        <TableCell>{format(new Date(route.timestamp as any), 'HH:mm:ss')}</TableCell>
                                        <TableCell>{route.driverName}</TableCell>
                                        <TableCell><Badge className="capitalize">{route.status}</Badge></TableCell>
                                        <TableCell>{route.notes || '-'}</TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={4} className="h-24 text-center">
                                        Tidak ada data status driver saat ini.
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
                <CardFooter>
                    <Button asChild>
                        <Link href="/dashboard/driver-tracking">
                            <Eye className="mr-2 h-4 w-4" /> Lihat Peta Lengkap
                        </Link>
                    </Button>
                </CardFooter>
            </Card>
        </div>
    )
}
