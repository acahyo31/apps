
'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { HseRecord } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { AlertOctagon } from 'lucide-react';
import { subDays } from 'date-fns';

type FilterType = 'all' | '7days' | '30days';

export default function IncidentsRecapCard({ initialIncidents }: { initialIncidents: HseRecord[] }) {
  const [filter, setFilter] = useState<FilterType>('all');

  const filteredAndAggregatedIncidents = useMemo(() => {
    const now = new Date();
    let filtered = initialIncidents;

    if (filter === '7days') {
      const sevenDaysAgo = subDays(now, 7);
      filtered = initialIncidents.filter(r => new Date(r.date) >= sevenDaysAgo);
    } else if (filter === '30days') {
      const thirtyDaysAgo = subDays(now, 30);
      filtered = initialIncidents.filter(r => new Date(r.date) >= thirtyDaysAgo);
    }
    
    const summary = filtered.reduce((acc, record) => {
        const key = `${record.siteLocation}-${record.positionName}`;
        if (!acc[key]) {
            acc[key] = {
                project: record.siteLocation,
                position: record.positionName,
                count: 0
            };
        }
        acc[key].count++;
        return acc;
    }, {} as Record<string, { project: string; position: string | undefined; count: number }>);
    
    return Object.values(summary).sort((a,b) => (a.project || '').localeCompare(b.project || '') || (a.position || '').localeCompare(b.position || ''))

  }, [initialIncidents, filter]);

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                 <CardTitle className="flex items-center gap-2"><AlertOctagon /> Rekap Laporan Insiden</CardTitle>
                 <CardDescription>Ringkasan insiden berdasarkan proyek dan jabatan.</CardDescription>
            </div>
            <div className="flex items-center gap-2 rounded-lg bg-muted p-1">
                <Button variant={filter === 'all' ? 'default' : 'ghost'} size="sm" onClick={() => setFilter('all')} className="h-8">Semua</Button>
                <Button variant={filter === '7days' ? 'default' : 'ghost'} size="sm" onClick={() => setFilter('7days')} className="h-8">7 Hari</Button>
                <Button variant={filter === '30days' ? 'default' : 'ghost'} size="sm" onClick={() => setFilter('30days')} className="h-8">1 Bulan</Button>
            </div>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-72">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Proyek</TableHead>
                <TableHead>Jabatan</TableHead>
                <TableHead className="text-right">Jumlah</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAndAggregatedIncidents.length > 0 ? (
                filteredAndAggregatedIncidents.map((item, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-medium">{item.project}</TableCell>
                    <TableCell>{item.position}</TableCell>
                    <TableCell className="text-right font-bold">{item.count}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={3} className="h-24 text-center">
                    Tidak ada data insiden untuk periode yang dipilih.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}
