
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
import { updateTeamStructure } from '@/actions/users';
import type { Employee, Position } from '@/lib/types';
import { Check, ChevronsUpDown, Loader2, Save, Users, Briefcase } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';


export default function ReviewerAccessClientPage({
  allEmployees,
  allPositions,
}: {
  allEmployees: Employee[],
  allPositions: Position[],
}) {
  const [teamLeader, setTeamLeader] = useState<Employee | null>(null);
  const [selectedPosition, setSelectedPosition] = useState('');
  const [isSaving, startSaving] = useTransition();
  const { toast } = useToast();

  const teamMembers = useMemo(() => {
    if (!selectedPosition) return [];
    return allEmployees.filter(e => e.positions?.includes(selectedPosition));
  }, [allEmployees, selectedPosition]);


  const handleSave = () => {
    if (!teamLeader || !selectedPosition) {
        toast({ variant: 'destructive', title: 'Error', description: 'Harap pilih Team Leader dan Jabatan.' });
        return;
    }

    startSaving(async () => {
      try {
        await updateTeamStructure(teamLeader.id, selectedPosition);
        toast({ title: 'Sukses!', description: `Struktur tim untuk ${selectedPosition} telah diperbarui.` });
        // Optionally reset state
        setTeamLeader(null);
        setSelectedPosition('');
      } catch (error) {
        toast({ variant: 'destructive', title: 'Error', description: 'Gagal menyimpan perubahan struktur tim.' });
      }
    });
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Atur Struktur Tim & Penilaian</CardTitle>
        <CardDescription>
          Tentukan Team Leader dan anggota timnya berdasarkan jabatan. Karyawan akan dinilai oleh atasan yang diatur di sini.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 border rounded-lg">
            <div className="space-y-2">
                <Label className="flex items-center gap-2 font-semibold">
                    <Users className="h-5 w-5" /> Pilih Team Leader
                </Label>
                <Popover>
                    <PopoverTrigger asChild>
                        <Button variant="outline" role="combobox" className="w-full justify-between">
                            {teamLeader ? teamLeader.name : "Pilih Team Leader..."}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[400px] p-0">
                        <Command>
                            <CommandInput placeholder="Cari nama atau NIK..." />
                            <CommandList>
                                <CommandEmpty>Tidak ada karyawan ditemukan.</CommandEmpty>
                                <CommandGroup>
                                    {allEmployees.map((employee) => (
                                        <CommandItem
                                            key={employee.id}
                                            value={`${employee.name} ${employee.nik}`}
                                            onSelect={() => setTeamLeader(employee)}
                                        >
                                            <Check className={cn("mr-2 h-4 w-4", teamLeader?.id === employee.id ? "opacity-100" : "opacity-0")} />
                                            {employee.name}
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            </CommandList>
                        </Command>
                    </PopoverContent>
                </Popover>
            </div>
            <div className="space-y-2">
                <Label className="flex items-center gap-2 font-semibold">
                    <Briefcase className="h-5 w-5" /> Pilih Jabatan Anggota Tim
                </Label>
                <Select value={selectedPosition} onValueChange={setSelectedPosition}>
                    <SelectTrigger>
                        <SelectValue placeholder="Pilih jabatan..." />
                    </SelectTrigger>
                    <SelectContent>
                        {allPositions.map(pos => <SelectItem key={pos.id} value={pos.name}>{pos.name}</SelectItem>)}
                    </SelectContent>
                </Select>
            </div>
        </div>
        
        {teamMembers.length > 0 && (
            <Card>
                <CardHeader>
                    <CardTitle>Pratinjau Anggota Tim</CardTitle>
                    <CardDescription>
                        Berikut adalah daftar karyawan dengan jabatan <span className="font-bold">{selectedPosition}</span> yang akan melapor ke <span className="font-bold">{teamLeader?.name || '...'}</span>.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <ScrollArea className="h-48">
                        <ul className="space-y-3">
                            {teamMembers.map(member => (
                                <li key={member.id} className="flex items-center gap-3">
                                     <Avatar className="h-8 w-8">
                                        <AvatarImage src={member.avatar} alt={member.name} />
                                        <AvatarFallback>{member.name.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                    <div>
                                        <p className="font-medium text-sm">{member.name}</p>
                                        <p className="text-xs text-muted-foreground">{member.siteLocation}</p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    </ScrollArea>
                </CardContent>
            </Card>
        )}
        
        <div className="flex justify-end pt-4">
            <Button onClick={handleSave} disabled={isSaving || !teamLeader || !selectedPosition}>
                {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Simpan Struktur Tim
            </Button>
        </div>

      </CardContent>
    </Card>
  );
}
