

'use client';

import { useState, useMemo, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import type { Candidate } from '@/lib/types';
import { format, startOfDay, startOfWeek, startOfMonth, endOfDay, endOfWeek, endOfMonth, isWithinInterval } from 'date-fns';
import { CalendarDays, Users, UserPlus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';

type FilterType = 'today' | 'thisWeek' | 'thisMonth';

const getStatusVariant = (status: Candidate['status']) => {
  switch (status) {
    case 'Menunggu': return 'secondary';
    case 'Interview': return 'default';
    case 'Tes Unit/Alat': return 'default';
    case 'Diterima': return 'default';
    case 'Diproses': return 'outline';
    case 'Ditolak': return 'destructive';
    default: return 'outline';
  }
};

export default function RecruitmentStatsClientPage({ 
    initialCandidates,
}: { 
    initialCandidates: Candidate[];
}) {
  const [filter, setFilter] = useState<FilterType>('today');
  const [recruiterFilter, setRecruiterFilter] = useState<FilterType>('thisMonth');
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const stats = useMemo(() => {
    const now = new Date();
    const todayInterval = { start: startOfDay(now), end: endOfDay(now) };
    const thisWeekInterval = { start: startOfWeek(now, { weekStartsOn: 1 }), end: endOfWeek(now, { weekStartsOn: 1 }) };
    const thisMonthInterval = { start: startOfMonth(now), end: endOfMonth(now) };

    const filterCandidates = (interval: { start: Date; end: Date; }) =>
      initialCandidates.filter(c => isWithinInterval(new Date(c.appliedDate), interval));

    const todayCandidates = filterCandidates(todayInterval);
    const thisWeekCandidates = filterCandidates(thisWeekInterval);
    const thisMonthCandidates = filterCandidates(thisMonthInterval);

    return {
      todayCount: todayCandidates.length,
      thisWeekCount: thisWeekCandidates.length,
      thisMonthCount: thisMonthCandidates.length,
      todayCandidates,
      thisWeekCandidates,
      thisMonthCandidates,
    };
  }, [initialCandidates]);

  const recruiterStats = useMemo(() => {
    const now = new Date();
    let interval;
    switch (recruiterFilter) {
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

    const filtered = initialCandidates.filter(c => isWithinInterval(new Date(c.appliedDate), interval));

    const statsMap = filtered.reduce((acc, candidate) => {
      const recruiterName = candidate.recruiterName || 'Unknown';
      if (!acc[recruiterName]) {
        acc[recruiterName] = { name: recruiterName, count: 0 };
      }
      acc[recruiterName].count++;
      return acc;
    }, {} as Record<string, { name: string; count: number }>);
    
    return Object.values(statsMap).sort((a, b) => b.count - a.count);

  }, [initialCandidates, recruiterFilter]);

  const displayedCandidates = useMemo(() => {
    switch (filter) {
      case 'today': return stats.todayCandidates;
      case 'thisWeek': return stats.thisWeekCandidates;
      case 'thisMonth': return stats.thisMonthCandidates;
      default: return [];
    }
  }, [filter, stats]);

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Kandidat Hari Ini</CardTitle>
            <CalendarDays className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.todayCount}</div>
            <p className="text-xs text-muted-foreground">Total kandidat baru yang masuk hari ini.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Kandidat Minggu Ini</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.thisWeekCount}</div>
            <p className="text-xs text-muted-foreground">Total kandidat baru minggu ini.</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Kandidat Bulan Ini</CardTitle>
            <UserPlus className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.thisMonthCount}</div>
            <p className="text-xs text-muted-foreground">Total kandidat baru bulan ini.</p>
          </CardContent>
        </Card>
      </div>

       <Card>
        <CardHeader>
            <div className="flex justify-between items-start">
                <div>
                    <CardTitle>Progres Perekrut</CardTitle>
                    <CardDescription>Total kandidat yang diinput oleh masing-masing perekrut.</CardDescription>
                </div>
                 <div className="flex items-center gap-1 rounded-lg bg-muted p-1">
                    <Button variant={recruiterFilter === 'today' ? 'default' : 'ghost'} size="sm" onClick={() => setRecruiterFilter('today')} className="h-7 px-2 text-xs">Hari Ini</Button>
                    <Button variant={recruiterFilter === 'week' ? 'default' : 'ghost'} size="sm" onClick={() => setRecruiterFilter('week')} className="h-7 px-2 text-xs">Minggu Ini</Button>
                    <Button variant={recruiterFilter === 'month' ? 'default' : 'ghost'} size="sm" onClick={() => setRecruiterFilter('month')} className="h-7 px-2 text-xs">Bulan Ini</Button>
                </div>
            </div>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-40">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nama Perekrut</TableHead>
                  <TableHead className="text-right">Total Input</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recruiterStats.length > 0 ? (
                  recruiterStats.map(recruiter => (
                    <TableRow key={recruiter.name}>
                      <TableCell className="font-medium">{recruiter.name}</TableCell>
                      <TableCell className="text-right">{recruiter.count}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={2} className="h-24 text-center">
                      Belum ada data kandidat untuk periode ini.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </ScrollArea>
        </CardContent>
      </Card>
      
      <Card>
        <CardHeader>
            <div className="flex justify-between items-start">
                <div>
                    <CardTitle>Daftar Kandidat Baru</CardTitle>
                    <CardDescription>Menampilkan kandidat yang masuk sesuai periode yang dipilih.</CardDescription>
                </div>
                <div className="flex items-center gap-2 rounded-lg bg-muted p-1">
                    <Button variant={filter === 'today' ? 'default' : 'ghost'} size="sm" onClick={() => setFilter('today')}>Hari Ini</Button>
                    <Button variant={filter === 'thisWeek' ? 'default' : 'ghost'} size="sm" onClick={() => setFilter('thisWeek')}>Minggu Ini</Button>
                    <Button variant={filter === 'thisMonth' ? 'default' : 'ghost'} size="sm" onClick={() => setFilter('thisMonth')}>Bulan Ini</Button>
                </div>
            </div>
        </CardHeader>
        <CardContent>
            <ScrollArea className="h-[60vh]">
                <Table>
                    <TableHeader>
                        <TableRow>
                            <TableHead>Tanggal Input</TableHead>
                            <TableHead>Nama Kandidat</TableHead>
                            <TableHead>Posisi Dilamar</TableHead>
                            <TableHead>Lokasi</TableHead>
                            <TableHead>Diinput Oleh</TableHead>
                            <TableHead>Status</TableHead>
                        </TableRow>
                    </TableHeader>
                    <TableBody>
                        {displayedCandidates.length > 0 ? (
                            displayedCandidates.map(candidate => (
                                <TableRow key={candidate.id}>
                                    <TableCell>{isClient ? format(new Date(candidate.appliedDate), 'PPP, HH:mm') : ''}</TableCell>
                                    <TableCell className="font-medium">{candidate.name}</TableCell>
                                    <TableCell>{candidate.positionApplied}</TableCell>
                                    <TableCell><Badge variant="outline">{candidate.siteLocation}</Badge></TableCell>
                                    <TableCell>{candidate.recruiterName}</TableCell>
                                    <TableCell><Badge variant={getStatusVariant(candidate.status)}>{candidate.status}</Badge></TableCell>
                                </TableRow>
                            ))
                        ) : (
                            <TableRow>
                                <TableCell colSpan={6} className="h-24 text-center">
                                    Tidak ada kandidat baru untuk periode yang dipilih.
                                </TableCell>
                            </TableRow>
                        )}
                    </TableBody>
                </Table>
            </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
