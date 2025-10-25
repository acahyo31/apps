
'use client';

import { useState, useMemo } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { useToast } from '@/hooks/use-toast';
import { updateEmployee } from '@/actions/employees';
import type { Employee, User } from '@/lib/types';
import { Check, ChevronsUpDown, Loader2, Save } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useTransition } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useRouter } from 'next/navigation';
import { Label } from '@/components/ui/label';

export default function ReviewerAccessClientPage({
  allEmployees,
  currentUser,
}: {
  allEmployees: Employee[],
  currentUser: User,
}) {
  const [employees, setEmployees] = useState(allEmployees);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [reportsTo, setReportsTo] = useState<string | undefined>(undefined);
  const [isSaving, startSaving] = useTransition();
  const { toast } = useToast();
  const router = useRouter();

  const handleSelectEmployee = (employee: Employee) => {
    setSelectedEmployee(employee);
    setReportsTo(employee.reportsTo);
  };
  
  const handleSave = () => {
    if (!selectedEmployee) return;
    if (!currentUser) {
        toast({ variant: 'destructive', title: 'Error', description: 'Sesi pengguna tidak ditemukan.' });
        return;
    }

    startSaving(async () => {
      try {
        await updateEmployee(selectedEmployee.id, { reportsTo }, currentUser.id, currentUser.name, currentUser.role);
        toast({ title: 'Sukses!', description: `Struktur pelaporan untuk ${selectedEmployee.name} telah diperbarui.` });
        
        // Optimistically update local state
        setEmployees(prev => 
            prev.map(emp => 
                emp.id === selectedEmployee.id ? { ...emp, reportsTo } : emp
            )
        );
        setSelectedEmployee(prev => prev ? { ...prev, reportsTo } : null);

      } catch (error) {
        toast({ variant: 'destructive', title: 'Error', description: 'Gagal menyimpan perubahan.' });
      }
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Atur Atasan & Struktur Tim</CardTitle>
        <CardDescription>
          Pilih karyawan untuk mengatur siapa atasan langsung (Team Leader/Manager) mereka. Ini akan menentukan alur penilaian kinerja.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
            <Label>Pilih Karyawan</Label>
            <Popover>
                <PopoverTrigger asChild>
                    <Button variant="outline" role="combobox" className="w-full justify-between">
                        {selectedEmployee
                            ? selectedEmployee.name
                            : "Pilih karyawan..."}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[400px] p-0">
                    <Command>
                        <CommandInput placeholder="Cari nama atau NIK..." />
                        <CommandList>
                            <CommandEmpty>Tidak ada karyawan ditemukan.</CommandEmpty>
                            <CommandGroup>
                                {employees.map((employee) => (
                                    <CommandItem
                                        key={employee.id}
                                        value={`${employee.name} ${employee.nik}`}
                                        onSelect={() => handleSelectEmployee(employee)}
                                    >
                                        <Check className={cn("mr-2 h-4 w-4", selectedEmployee?.id === employee.id ? "opacity-100" : "opacity-0")} />
                                        <div className="flex items-center gap-2">
                                            <Avatar className="h-6 w-6">
                                                <AvatarImage src={employee.avatar} alt={employee.name} />
                                                <AvatarFallback>{employee.name.charAt(0)}</AvatarFallback>
                                            </Avatar>
                                            <div className="flex flex-col">
                                                <span>{employee.name}</span>
                                                <span className="text-xs text-muted-foreground">{employee.position}</span>
                                            </div>
                                        </div>
                                    </CommandItem>
                                ))}
                            </CommandGroup>
                        </CommandList>
                    </Command>
                </PopoverContent>
            </Popover>
        </div>
        
        {selectedEmployee && (
            <Card className="p-6 bg-muted/50">
                <div className="space-y-4">
                     <h3 className="font-semibold text-lg">Atur Atasan untuk {selectedEmployee.name}</h3>
                     <div className="space-y-2">
                        <Label>Atasan Langsung (Team Leader/Manager)</Label>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button variant="outline" role="combobox" className="w-full justify-between">
                                    {reportsTo
                                        ? employees.find((e) => e.id === reportsTo)?.name
                                        : "Pilih atasan..."}
                                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-[400px] p-0">
                                <Command>
                                    <CommandInput placeholder="Cari nama atau NIK atasan..." />
                                    <CommandList>
                                        <CommandEmpty>Tidak ada atasan ditemukan.</CommandEmpty>
                                        <CommandGroup>
                                            <CommandItem onSelect={() => setReportsTo(undefined)}>
                                                 <Check className={cn("mr-2 h-4 w-4", !reportsTo ? "opacity-100" : "opacity-0")} />
                                                 Tidak ada
                                            </CommandItem>
                                            {employees
                                                .filter((e) => e.id !== selectedEmployee.id)
                                                .map((e) => (
                                                    <CommandItem
                                                        key={e.id}
                                                        value={`${e.name} ${e.nik}`}
                                                        onSelect={() => setReportsTo(e.id)}
                                                    >
                                                        <Check className={cn("mr-2 h-4 w-4", reportsTo === e.id ? "opacity-100" : "opacity-0")} />
                                                        {e.name}
                                                    </CommandItem>
                                                ))}
                                        </CommandGroup>
                                    </CommandList>
                                </Command>
                            </PopoverContent>
                        </Popover>
                     </div>
                     <div className="flex justify-end">
                        <Button onClick={handleSave} disabled={isSaving}>
                            {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                            Simpan Perubahan
                        </Button>
                     </div>
                </div>
            </Card>
        )}

      </CardContent>
    </Card>
  );
}
