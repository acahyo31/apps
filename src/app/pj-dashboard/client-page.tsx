
'use client';

import { useState, useRef, useEffect, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Camera, MapPin, Send, Loader2, LogOut, Fingerprint, History } from 'lucide-react';
import type { Employee, PjAttendance } from '@/lib/types';
import { submitPjAttendance } from '@/actions/pj';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import Image from 'next/image';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { logout } from '@/actions/auth';
import { ScrollArea } from '@/components/ui/scroll-area';

type ActiveTab = 'Absen' | 'Riwayat';

export default function PjDashboardClient({ employee, initialHistory }: { employee: Employee, initialHistory: PjAttendance[] }) {
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  const [activeTab, setActiveTab] = useState<ActiveTab>('Absen');
  const [attendanceType, setAttendanceType] = useState<'Masuk' | 'Pulang' | 'Izin' | 'Sakit'>('Masuk');
  const [keterangan, setKeterangan] = useState('');
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locationError, setLocationError] = useState('');
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hasCameraPermission, setHasCameraPermission] = useState(true);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [history, setHistory] = useState(initialHistory);
  const [isClient, setIsClient] = useState(false);
  const [photoDataUri, setPhotoDataUri] = useState<string | null>(null);

  const needsPhoto = attendanceType === 'Masuk' || attendanceType === 'Pulang';
  const needsKeterangan = attendanceType === 'Izin' || attendanceType === 'Sakit';

  useEffect(() => {
    setIsClient(true);
    let isMounted = true;

    const requestCameraAndLocation = async () => {
      // Camera
      if (needsPhoto) {
        try {
          if (!navigator.mediaDevices) {
            if (isMounted) setPermissionError('Perangkat media tidak didukung browser ini.');
            if (isMounted) setHasCameraPermission(false);
            return;
          }
          const stream = await navigator.mediaDevices.getUserMedia({ video: true });
          if (videoRef.current && isMounted) {
            videoRef.current.srcObject = stream;
          }
          if (isMounted) {
            setHasCameraPermission(true);
            setPermissionError(null);
          }
        } catch (error) {
          console.error('Error accessing camera:', error);
          if (isMounted) {
            setHasCameraPermission(false);
            setPermissionError('Akses Kamera dibutuhkan. Mohon aktifkan di pengaturan browser Anda.');
          }
        }
      } else {
         if (isMounted) {
          setHasCameraPermission(true); // Permission is not needed, so we can consider it "granted" for logic
          setPermissionError(null);
        }
        if (videoRef.current && videoRef.current.srcObject) {
          const stream = videoRef.current.srcObject as MediaStream;
          stream.getTracks().forEach(track => track.stop());
        }
      }
      // Location
      try {
        if (!navigator.geolocation) {
          if (isMounted) setLocationError('Geolocation tidak didukung browser ini.');
          return;
        }
        navigator.geolocation.getCurrentPosition(
          (position) => {
            if (isMounted) {
              const locationAge = Date.now() - position.timestamp;
              if (locationAge > 15000) { // 15 seconds
                  setLocationError('Data lokasi tidak akurat. Mohon aktifkan GPS dan coba lagi.');
                  return;
              }
              setLocation({
                latitude: position.coords.latitude,
                longitude: position.coords.longitude,
              });
              setLocationError('');
            }
          },
          (error) => {
            console.error('Error getting location:', error);
            if (isMounted) setLocationError('Izin lokasi ditolak. Mohon aktifkan izin lokasi di browser Anda untuk melanjutkan.');
          },
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
        );
      } catch (error) {
        console.error('Error getting location:', error);
        if (isMounted) setLocationError('Terjadi kesalahan saat mengakses lokasi.');
      }
    };
    
    requestCameraAndLocation();
    
    return () => { 
        isMounted = false;
        if (videoRef.current && videoRef.current.srcObject) {
            const stream = videoRef.current.srcObject as MediaStream;
            stream.getTracks().forEach(track => track.stop());
        }
     }
  }, [needsPhoto, activeTab]);

  const takePicture = () => {
    if (!videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const context = canvas.getContext('2d');
    if (!context) return;
    context.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
    const dataUri = canvas.toDataURL('image/jpeg');
    setPhotoDataUri(dataUri);
  }

  const handleSubmit = () => {
    if (!location) {
        toast({ variant: 'destructive', title: 'Error', description: 'Lokasi tidak ditemukan.' });
        return;
    }
    if (needsPhoto && !photoDataUri) {
        toast({ variant: 'destructive', title: 'Error', description: 'Foto selfie wajib diambil untuk absen masuk/pulang.' });
        return;
    }
    if (needsKeterangan && !keterangan) {
        toast({ variant: 'destructive', title: 'Error', description: 'Keterangan wajib diisi untuk izin/sakit.' });
        return;
    }

    startTransition(async () => {
      const result = await submitPjAttendance({
        pjId: employee.id,
        pjName: employee.name,
        type: attendanceType,
        latitude: location.latitude,
        longitude: location.longitude,
        photoDataUri: photoDataUri || undefined,
        keterangan: keterangan || undefined,
      });

      if (result.success) {
        toast({ title: 'Sukses', description: result.message });
        const newRecord: PjAttendance = {
            id: new Date().toISOString(),
            pjId: employee.id,
            pjName: employee.name,
            timestamp: new Date().toISOString() as any,
            type: attendanceType,
            latitude: location.latitude,
            longitude: location.longitude,
            photoUrl: photoDataUri || undefined,
            keterangan: keterangan || undefined,
        };
        setHistory(prev => [newRecord, ...prev]);
        setPhotoDataUri(null);
        setKeterangan('');
      } else {
        toast({ variant: 'destructive', title: 'Error', description: result.message });
      }
    });
  };

  const handleLogout = async () => {
    startTransition(async () => {
        await logout('employee');
        router.push('/login/pj');
    });
  };

  const getTypeVariant = (type: string) => {
    switch (type) {
        case 'Masuk': return 'default';
        case 'Pulang': return 'secondary';
        case 'Izin': return 'outline';
        case 'Sakit': return 'destructive';
        default: return 'default';
    }
  };

  const NavItem = ({ label, icon, currentTab }: { label: ActiveTab, icon: React.ElementType, currentTab: ActiveTab }) => {
    const Icon = icon;
    return (
      <button onClick={() => setActiveTab(label)} className="flex flex-col items-center justify-center gap-1 w-full h-full p-2 transition-colors duration-200">
        <div className={cn("flex items-center justify-center w-12 h-12 rounded-full transition-colors", activeTab === label ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
          <Icon className="h-6 w-6" />
        </div>
        <span className={cn("text-xs font-medium", activeTab === label ? "text-primary" : "text-muted-foreground")}>{label}</span>
      </button>
    );
  };


  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
       <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-sm p-4 border-b">
         <div className="flex justify-between items-center">
            <div>
              <h1 className="text-lg font-bold text-primary">Portal PJ</h1>
              <p className="text-sm text-muted-foreground">Selamat datang, {employee.name}</p>
            </div>
            <Button variant="outline" size="sm" onClick={handleLogout} disabled={isPending}>
              {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <LogOut className="mr-2 h-4 w-4" />}
              Keluar
            </Button>
          </div>
       </header>

      <main className="flex-1 p-4 pb-24 space-y-6">
        {(permissionError || locationError) && (
            <Alert variant="destructive">
                <AlertTitle>Akses Dibutuhkan</AlertTitle>
                <AlertDescription>{permissionError || locationError}</AlertDescription>
            </Alert>
        )}
        
        {activeTab === 'Absen' && (
            <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Fingerprint /> Formulir Absensi</CardTitle>
                    <CardDescription>Pilih tipe kehadiran dan ikuti instruksi.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                     {needsPhoto && isClient && !photoDataUri && (
                        <video ref={videoRef} className="w-full aspect-video rounded-md bg-muted" autoPlay muted playsInline />
                    )}
                    {needsPhoto && photoDataUri && (
                         <div className="relative w-full aspect-video">
                            <Image src={photoDataUri} alt="Selfie Preview" layout="fill" className="object-cover rounded-md" />
                        </div>
                    )}
                    {!isClient && needsPhoto && (
                      <div className="w-full aspect-video rounded-md bg-muted flex items-center justify-center">
                        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
                      </div>
                    )}
                    <div className="space-y-2">
                      <Label>Tipe Absen</Label>
                      <Select value={attendanceType} onValueChange={(v) => {setAttendanceType(v as any); setPhotoDataUri(null);}}>
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Masuk">Absen Masuk</SelectItem>
                          <SelectItem value="Pulang">Absen Pulang</SelectItem>
                           <SelectItem value="Izin">Izin</SelectItem>
                          <SelectItem value="Sakit">Sakit</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                     {needsPhoto && (
                         <Button variant="outline" className="w-full" onClick={takePicture} disabled={!hasCameraPermission}>
                            <Camera className="mr-2 h-4 w-4" />
                            {photoDataUri ? 'Ambil Ulang Foto' : 'Ambil Foto'}
                        </Button>
                    )}
                     {needsKeterangan && (
                        <div className="space-y-2">
                            <Label htmlFor="keterangan">Keterangan</Label>
                            <Textarea id="keterangan" placeholder="Contoh: Izin urusan keluarga." value={keterangan} onChange={e => setKeterangan(e.target.value)} />
                        </div>
                    )}
                    <div className="text-xs text-muted-foreground flex items-center gap-2">
                        <MapPin className="h-4 w-4" />
                        {location ? `Lokasi: ${location.latitude.toFixed(5)}, ${location.longitude.toFixed(5)}` : 'Mencari lokasi...'}
                    </div>
                    <Button className="w-full" onClick={handleSubmit} disabled={isPending || !!locationError || (needsPhoto && !hasCameraPermission) }>
                        {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                        Kirim Absensi
                    </Button>
                </CardContent>
            </Card>
        )}

        {activeTab === 'Riwayat' && (
            <Card>
                <CardHeader>
                    <CardTitle>Riwayat Absensi</CardTitle>
                    <CardDescription>Daftar absensi yang telah Anda rekam.</CardDescription>
                </CardHeader>
                <CardContent>
                    <ScrollArea className="h-[70vh]">
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Waktu</TableHead>
                                    <TableHead>Tipe</TableHead>
                                    <TableHead>Info</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {history.length > 0 ? (
                                    history.map(rec => (
                                        <TableRow key={rec.id}>
                                            <TableCell>{isClient ? format(new Date(rec.timestamp as any), 'dd MMM, HH:mm') : "..."}</TableCell>
                                            <TableCell>
                                                <Badge variant={getTypeVariant(rec.type)}>
                                                    {rec.type}
                                                </Badge>
                                            </TableCell>
                                            <TableCell className="text-xs">
                                                {rec.photoUrl ? (
                                                    <a href={rec.photoUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">Lihat Foto</a>
                                                ) : (
                                                    rec.keterangan || '-'
                                                )}
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={3} className="h-24 text-center">
                                            Belum ada riwayat absensi.
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </ScrollArea>
                </CardContent>
            </Card>
        )}
      </main>

      <footer className="fixed bottom-0 left-0 right-0 h-20 bg-background border-t shadow-t-lg z-20">
        <div className="grid grid-cols-2 h-full">
           <NavItem label="Absen" icon={Fingerprint} currentTab={activeTab} />
           <NavItem label="Riwayat" icon={History} currentTab={activeTab} />
        </div>
      </footer>
    </div>
  );
}
