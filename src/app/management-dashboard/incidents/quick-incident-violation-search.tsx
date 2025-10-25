
'use client';

import { useState, useTransition } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import type { Employee, ViolationRecord, HseRecord } from '@/lib/types';
import { Search, Loader2, FileText, AlertTriangle, User, FileWarning } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogClose,
} from '@/components/ui/dialog';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Separator } from '@/components/ui/separator';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';


const getViolationStatusVariant = (status: ViolationRecord['status']) => {
  switch (status) {
    case 'SP1': return 'default';
    case 'SP2': return 'secondary';
    case 'SP3': return 'destructive';
    case 'SPPT': return 'outline';
    default: return 'outline';
  }
};


export default function QuickIncidentViolationSearch({
  employees,
  incidents,
  violations,
}: {
  employees: Employee[];
  incidents: HseRecord[];
  violations: ViolationRecord[];
}) {
  const [searchTerm, setSearchTerm] = useState('');
  const [isSearching, startSearch] = useTransition();
  const { toast } = useToast();
  const [searchResult, setSearchResult] = useState<{
    employee: Employee;
    incidents: HseRecord[];
    violations: ViolationRecord[];
  } | null>(null);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  

  const handleSearch = () => {
    if (!searchTerm) {
      toast({ variant: 'destructive', title: 'Error', description: 'Silakan masukkan NIK atau nama karyawan.' });
      return;
    }
    startSearch(() => {
      const foundEmployee = employees.find(e => 
        e.nik === searchTerm || e.name.toLowerCase().includes(searchTerm.toLowerCase())
      );
      if (!foundEmployee) {
        toast({ variant: 'destructive', title: 'Tidak Ditemukan', description: 'Karyawan dengan NIK/nama tersebut tidak ditemukan.' });
        setSearchResult(null);
        return;
      }
      
      const employeeIncidents = incidents
        .filter(i => i.employeeId === foundEmployee.id)
        .sort((a, b) => new Date(b.date as string).getTime() - new Date(a.date as string).getTime());

      const employeeViolations = violations
        .filter(v => v.employeeId === foundEmployee.id)
        .sort((a, b) => new Date(b.date as string).getTime() - new Date(a.date as string).getTime());

      setSearchResult({ employee: foundEmployee, incidents: employeeIncidents, violations: employeeViolations });
      setIsDialogOpen(true);
    });
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Cek Riwayat Karyawan</CardTitle>
          <CardDescription>Cari riwayat insiden dan pelanggaran karyawan berdasarkan NIK atau nama.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex w-full max-w-sm items-center space-x-2">
            <Input
              type="text"
              placeholder="Masukkan NIK atau Nama..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
            <Button onClick={handleSearch} disabled={isSearching}>
              {isSearching ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Search className="mr-2 h-4 w-4" />}
              Cari
            </Button>
          </div>
        </CardContent>
      </Card>
      
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          {searchResult && (
            <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
                <DialogHeader>
                    <DialogTitle>Riwayat Karyawan: {searchResult.employee.name}</DialogTitle>
                </DialogHeader>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 py-4 flex-1 overflow-hidden">
                    <div className="md:col-span-1 space-y-4 border-b md:border-r md:border-b-0 pb-4 md:pb-0 md:pr-6">
                       <div className="flex items-center gap-4">
                            <Avatar className="h-16 w-16 border">
                                <AvatarImage src={searchResult.employee.avatar} alt={searchResult.employee.name} />
                                <AvatarFallback>{searchResult.employee.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                             <div>
                                <p className="font-semibold">{searchResult.employee.name}</p>
                                <p className="text-sm text-muted-foreground">NIK: {searchResult.employee.nik}</p>
                            </div>
                       </div>
                        <div className="text-sm space-y-1">
                            <p><strong>Jabatan:</strong> {searchResult.employee.positions?.join(', ') || 'N/A'}</p>
                            <p><strong>Proyek:</strong> {searchResult.employee.siteLocation || 'N/A'}</p>
                        </div>
                        <Separator />
                    </div>
                    <div className="md:col-span-2 space-y-6 overflow-y-auto pr-2">
                        <Tabs defaultValue="incidents">
                            <TabsList className="grid w-full grid-cols-2">
                                <TabsTrigger value="incidents"><FileWarning className="h-4 w-4 mr-2" />Riwayat Insiden</TabsTrigger>
                                <TabsTrigger value="violations"><AlertTriangle className="h-4 w-4 mr-2" />Riwayat Pelanggaran</TabsTrigger>
                            </TabsList>
                            <TabsContent value="incidents">
                                <Table>
                                    <TableHeader>
                                        <TableRow><TableHead>Tanggal</TableHead><TableHead>Judul Insiden</TableHead></TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {searchResult.incidents.length > 0 ? (
                                            searchResult.incidents.map(i => (
                                                <TableRow key={i.id}><TableCell>{format(new Date(i.date as string), 'PPP')}</TableCell><TableCell>{i.title}</TableCell></TableRow>
                                            ))
                                        ) : (
                                            <TableRow><TableCell colSpan={2} className="h-24 text-center">Tidak ada riwayat insiden.</TableCell></TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </TabsContent>
                            <TabsContent value="violations">
                                <Table>
                                    <TableHeader>
                                        <TableRow><TableHead>Tanggal</TableHead><TableHead>Status</TableHead><TableHead>Deskripsi</TableHead></TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {searchResult.violations.length > 0 ? (
                                            searchResult.violations.map(v => (
                                                <TableRow key={v.id}>
                                                    <TableCell>{format(new Date(v.date as string), 'PPP')}</TableCell>
                                                    <TableCell><Badge variant={getViolationStatusVariant(v.status)}>{v.status}</Badge></TableCell>
                                                    <TableCell>{v.description}</TableCell>
                                                </TableRow>
                                            ))
                                        ) : (
                                            <TableRow><TableCell colSpan={3} className="h-24 text-center">Tidak ada riwayat pelanggaran.</TableCell></TableRow>
                                        )}
                                    </TableBody>
                                </Table>
                            </TabsContent>
                        </Tabs>
                    </div>
                </div>
                <DialogFooter>
                    <DialogClose asChild>
                        <Button variant="outline">Tutup</Button>
                    </DialogClose>
                </DialogFooter>
            </DialogContent>
          )}
      </Dialog>
    </>
  );
}
