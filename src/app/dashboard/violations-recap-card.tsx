
'use client';

import { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { ScrollArea } from '@/components/ui/scroll-area';
import type { ViolationRecord } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { AlertOctagon } from 'lucide-react';
import { subDays } from 'date-fns';

type FilterType = 'all' | '7days' | '30days';

const getViolationStatusVariant = (status: ViolationRecord['status']): 'default' | 'secondary' | 'destructive' | 'outline' => {
  switch (status) {
    case 'SP1': return 'default';
    case 'SP2': return 'secondary';
    case 'SP3': return 'destructive';
    case 'SPPT': return 'outline';
    default: return 'outline';
  }
};

export default function ViolationsRecapCard({ initialViolations }: { initialViolations: ViolationRecord[] }) {
  const [filter, setFilter] = useState<FilterType>('all');

  const filteredAndAggregatedViolations = useMemo(() => {
    const now = new Date();
    let filtered = initialViolations;

    if (filter === '7days') {
      const sevenDaysAgo = subDays(now, 7);
      filtered = initialViolations.filter(r => new Date(r.date) >= sevenDaysAgo);
    } else if (filter === '30days') {
      const thirtyDaysAgo = subDays(now, 30);
      filtered = initialViolations.filter(r => new Date(r.date) >= thirtyDaysAgo);
    }
    
    const summary = filtered.reduce((acc, record) => {
      const key = `${record.siteLocation}-${record.employeePosition}-${record.status}`;
      if (!acc[key]) {
        acc[key] = {
          project: record.siteLocation,
          position: record.employeePosition,
          status: record.status,
          count: 0
        };
      }
      acc[key].count++;
      return acc;
    }, {} as Record<string, { project: string; position: string; status: ViolationRecord['status']; count: number }>);
    
    return Object.values(summary).sort((a,b) => (a.project || '').localeCompare(b.project || '') || (a.position || '').localeCompare(b.position || ''))

  }, [initialViolations, filter]);

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
            <div>
                 <CardTitle className="flex items-center gap-2"><AlertOctagon /> Rekap Pelanggaran</CardTitle>
                 <CardDescription>Ringkasan pelanggaran berdasarkan proyek, jabatan, dan status.</CardDescription>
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
                <TableHead>Status Peringatan</TableHead>
                <TableHead className="text-right">Jumlah</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAndAggregatedViolations.length > 0 ? (
                filteredAndAggregatedViolations.map((item, index) => (
                  <TableRow key={index}>
                    <TableCell className="font-medium">{item.project}</TableCell>
                    <TableCell>{item.position}</TableCell>
                    <TableCell>
                        <Badge variant={getViolationStatusVariant(item.status)}>{item.status}</Badge>
                    </TableCell>
                    <TableCell className="text-right font-bold">{item.count}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center">
                    Tidak ada data pelanggaran untuk periode yang dipilih.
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
