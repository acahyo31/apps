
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
import type { Employee } from '@/lib/types';
import { updateEmployee } from '@/actions/employees';
import { useUser } from '@/contexts/user-context';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Input } from '@/components/ui/input';

export default function ShiftManagementClientPage({
  initialEmployees,
}: {
  initialEmployees: Employee[];
}) {
  const [employees, setEmployees] = useState(initialEmployees);
  const [isSaving, startSaving] = useTransition();
  const { toast } = useToast();
  const user = useUser();

  const [searchTerm, setSearchTerm] = useState('');
  const [dirtyShifts, setDirtyShifts] = useState<Record<string, string>>({});

  const filteredEmployees = useMemo(() => {
    return employees.filter((emp) =>
      emp.name.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [employees, searchTerm]);

  const handleShiftChange = (employeeId: string, newShift: string) => {
    setEmployees((prev) =>
      prev.map((emp) => (emp.id === employeeId ? { ...emp, shift: newShift as any } : emp))
    );
    setDirtyShifts((prev) => ({ ...prev, [employeeId]: newShift }));
  };

  const handleSave = async (employeeId: string) => {
    if (!user) return;
    const shift = dirtyShifts[employeeId];
    if (!shift) return;

    startSaving(async () => {
      try {
        await updateEmployee(employeeId, { shift: shift as any }, user.id, user.name, user.role);
        toast({
          title: 'Sukses!',
          description: `Shift untuk karyawan telah diperbarui.`,
        });
        setDirtyShifts((prev) => {
          const newDirty = { ...prev };
          delete newDirty[employeeId];
          return newDirty;
        });
      } catch (error) {
        toast({
          variant: 'destructive',
          title: 'Error',
          description: 'Gagal memperbarui shift.',
        });
      }
    });
  };

  if (!user) {
    return <div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin" /></div>;
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <CardTitle>Kelola Shift Karyawan</CardTitle>
            <CardDescription>
              Ubah jadwal shift untuk karyawan di proyek Anda.
            </CardDescription>
          </div>
          <Input
            placeholder="Cari nama karyawan..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="max-w-sm"
          />
        </div>
      </CardHeader>
      <CardContent>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Nama Karyawan</TableHead>
              <TableHead>Jabatan</TableHead>
              <TableHead className="w-[200px]">Shift</TableHead>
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
                      <span className="font-medium">{emp.name}</span>
                    </div>
                  </TableCell>
                  <TableCell>{emp.positions?.join(', ') || 'N/A'}</TableCell>
                  <TableCell>
                    <Select
                      value={emp.shift || 'Regular'}
                      onValueChange={(value) => handleShiftChange(emp.id, value)}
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
                  <TableCell className="text-right">
                    <Button
                      size="sm"
                      onClick={() => handleSave(emp.id)}
                      disabled={isSaving || !dirtyShifts[emp.id]}
                    >
                      {isSaving && dirtyShifts[emp.id] ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                      Simpan
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={4} className="h-24 text-center">
                  Tidak ada karyawan ditemukan.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </CardContent>
    </Card>
  );
}
