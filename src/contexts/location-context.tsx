
'use client';

import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Loader2, MapPinOff } from 'lucide-react';

interface LocationContextType {
  location: { latitude: number; longitude: number } | null;
  error: string | null;
  isLoading: boolean;
}

const LocationContext = createContext<LocationContextType | undefined>(undefined);

export function LocationProvider({ children }: { children: ReactNode }) {
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!navigator.geolocation) {
      setError('Geolocation tidak didukung oleh browser Anda.');
      setIsLoading(false);
      return;
    }

    const watchId = navigator.geolocation.watchPosition(
      (position) => {
        setLocation({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
        setError(null);
        setIsLoading(false);
      },
      (err) => {
        setError('Untuk mengakses aplikasi, wajib memberikan dan mengaktifkan akses lokasi');
        setIsLoading(false);
        // Changed to console.warn to avoid being flagged as a critical error.
        console.warn(`Geolocation Error (${err.code}): ${err.message}`);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  if (error) {
    return (
      <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-background/95 backdrop-blur-sm p-4 text-center">
        <MapPinOff className="h-12 w-12 text-destructive mb-4" />
        <h2 className="text-xl font-bold">Akses Lokasi Dibutuhkan</h2>
        <p className="text-muted-foreground mt-2 max-w-sm">{error}</p>
        <p className="text-xs text-muted-foreground mt-4">Mohon segarkan halaman ini setelah mengaktifkan izin lokasi di pengaturan browser Anda.</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="fixed inset-0 z-[200] flex flex-col items-center justify-center bg-background/95 backdrop-blur-sm">
        <Loader2 className="h-10 w-10 animate-spin text-primary" />
        <p className="mt-4 text-muted-foreground">Memverifikasi akses lokasi...</p>
      </div>
    );
  }
  
  return (
    <LocationContext.Provider value={{ location, error, isLoading }}>
      {children}
    </LocationContext.Provider>
  );
}

export function useLocation() {
  const context = useContext(LocationContext);
  if (context === undefined) {
    throw new Error('useLocation must be used within a LocationProvider');
  }
  return context;
}
