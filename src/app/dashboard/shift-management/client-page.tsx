

'use client';

import { useState, useMemo, useTransition } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Loader2, Save } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import type { EmployeeWithPosition, Site, Position } from '@/lib/types';
import { updateEmployee } from '@/actions/employees';
import { useUser } from '@/contexts/user-context';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import EmployeeProfileClientPage from '@/app/dashboard/employees/[id]/client-page';


export default function ShiftManagementClientPage({
  initialEmployees,
  sites,
  positions,
}: {
  initialEmployees: EmployeeWithPosition[];
  sites: Site[];
  positions: Position[];
}) {
  const [employees, setEmployees] = useState(initialEmployees);
  const [isSaving, startSaving] = useTransition();
  const { toast } = useToast();
  const user = useUser();

  const [searchTerm, setSearchTerm] = useState('');
  const [siteFilter, setSiteFilter] = useState('all');
  const [positionFilter, setPositionFilter] = useState('all');
  
  // State to track unsaved changes
  const [dirtyFields, setDirtyFields] = useState<Record<string, Partial<Pick<Employee, 'shift' | 'vehicleUnitNumber'>>>>({});
  
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeWithPosition | null>(null);

  const positionsForFilter = useMemo(() => {
    if (siteFilter === 'all') return [];
    const site = sites.find(s => s.id === siteFilter);
    if (!site) return [];
    return positions.filter(p => !p.projectName || p.projectName === site.name);
  }, [positions, siteFilter, sites]);


  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) => {
      const site = sites.find(s => s.id === siteFilter);
      const matchesSearch = emp.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesSite = siteFilter === 'all' || emp.siteLocation === site?.name;
      const matchesPosition = positionFilter === 'all' || emp.positions?.includes(positionFilter);
      return matchesSearch && matchesSite && matchesPosition;
    });
  }, [employees, searchTerm, siteFilter, positionFilter, sites]);

  const handleValueChange = (employeeId: string, field: 'shift' | 'vehicleUnitNumber', value: string) => {
    setEmployees((prev) =>
      prev.map((emp) => (emp.id === employeeId ? { ...emp, [field]: value } : emp))
    );
    setDirtyFields((prev) => ({
      ...prev,
      [employeeId]: {
        ...prev[employeeId],
        [field]: value,
      },
    }));
  };

  const handleSave = async (employeeId: string) => {
    if (!user) return;
    const changes = dirtyFields[employeeId];
    if (!changes) return;

    startSaving(async () => {
      try {
        await updateEmployee(employeeId, changes, user.id, user.name, user.role);
        toast({
          title: 'Sukses!',
          description: `Data karyawan telah diperbarui.`,
        });
        setDirtyFields((prev) => {
          const newDirty = { ...prev };
          delete newDirty[employeeId];
          return newDirty;
        });
      } catch (error) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Gagal memperbarui data karyawan.',
        });
      }
    });
  };
  
  const handleViewDetails = (employee: EmployeeWithPosition) => {
    setSelectedEmployee(employee);
    setIsDetailOpen(true);
  };

  if (!user) {
    return <div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <CardTitle>Kelola Shift & Unit Kendaraan</CardTitle>
              <CardDescription>
                Ubah jadwal shift dan nomor unit kendaraan untuk karyawan di proyek Anda.
              </CardDescription>
            </div>
            <div className="flex flex-col md:flex-row gap-2">
              <Input
                placeholder="Cari nama karyawan..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="max-w-sm"
              />
              <Select value={siteFilter} onValueChange={(value) => { setSiteFilter(value); setPositionFilter('all'); }}>
                <SelectTrigger className="w-full md:w-[200px]">
                  <SelectValue placeholder="Filter Proyek" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Proyek</SelectItem>
                  {sites.map(site => <SelectItem key={site.id} value={site.id}>{site.name}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={positionFilter} onValueChange={setPositionFilter} disabled={siteFilter === 'all'}>
                <SelectTrigger className="w-full md:w-[200px]">
                  <SelectValue placeholder={siteFilter === 'all' ? "Pilih Proyek Dulu" : "Semua Jabatan"} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Semua Jabatan</SelectItem>
                  {positionsForFilter.map(pos => <SelectItem key={pos.id} value={pos.name}>{pos.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama Karyawan</TableHead>
                <TableHead>Jabatan</TableHead>
                <TableHead className="w-[200px]">Shift</TableHead>
                <TableHead className="w-[200px]">No. Unit Kendaraan</TableHead>
                <TableHead className="w-[120px] text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredEmployees.length > 0 ? (
                filteredEmployees.map((emp) => (
                  <TableRow key={emp.id}>
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <Avatar className="h-9 w-9">
                          <AvatarImage src={emp.avatar} alt={emp.name} />
                          <AvatarFallback>{emp.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <Button
                          variant="link"
                          className="font-medium p-0 h-auto"
                          onClick={() => handleViewDetails(emp)}
                        >
                          {emp.name}
                        </Button>
                      </div>
                    </TableCell>
                    <TableCell>{emp.positions?.join(', ') || 'N/A'}</TableCell>
                    <TableCell>
                      <Select
                        value={emp.shift || 'Regular'}
                        onValueChange={(value) => handleValueChange(emp.id, 'shift', value)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Regular">Regular</SelectItem>
                          <SelectItem value="Shift A">Shift A</SelectItem>
                          <SelectItem value="Shift B">Shift B</SelectItem>
                        </SelectContent>
                      </Select>
                    </TableCell>
                     <TableCell>
                      <Input
                        value={emp.vehicleUnitNumber || ''}
                        onChange={(e) => handleValueChange(emp.id, 'vehicleUnitNumber', e.target.value)}
                        placeholder="e.g., DT-01"
                      />
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        onClick={() => handleSave(emp.id)}
                        disabled={isSaving || !dirtyFields[emp.id]}
                      >
                        {isSaving && dirtyFields[emp.id] ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                        Simpan
                      </Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="h-24 text-center">
                    Tidak ada karyawan ditemukan.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
      <Dialog open={isDetailOpen} onOpenChange={setIsDetailOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>Detail Karyawan</DialogTitle>
          </DialogHeader>
          <div className="flex-1 overflow-y-auto pr-6">
            {selectedEmployee && (
              <EmployeeProfileClientPage employee={selectedEmployee} isDialogView={true} />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}
