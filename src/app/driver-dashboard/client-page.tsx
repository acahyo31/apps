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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useToast } from '@/hooks/use-toast';
import { Camera, MapPin, Send, Loader2, Clock, Fuel, LogOut, ShieldAlert, Navigation, Fingerprint, Wrench, CircleUser } from 'lucide-react';
import type { Employee, DriverAttendance, Vehicle, FuelRequest } from '@/lib/types';
import { submitDriverAttendance, submitP2hReport, submitUnitConditionReport, createFuelRequest, submitDriverRouteLog } from '@/actions/driver';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { format } from 'date-fns';
import { Badge } from '@/components/ui/badge';
import Image from 'next/image';
import { logout } from '@/actions/auth';
import { cn } from '@/lib/utils';
import { ScrollArea } from '@/components/ui/scroll-area';

type ActiveTab = 'Status' | 'Absen' | 'P2H' | 'BBM';

export default function DriverDashboardClient({ employee, initialHistory, vehicles, initialFuelRequests }: { employee: Employee, initialHistory: DriverAttendance[], vehicles: Vehicle[], initialFuelRequests: FuelRequest[] }) {
  const { toast } = useToast();
  const [isPending, startTransition] = useTransition();
  const router = useRouter();

  // Navigation state
  const [activeTab, setActiveTab] = useState<ActiveTab>('Status');

  // Attendance state
  const [attendanceType, setAttendanceType] = useState<'Masuk' | 'Pulang' | 'Izin' | 'Sakit'>('Masuk');
  const [location, setLocation] = useState<{ latitude: number; longitude: number } | null>(null);
  const [locationError, setLocationError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [hasCameraPermission, setHasCameraPermission] = useState(true);
  const [permissionError, setPermissionError] = useState<string | null>(null);
  const [history, setHistory] = useState(initialHistory);
  const [isClient, setIsClient] = useState(false);
  const [photoDataUri, setPhotoDataUri] = useState<string | null>(null);
  const [keterangan, setKeterangan] = useState('');

  // P2H state
  const [p2hUnit, setP2hUnit] = useState('');
  const [p2hPhoto, setP2hPhoto] = useState<string | null>(null);
  const [p2hNotes, setP2hNotes] = useState('');

  // Unit Condition state
  const [conditionUnit, setConditionUnit] = useState('');
  const [conditionNotes, setConditionNotes] = useState('');
  
  // Fuel Request state
  const [fuelVehicleId, setFuelVehicleId] = useState('');
  const [fuelOdometer, setFuelOdometer] = useState('');
  const [fuelLiters, setFuelLiters] = useState('');
  const [fuelType, setFuelType] = useState<'Solar' | 'Dexlite' | 'Pertalite' | 'Pertamax' | ''>('');
  const [odometerPhoto, setOdometerPhoto] = useState<string | null>(null);
  const [fuelRequests, setFuelRequests] = useState(initialFuelRequests);

  // Route status state
  const [routeStatus, setRouteStatus] = useState<'pengantaran' | 'penjemputan' | 'standby'>('standby');
  const [routeNotes, setRouteNotes] = useState('');

  const needsPhoto = attendanceType === 'Masuk' || attendanceType === 'Pulang';
  const needsKeterangan = attendanceType === 'Izin' || attendanceType === 'Sakit';

  useEffect(() => {
    setIsClient(true);
    let isMounted = true;

    const requestCamera = async () => {
        if (needsPhoto) {
            try {
                if (!navigator.mediaDevices) {
                     if(isMounted) setPermissionError('Perangkat media tidak didukung browser ini.');
                     if(isMounted) setHasCameraPermission(false);
                     return;
                }
                const stream = await navigator.mediaDevices.getUserMedia({ video: true });
                if (videoRef.current && isMounted) {
                    videoRef.current.srcObject = stream;
                }
                if(isMounted) setHasCameraPermission(true);
            } catch (error) {
                console.error('Error accessing camera:', error);
                if(isMounted) {
                    setHasCameraPermission(false);
                    setPermissionError('Akses Kamera dibutuhkan. Mohon aktifkan di pengaturan browser Anda.');
                }
            }
        } else {
             // Stop camera stream when not on a tab that needs it
            if (videoRef.current && videoRef.current.srcObject) {
                const stream = videoRef.current.srcObject as MediaStream;
                stream.getTracks().forEach(track => track.stop());
            }
        }
    };
    
    requestCamera();

    return () => {
        isMounted = false;
        if (videoRef.current && videoRef.current.srcObject) {
            const stream = videoRef.current.srcObject as MediaStream;
            stream.getTracks().forEach(track => track.stop());
        }
    }
  }, [activeTab, needsPhoto]);
  
  useEffect(() => {
      let isMounted = true;
      try {
            if (!navigator.geolocation) {
              if(isMounted) setLocationError('Geolocation tidak didukung browser ini.');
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
                      setLocationError(null);
                  }
              },
              (error) => {
                  console.error('Error getting location:', error);
                  if (isMounted) setLocationError('Izin lokasi ditolak. Mohon aktifkan izin lokasi di browser Anda untuk melanjutkan.');
              },
              { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
          );
      } catch(error) {
          console.error('Error getting location:', error);
          if(isMounted) setLocationError('Terjadi kesalahan saat mengakses lokasi.');
      }

      return () => { isMounted = false; }
  }, []);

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

  const handleAttendanceSubmit = () => {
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
      const result = await submitDriverAttendance({
        driverId: employee.id,
        driverName: employee.name,
        type: attendanceType,
        latitude: location.latitude,
        longitude: location.longitude,
        photoDataUri: photoDataUri || undefined,
        keterangan: keterangan || undefined,
      });

      if (result.success) {
        toast({ title: 'Sukses', description: result.message });
        const newRecord: DriverAttendance = {
            id: new Date().toISOString(),
            driverId: employee.id,
            driverName: employee.name,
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
  
    const handleOdometerPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (file) {
            const reader = new FileReader();
            reader.onloadend = () => setOdometerPhoto(reader.result as string);
            reader.readAsDataURL(file);
        }
    };
  
  const handleFuelRequestSubmit = () => {
    if (!fuelVehicleId || !fuelOdometer || !fuelLiters || !fuelType || !odometerPhoto) {
        toast({ variant: 'destructive', title: 'Error', description: 'Semua kolom pengajuan BBM wajib diisi.' });
        return;
    }
    
    startTransition(async () => {
        const result = await createFuelRequest({
            driverId: employee.id,
            driverName: employee.name,
            vehicleId: fuelVehicleId,
            odometer: Number(fuelOdometer),
            odometerPhotoDataUri: odometerPhoto,
            fuelType: fuelType as any,
            liters: Number(fuelLiters),
        });
        
        if (result.success && result.newRequest) {
            toast({ title: 'Sukses', description: 'Pengajuan BBM berhasil dikirim.' });
            setFuelRequests(prev => [result.newRequest!, ...prev]);
            setFuelVehicleId('');
            setFuelOdometer('');
            setFuelLiters('');
            setFuelType('');
            setOdometerPhoto(null);

        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.message });
        }
    });
  };

  const handleP2hPhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setP2hPhoto(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleP2hSubmit = () => {
    if (!p2hUnit || !p2hPhoto) {
        toast({ variant: 'destructive', title: 'Error', description: 'Unit dan Foto wajib diisi.' });
        return;
    }
    startTransition(async () => {
        const result = await submitP2hReport({
            driverId: employee.id,
            driverName: employee.name,
            unitId: p2hUnit,
            photoDataUri: p2hPhoto,
            notes: p2hNotes,
        });

         if (result.success) {
            toast({ title: 'Sukses', description: result.message });
            setP2hUnit('');
            setP2hPhoto(null);
            setP2hNotes('');
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.message });
        }
    });
  };

  const handleConditionSubmit = () => {
      if (!conditionUnit || !conditionNotes) {
        toast({ variant: 'destructive', title: 'Error', description: 'Unit dan Catatan wajib diisi.' });
        return;
    }
     startTransition(async () => {
        const result = await submitUnitConditionReport({
            driverId: employee.id,
            driverName: employee.name,
            unitId: conditionUnit,
            notes: conditionNotes,
        });

         if (result.success) {
            toast({ title: 'Sukses', description: result.message });
            setConditionUnit('');
            setConditionNotes('');
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.message });
        }
    });
  };

  const handleRouteStatusSubmit = () => {
    if (!location) {
        toast({ variant: 'destructive', title: 'Error', description: 'Lokasi tidak ditemukan. Coba lagi.' });
        return;
    }

    startTransition(async () => {
        const result = await submitDriverRouteLog({
            driverId: employee.id,
            driverName: employee.name,
            status: routeStatus,
            latitude: location.latitude,
            longitude: location.longitude,
            notes: routeNotes || undefined,
        });
        
        if (result.success) {
            toast({ title: 'Sukses!', description: result.message });
            setRouteNotes('');
        } else {
            toast({ variant: 'destructive', title: 'Error', description: result.message });
        }
    });
  };
    
  const getStatusVariant = (status: string) => {
    switch (status) {
      case 'Pending': return 'secondary';
      case 'Approved by Purchasing': return 'outline';
      case 'Approved': return 'default';
      case 'Rejected': return 'destructive';
      default: return 'outline';
    }
  };
    
  const handleLogout = async () => {
    startTransition(async () => {
        await logout('employee');
        router.push('/login/driver');
    });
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

  const getTypeVariant = (type: string) => {
    switch (type) {
        case 'Masuk': return 'default';
        case 'Pulang': return 'secondary';
        case 'Izin': return 'outline';
        case 'Sakit': return 'destructive';
        default: return 'default';
    }
  };


  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
       <header className="sticky top-0 z-10 bg-background/80 backdrop-blur-sm p-4 border-b">
         <div className="flex justify-between items-center">
            <div>
              <h1 className="text-lg font-bold text-primary">Portal Driver</h1>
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
                <ShieldAlert className="h-4 w-4" />
                <AlertTitle>Akses Dibutuhkan</AlertTitle>
                <AlertDescription>{permissionError || locationError}</AlertDescription>
            </Alert>
          )}

          {activeTab === 'Status' && (
              <Card>
                <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Navigation /> Status Rute</CardTitle>
                    <CardDescription>Perbarui status Anda saat ini untuk pemantauan.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div className="space-y-2">
                            <Label>Status Saat Ini</Label>
                            <Select value={routeStatus} onValueChange={(v) => setRouteStatus(v as any)}>
                                <SelectTrigger><SelectValue /></SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="pengantaran">Pengantaran</SelectItem>
                                    <SelectItem value="penjemputan">Penjemputan</SelectItem>
                                    <SelectItem value="standby">Standby</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label>Catatan (Opsional)</Label>
                            <Input placeholder="e.g., Menuju lokasi A" value={routeNotes} onChange={e => setRouteNotes(e.target.value)} />
                        </div>
                    </div>
                     <Button className="w-full sm:w-auto" onClick={handleRouteStatusSubmit} disabled={isPending || !!locationError}>
                        {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                        Kirim Status Rute
                    </Button>
                </CardContent>
            </Card>
          )}

          {activeTab === 'Absen' && (
             <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2"><Fingerprint /> Formulir Absensi</CardTitle>
                    <CardDescription>Absen masuk atau pulang kerja dari lokasi Anda.</CardDescription>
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
                    <Button className="w-full" onClick={handleAttendanceSubmit} disabled={isPending || !!locationError || (needsPhoto && !hasCameraPermission) }>
                        {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                        Kirim Absensi
                    </Button>
                  </CardContent>
                </Card>

                 <Card>
                    <CardHeader>
                        <CardTitle>Riwayat Absensi</CardTitle>
                    </CardHeader>
                    <CardContent>
                         <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Waktu</TableHead>
                                    <TableHead>Tipe</TableHead>
                                    <TableHead>Keterangan</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {history.length > 0 ? (
                                    history.slice(0, 5).map(rec => (
                                        <TableRow key={rec.id}>
                                            <TableCell>{isClient ? format(new Date(rec.timestamp as any), 'dd MMM, HH:mm') : "..."}</TableCell>
                                            <TableCell>
                                                <Badge variant={getTypeVariant(rec.type)}>
                                                    {rec.type}
                                                </Badge>
                                            </TableCell>
                                            <TableCell>
                                                {rec.photoUrl ? (
                                                    <a href={rec.photoUrl} target="_blank" rel="noopener noreferrer" className="text-primary hover:underline text-xs">Lihat Foto</a>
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
                    </CardContent>
                </Card>
             </div>
          )}
          
          {activeTab === 'P2H' && (
             <div className="space-y-6">
                <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><Clock /> Laporan P2H</CardTitle>
                        <CardDescription>Lakukan pemeriksaan harian kendaraan sebelum digunakan.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                         <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <Label>Unit Kendaraan</Label>
                                <Select value={p2hUnit} onValueChange={setP2hUnit}>
                                    <SelectTrigger><SelectValue placeholder="Pilih Unit" /></SelectTrigger>
                                    <SelectContent>
                                        {vehicles.map(vehicle => <SelectItem key={vehicle.id} value={vehicle.fleetNumber}>{vehicle.fleetNumber} ({vehicle.category})</SelectItem>)}
                                    </SelectContent>
                                </Select>
                            </div>
                             <div className="space-y-2">
                                <Label>Foto Unit</Label>
                                 <Input type="file" accept="image/*" onChange={handleP2hPhotoChange} />
                            </div>
                        </div>
                        {p2hPhoto && (
                            <div className="relative w-full max-w-sm aspect-video">
                                <Image src={p2hPhoto} alt="P2H Photo Preview" layout="fill" className="object-cover rounded-md" />
                            </div>
                        )}
                         <div className="space-y-2">
                            <Label>Catatan P2H (Opsional)</Label>
                            <Textarea placeholder="Contoh: Ban depan kiri kurang angin." value={p2hNotes} onChange={e => setP2hNotes(e.target.value)} />
                        </div>
                         <Button className="w-full sm:w-auto" onClick={handleP2hSubmit} disabled={isPending}>
                            {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                            Kirim Laporan P2H
                        </Button>
                    </CardContent>
                </Card>

                 <Card>
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2"><Wrench /> Laporan Kondisi Unit</CardTitle>
                        <CardDescription>Laporkan jika ada kerusakan atau masalah pada unit.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                         <div className="space-y-2">
                            <Label>Unit Kendaraan</Label>
                            <Select value={conditionUnit} onValueChange={setConditionUnit}>
                                <SelectTrigger><SelectValue placeholder="Pilih Unit" /></SelectTrigger>
                                <SelectContent>
                                    {vehicles.map(vehicle => <SelectItem key={vehicle.id} value={vehicle.fleetNumber}>{vehicle.fleetNumber} ({vehicle.category})</SelectItem>)}
                                </SelectContent>
                            </Select>
                        </div>
                         <div className="space-y-2">
                            <Label>Catatan Kondisi/Kerusakan</Label>
                            <Textarea placeholder="Jelaskan kondisi atau kerusakan unit secara detail." value={conditionNotes} onChange={e => setConditionNotes(e.target.value)} />
                        </div>
                         <Button className="w-full sm:w-auto" onClick={handleConditionSubmit} disabled={isPending}>
                            {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                            Kirim Laporan Kondisi
                        </Button>
                    </CardContent>
                </Card>
             </div>
          )}

          {activeTab === 'BBM' && (
            <div className="space-y-6">
              <Card>
                  <CardHeader>
                      <CardTitle className="flex items-center gap-2"><Fuel /> Pengajuan BBM</CardTitle>
                      <CardDescription>Isi form untuk mengajukan pengisian bahan bakar.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="space-y-2">
                              <Label>Unit Kendaraan</Label>
                              <Select value={fuelVehicleId} onValueChange={setFuelVehicleId}>
                                  <SelectTrigger><SelectValue placeholder="Pilih Unit" /></SelectTrigger>
                                  <SelectContent>
                                      {vehicles.map(vehicle => <SelectItem key={vehicle.id} value={vehicle.fleetNumber}>{vehicle.fleetNumber} ({vehicle.category})</SelectItem>)}
                                  </SelectContent>
                              </Select>
                          </div>
                          <div className="space-y-2">
                              <Label>Odometer (KM)</Label>
                              <Input type="number" placeholder="e.g. 150234" value={fuelOdometer} onChange={e => setFuelOdometer(e.target.value)} />
                          </div>
                          <div className="space-y-2">
                              <Label>Jenis BBM</Label>
                               <Select value={fuelType} onValueChange={(v) => setFuelType(v as any)}>
                                  <SelectTrigger><SelectValue placeholder="Pilih Jenis BBM" /></SelectTrigger>
                                  <SelectContent>
                                      <SelectItem value="Solar">Solar</SelectItem>
                                      <SelectItem value="Dexlite">Dexlite</SelectItem>
                                      <SelectItem value="Pertalite">Pertalite</SelectItem>
                                      <SelectItem value="Pertamax">Pertamax</SelectItem>
                                  </SelectContent>
                              </Select>
                          </div>
                           <div className="space-y-2">
                              <Label>Jumlah Pengajuan (Liter)</Label>
                              <Input type="number" placeholder="e.g. 50" value={fuelLiters} onChange={e => setFuelLiters(e.target.value)} />
                          </div>
                          <div className="space-y-2 sm:col-span-2">
                              <Label>Foto Odometer</Label>
                              <Input type="file" accept="image/*" onChange={handleOdometerPhotoChange} />
                              {odometerPhoto && (
                                  <div className="mt-2 relative w-32 aspect-video">
                                      <Image src={odometerPhoto} alt="Odometer Preview" layout="fill" className="object-cover rounded-md" />
                                  </div>
                              )}
                          </div>
                      </div>
                       <Button className="w-full sm:w-auto" onClick={handleFuelRequestSubmit} disabled={isPending || !!locationError}>
                          {isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
                          Kirim Pengajuan BBM
                      </Button>
                  </CardContent>
              </Card>
              
               <Card>
                  <CardHeader>
                      <CardTitle>Riwayat Pengajuan BBM</CardTitle>
                  </CardHeader>
                   <CardContent>
                       <Table>
                          <TableHeader>
                              <TableRow>
                                  <TableHead>Tanggal</TableHead>
                                  <TableHead>Unit</TableHead>
                                  <TableHead>Jenis & Jumlah</TableHead>
                                  <TableHead>Status</TableHead>
                              </TableRow>
                          </TableHeader>
                          <TableBody>
                              {fuelRequests.length > 0 ? (
                                  fuelRequests.map(req => (
                                      <TableRow key={req.id}>
                                          <TableCell>{isClient ? format(new Date(req.requestDate as any), 'dd MMM yyyy') : ""}</TableCell>
                                          <TableCell>{req.vehicleId}</TableCell>
                                          <TableCell>{req.fuelType} ({req.liters} L)</TableCell>
                                          <TableCell>
                                              <Badge variant={getStatusVariant(req.status)}>
                                                  {req.status}
                                              </Badge>
                                          </TableCell>
                                      </TableRow>
                                  ))
                              ) : (
                                  <TableRow>
                                      <TableCell colSpan={4} className="h-24 text-center">
                                          Belum ada riwayat pengajuan.
                                      </TableCell>
                                  </TableRow>
                              )}
                          </TableBody>
                      </Table>
                  </CardContent>
              </Card>
            </div>
          )}
      </main>
      
      {/* Bottom Navigation */}
      <footer className="fixed bottom-0 left-0 right-0 h-20 bg-background border-t shadow-t-lg z-20">
        <div className="grid grid-cols-4 h-full">
           <NavItem label="Status" icon={Navigation} currentTab={activeTab} />
           <NavItem label="Absen" icon={Fingerprint} currentTab={activeTab} />
           <NavItem label="P2H" icon={Wrench} currentTab={activeTab} />
           <NavItem label="BBM" icon={Fuel} currentTab={activeTab} />
        </div>
      </footer>
    </div>
  );
}

    
