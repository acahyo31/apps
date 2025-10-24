
'use client';

import { useState, useMemo, useEffect } from 'react';
import { format } from 'date-fns';
import { DateRange } from 'react-day-picker';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { CalendarIcon, Download } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { ActivityLog } from '@/lib/types';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import * as XLSX from 'xlsx';
import { useToast } from '@/hooks/use-toast';
import { ScrollArea } from '@/components/ui/scroll-area';

export default function ActivityLogClientPage({ initialLogs }: { initialLogs: ActivityLog[] }) {
  const [logs, setLogs] = useState(initialLogs);
  const [userFilter, setUserFilter] = useState('');
  const [dateRange, setDateRange] = useState<DateRange | undefined>();
  const [isClient, setIsClient] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    setIsClient(true);
  }, []);

  const filteredLogs = useMemo(() => {
    return logs.filter(log => {
      const logDate = new Date(log.timestamp as any);
      const matchesUser = userFilter === '' || log.userName.toLowerCase().includes(userFilter.toLowerCase());
      
      const fromDate = dateRange?.from ? new Date(dateRange.from.setHours(0, 0, 0, 0)) : null;
      const toDate = dateRange?.to ? new Date(dateRange.to.setHours(23, 59, 59, 999)) : fromDate;

      const matchesDate = !dateRange || 
        (logDate >= (fromDate || new Date(0)) && logDate <= (toDate || new Date()));

      return matchesUser && matchesDate;
    });
  }, [logs, userFilter, dateRange]);

  const handleExport = () => {
    const dataToExport = filteredLogs.map(log => ({
      'Tanggal': format(new Date(log.timestamp as any), 'yyyy-MM-dd HH:mm:ss'),
      'Pengguna': log.userName,
      'Peran': log.userRole,
      'Aksi': log.action,
      'Deskripsi': log.description,
    }));

    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Log Aktivitas');

    worksheet['!cols'] = [
      { wch: 20 }, // Tanggal
      { wch: 20 }, // Pengguna
      { wch: 15 }, // Peran
      { wch: 20 }, // Aksi
      { wch: 50 }, // Deskripsi
    ];

    XLSX.writeFile(workbook, 'rekap_aktivitas_pengguna.xlsx');
    toast({ title: 'Sukses!', description: 'Data log aktivitas telah diekspor ke file Excel.' });
  };


  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <CardTitle>Log Aktivitas Pengguna</CardTitle>
            <CardDescription>Pantau dan ekspor semua aktivitas yang tercatat di dalam sistem.</CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Input
              placeholder="Filter nama pengguna..."
              value={userFilter}
              onChange={(e) => setUserFilter(e.target.value)}
              className="w-full md:w-[200px]"
            />
            <Popover>
              <PopoverTrigger asChild>
                <Button
                  id="date"
                  variant={"outline"}
                  className={cn("w-full md:w-[300px] justify-start text-left font-normal", !dateRange && "text-muted-foreground")}
                >
                  <CalendarIcon className="mr-2 h-4 w-4" />
                  {dateRange?.from ? (
                    dateRange.to ? (
                      <>
                        {format(dateRange.from, "LLL dd, y")} - {format(dateRange.to, "LLL dd, y")}
                      </>
                    ) : (
                      format(dateRange.from, "LLL dd, y")
                    )
                  ) : (
                    <span>Pilih rentang tanggal</span>
                  )}
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-0" align="start">
                <Calendar
                  initialFocus
                  mode="range"
                  defaultMonth={dateRange?.from}
                  selected={dateRange}
                  onSelect={setDateRange}
                  numberOfMonths={2}
                />
              </PopoverContent>
            </Popover>
            <Button onClick={handleExport} disabled={filteredLogs.length === 0}>
              <Download className="mr-2 h-4 w-4" />
              Ekspor
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[70vh]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Waktu</TableHead>
                <TableHead>Pengguna</TableHead>
                <TableHead>Aksi</TableHead>
                <TableHead>Deskripsi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredLogs.length > 0 ? (
                filteredLogs.map(log => (
                  <TableRow key={log.id}>
                    <TableCell className="text-xs">{isClient ? format(new Date(log.timestamp as any), 'dd MMM yyyy, HH:mm:ss') : 'Loading...'}</TableCell>
                    <TableCell>
                        <div className="font-medium">{log.userName}</div>
                        <div className="text-xs text-muted-foreground">{log.userRole}</div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">{log.action}</Badge>
                    </TableCell>
                    <TableCell className="text-sm">{log.description}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="h-24 text-center">
                    Tidak ada catatan aktivitas ditemukan untuk filter yang dipilih.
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
