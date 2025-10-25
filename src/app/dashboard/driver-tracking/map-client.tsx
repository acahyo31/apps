

'use client';

import { useState, useEffect } from 'react';
import type { DriverRouteLog } from '@/lib/types';
import { formatDistanceToNow } from 'date-fns';
import { id } from 'date-fns/locale';

export default function MapClientPage({ initialRoutes }: { initialRoutes: DriverRouteLog[] }) {
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
        setIsClient(true);
    }, []);

    // This is a placeholder. A real implementation would use a mapping library
    // like Google Maps API, Leaflet, or Mapbox GL JS.
    // For this prototype, we will just list the driver statuses.

    return (
        <div className="bg-gray-100 dark:bg-gray-800 rounded-lg p-4 h-full flex flex-col">
            <div className="mb-4">
                <h2 className="text-xl font-bold">Pantauan Driver Real-Time</h2>
                <p className="text-sm text-muted-foreground">Lokasi terakhir yang dilaporkan oleh setiap driver.</p>
            </div>
            
            <div className="flex-1 rounded-md bg-gray-300 dark:bg-gray-700 flex items-center justify-center text-gray-500">
                <p>Tampilan Peta akan muncul di sini.</p>
            </div>

             <div className="mt-4 max-h-64 overflow-y-auto">
                <ul className="space-y-2">
                    {initialRoutes.map(route => (
                        <li key={route.id} className="p-3 border rounded-md">
                            <div className="flex justify-between items-center">
                                <div className="font-bold">{route.driverName}</div>
                                <div className="text-xs text-muted-foreground">
                                    {isClient ? formatDistanceToNow(new Date(route.timestamp), { addSuffix: true, locale: id }) : ''}
                                </div>
                            </div>
                            <div className="text-sm">Status: <span className="font-semibold">{route.status}</span></div>
                            <div className="text-xs text-muted-foreground">Lokasi: {route.latitude.toFixed(4)}, {route.longitude.toFixed(4)}</div>
                            {route.notes && <div className="text-xs mt-1 italic">"{route.notes}"</div>}
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
}
