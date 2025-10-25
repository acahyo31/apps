
import { getEmployeeSession } from '@/actions/auth';
import { notFound, redirect } from 'next/navigation';
import DriverDashboardClient from './client-page';
import { getDriverAttendanceHistory, getFuelRequestsByDriver } from '@/actions/driver';
import type { DriverAttendance, Vehicle, FuelRequest } from '@/lib/types';
import { getVehicles } from '@/actions/vehicles';


export default async function DriverDashboardPage() {
    const employee = await getEmployeeSession();

    if (!employee) {
        redirect('/login/driver');
    }

    if (!employee.positions?.includes('Driver LV Office')) {
        return (
            <div className="flex h-screen items-center justify-center p-4 text-center">
                <p className="text-destructive">Akses ditolak. Akun Anda tidak terdaftar sebagai Driver.</p>
            </div>
        )
    }

    const [attendanceHistory, vehicles, fuelRequests] = await Promise.all([
        getDriverAttendanceHistory(employee.id),
        getVehicles(),
        getFuelRequestsByDriver(employee.id)
    ]);


    const serializedHistory: DriverAttendance[] = attendanceHistory.map(rec => ({
        ...rec,
        timestamp: (rec.timestamp as Date).toISOString() as any,
    }));
    
    const serializedFuelRequests: FuelRequest[] = fuelRequests.map(rec => ({
        ...rec,
        requestDate: (rec.requestDate as Date).toISOString() as any,
    }));


    return <DriverDashboardClient employee={employee} initialHistory={serializedHistory} vehicles={vehicles} initialFuelRequests={serializedFuelRequests} />;
}

    