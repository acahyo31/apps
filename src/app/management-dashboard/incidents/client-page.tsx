
'use client';

import { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import type { HseRecord, ViolationRecord, Employee } from '@/lib/types';
import { format, startOfDay, startOfWeek, startOfMonth, endOfDay, endOfWeek, endOfMonth, isWithinInterval, subDays } from 'date-fns';
import { ScrollArea } from '@/components/ui/scroll-area';
import { AlertTriangle, FileWarning, DollarSign } from 'lucide-react';
import QuickIncidentViolationSearch from './quick-incident-violation-search';
import { Button } from '@/components/ui/button';

const formatCurrency = (amount: number | undefined | null) => {
  if (amount === undefined || amount === null) return 'N/A';
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
  }).format(amount);
};

const getViolationStatusVariant = (status: ViolationRecord['status']): 'default' | 'secondary' | 'destructive' | 'outline' => {
  switch (status) {
    case 'SP1': return 'default';
    case 'SP2': return 'secondary';
    case 'SP3': return 'destructive';
    case 'SPPT': return 'outline';
    default: return 'outline';
  }
};

type FineFilterType = 'today' | 'week' | 'month';

export default function IncidentsViolationsClientPage({
  initialIncidents,
  initialViolations,
  allEmployees,
}: {
  initialIncidents: HseRecord[];
  initialViolations: ViolationRecord[];
  allEmployees: Employee[];
}) {
  const [isClient, setIsClient] = useState(false);
  const [fineFilter, setFineFilter] = useState<FineFilterType>('month');

  useEffect(() => { setIsClient(true) }, []);
  
  const totalIncidentFine = useMemo(() => {
    const now = new Date();
    let interval;
    switch (fineFilter) {
      case 'today':
        interval = { start: startOfDay(now), end: endOfDay(now) };
        break;
      case 'week':
        interval = { start: startOfWeek(now, { weekStartsOn: 1 }), end: endOfWeek(now, { weekStartsOn: 1 }) };
        break;
      case 'month':
      default:
        interval = { start: startOfMonth(now), end: endOfMonth(now) };
        break;
    }
    return initialIncidents
      .filter(i => i.hasFine && i.fineAmount && isWithinInterval(new Date(i.date), interval))
      .reduce((sum, i) => sum + (i.fineAmount || 0), 0);
  }, [initialIncidents, fineFilter]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Insiden</CardTitle>
            <FileWarning className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{initialIncidents.length}</div>
            <p className="text-xs text-muted-foreground">Jumlah insiden K3 yang tercatat.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Pelanggaran</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{initialViolations.length}</div>
            <p className="text-xs text-muted-foreground">Jumlah surat peringatan yang dikeluarkan.</p>
          </CardContent>
        </Card>
        <Card>
            <CardHeader className="pb-2">
                <div className="flex justify-between items-start">
                    <div>
                        <CardTitle className="text-sm font-medium">Total Biaya Insiden</CardTitle>
                        <CardDescription className="text-xs">Berdasarkan denda insiden.</CardDescription>
                    </div>
                    <div className="flex items-center gap-1 rounded-lg bg-muted p-1">
                        <Button variant={fineFilter === 'today' ? 'default' : 'ghost'} size="sm" onClick={() => setFineFilter('today')} className="h-7 px-2 text-xs">Hari Ini</Button>
                        <Button variant={fineFilter === 'week' ? 'default' : 'ghost'} size="sm" onClick={() => setFineFilter('week')} className="h-7 px-2 text-xs">Minggu</Button>
                        <Button variant={fineFilter === 'month' ? 'default' : 'ghost'} size="sm" onClick={() => setFineFilter('month')} className="h-7 px-2 text-xs">Bulan</Button>
                    </div>
                </div>
            </CardHeader>
            <CardContent>
                <div className="text-2xl font-bold">{formatCurrency(totalIncidentFine)}</div>
                 <p className="text-xs text-muted-foreground">
                    Total untuk periode <span className="font-semibold">{fineFilter === 'today' ? 'hari ini' : fineFilter === 'week' ? 'minggu ini' : 'bulan ini'}.</span>
                </p>
            </CardContent>
        </Card>
      </div>

      <QuickIncidentViolationSearch 
        employees={allEmployees} 
        incidents={initialIncidents} 
        violations={initialViolations} 
      />

      <Tabs defaultValue="incidents">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="incidents">Insiden HSE</TabsTrigger>
          <TabsTrigger value="violations">Pelanggaran (SP)</TabsTrigger>
        </TabsList>
        <TabsContent value="incidents">
          <Card>
            <CardHeader>
              <CardTitle>Daftar Insiden HSE</CardTitle>
              <CardDescription>Menampilkan semua laporan insiden terkait Kesehatan, Keselamatan, dan Lingkungan Kerja.</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[60vh]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tanggal</TableHead>
                      <TableHead>Judul</TableHead>
                      <TableHead>Karyawan</TableHead>
                      <TableHead>Proyek</TableHead>
                      <TableHead>Denda</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {initialIncidents.map(record => (
                      <TableRow key={record.id}>
                        <TableCell>{isClient ? format(new Date(record.date as string), 'PPP') : ''}</TableCell>
                        <TableCell className="font-medium">{record.title}</TableCell>
                        <TableCell>{record.employeeName}</TableCell>
                        <TableCell>{record.siteLocation}</TableCell>
                        <TableCell>
                          {record.hasFine && record.fineAmount ? (
                            <Badge variant="destructive">{formatCurrency(record.fineAmount)}</Badge>
                          ) : '-'}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="violations">
          <Card>
            <CardHeader>
              <CardTitle>Daftar Pelanggaran (SP)</CardTitle>
              <CardDescription>Menampilkan semua surat peringatan yang telah diterbitkan untuk karyawan.</CardDescription>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[60vh]">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Tanggal</TableHead>
                      <TableHead>Karyawan</TableHead>
                      <TableHead>Proyek</TableHead>
                      <TableHead>Status SP</TableHead>
                      <TableHead>Deskripsi</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {initialViolations.map(record => (
                      <TableRow key={record.id}>
                        <TableCell>{isClient ? format(new Date(record.date as string), 'PPP') : ''}</TableCell>
                        <TableCell className="font-medium">{record.employeeName}</TableCell>
                        <TableCell>{record.siteLocation}</TableCell>
                        <TableCell><Badge variant={getViolationStatusVariant(record.status)}>{record.status}</Badge></TableCell>
                        <TableCell className="max-w-xs truncate">{record.description}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </ScrollArea>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
