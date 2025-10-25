
'use client';

import { useState, useEffect, useMemo } from 'react';
import type { DriverRouteLog } from '@/lib/types';
import { formatDistanceToNow } from 'date-fns';
import { id } from 'date-fns/locale';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';

const getStatusVariant = (status: string) => {
    switch (status) {
        case 'pengantaran': return 'default';
        case 'penjemputan': return 'secondary';
        case 'standby': return 'outline';
        default: return 'outline';
    }
}

export default function MapClientPage({ initialRoutes }: { initialRoutes: DriverRouteLog[] }) {
    const [isClient, setIsClient] = useState(false);

    useEffect(() => {
        setIsClient(true);
    }, []);

    const mapUrl = useMemo(() => {
        if (initialRoutes.length === 0) {
            // Default to a central location if no drivers are available
            return `https://www.google.com/maps?q=-2.5489,118.0149&hl=id&z=5&output=embed`;
        }

        const centerLat = initialRoutes.reduce((sum, r) => sum + r.latitude, 0) / initialRoutes.length;
        const centerLng = initialRoutes.reduce((sum, r) => sum + r.longitude, 0) / initialRoutes.length;

        const markers = initialRoutes.map(route => `${route.latitude},${route.longitude}`).join('|');
        
        // This URL doesn't use the Embed API but directly embeds a search result, which is a workaround for multiple markers without an API key.
        // It's less ideal than a proper API integration but works for visualization.
        return `https://www.google.com/maps?q=${markers}&hl=id&z=10&output=embed`;

    }, [initialRoutes]);


    return (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full">
            <div className="lg:col-span-2 bg-gray-100 dark:bg-gray-800 rounded-lg p-4 h-full flex flex-col">
                <div className="mb-4">
                    <h2 className="text-xl font-bold">Pantauan Driver Real-Time</h2>
                    <p className="text-sm text-muted-foreground">Lokasi terakhir yang dilaporkan oleh setiap driver.</p>
                </div>
                
                <div className="flex-1 rounded-md bg-gray-300 dark:bg-gray-700 overflow-hidden">
                    <iframe
                        width="100%"
                        height="100%"
                        style={{ border: 0 }}
                        loading="lazy"
                        allowFullScreen
                        src={mapUrl}>
                    </iframe>
                </div>
            </div>

             <div className="lg:col-span-1">
                <Card className="h-full">
                    <CardHeader>
                        <CardTitle>Daftar Status Driver</CardTitle>
                    </CardHeader>
                    <CardContent>
                        <ScrollArea className="h-[70vh]">
                            <ul className="space-y-3">
                                {initialRoutes.map(route => (
                                    <li key={route.id} className="p-3 border rounded-md">
                                        <div className="flex justify-between items-center">
                                            <div className="font-bold">{route.driverName}</div>
                                            <div className="text-xs text-muted-foreground">
                                                {isClient ? formatDistanceToNow(new Date(route.timestamp as any), { addSuffix: true, locale: id }) : ''}
                                            </div>
                                        </div>
                                        <div className="text-sm">Status: <Badge variant={getStatusVariant(route.status)} className="capitalize">{route.status}</Badge></div>
                                        <div className="text-xs text-muted-foreground">Lokasi: {route.latitude.toFixed(4)}, {route.longitude.toFixed(4)}</div>
                                        {route.notes && <div className="text-xs mt-1 italic">"{route.notes}"</div>}
                                    </li>
                                ))}
                                 {initialRoutes.length === 0 && (
                                     <div className="flex flex-col items-center justify-center text-center text-muted-foreground p-8 h-64">
                                        <p className="text-sm">Tidak ada data lokasi driver saat ini.</p>
                                    </div>
                                 )}
                            </ul>
                        </ScrollArea>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

// Add Card components to fix compile error
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
