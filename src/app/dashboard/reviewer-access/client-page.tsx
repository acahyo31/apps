

'use client';

import { useState, useMemo, useTransition, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { useToast } from '@/hooks/use-toast';
import { updateUser } from '@/actions/users';
import type { Employee, Position, User, Site, ReviewScope } from '@/lib/types';
import { Check, ChevronsUpDown, Loader2, Save, Users, Briefcase, PlusCircle, Trash2, UserCog, User as UserIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useUser } from '@/contexts/user-context';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

type Team = {
  leader: User & Partial<Employee>;
  members: Employee[];
}

export default function ReviewerAccessClientPage({
  allEmployees,
  allPositions,
  teams: initialTeamsData,
  leaders,
  allSites,
}: {
  allEmployees: Employee[],
  allPositions: Position[],
  teams: Team[],
  leaders: User[],
  allSites: Site[],
}) {
  const [teams, setTeams] = useState<Team[]>(initialTeamsData);
  const [selectedLeader, setSelectedLeader] = useState<User | null>(null);
  const [isSaving, startSaving] = useTransition();
  const { toast } = useToast();
  const currentUser = useUser();
  const router = useRouter();
  const formRef = useRef<HTMLDivElement>(null);
  const [openEmployeePopover, setOpenEmployeePopover] = useState(false);

  // Form state
  const [selectedProjects, setSelectedProjects] = useState<string[]>([]);
  const [selectedPositions, setSelectedPositions] = useState<string[]>([]);
  const [selectedIndividualEmployees, setSelectedIndividualEmployees] = useState<string[]>([]);
  
  const [projectToAdd, setProjectToAdd] = useState('');
  const [positionToAdd, setPositionToAdd] = useState('');
  const [employeeToAdd, setEmployeeToAdd] = useState('');

  useEffect(() => {
    if (selectedLeader) {
      const scope = selectedLeader.reviewScope;
      setSelectedProjects(scope?.projects || []);
      setSelectedPositions(scope?.positions || []);
      setSelectedIndividualEmployees(scope?.employees || []);
    } else {
      setSelectedProjects([]);
      setSelectedPositions([]);
      setSelectedIndividualEmployees([]);
    }
  }, [selectedLeader]);
  
  const handleSaveScope = () => {
    if (!selectedLeader) {
      toast({ variant: "destructive", title: "Error", description: "Pilih seorang penilai terlebih dahulu." });
      return;
    }

    startSaving(async () => {
      const reviewScope: ReviewScope = {
        projects: selectedProjects,
        positions: selectedPositions,
        employees: selectedIndividualEmployees,
      };

      try {
        await updateUser(selectedLeader.id, { reviewScope });
        toast({ title: 'Sukses!', description: `Cakupan penilaian untuk ${selectedLeader.name} telah disimpan.` });
        router.refresh();
      } catch (error) {
        toast({ variant: 'destructive', title: 'Error', description: 'Gagal menyimpan cakupan penilaian.' });
      }
    });
  };

  if (!currentUser) return <div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin"/></div>
  
  const canManageTeams = currentUser.role === 'Administrator' || currentUser.role === 'HR';
  
  const globalReviewers = leaders.filter(l => l.reviewerRole === 'Direksi' || l.reviewerRole === 'HR');

  const addToList = (list: string[], setList: React.Dispatch<React.SetStateAction<string[]>>, item: string) => {
    if (item && !list.includes(item)) {
      setList([...list, item]);
    }
  };

  const removeFromList = (list: string[], setList: React.Dispatch<React.SetStateAction<string[]>>, item: string) => {
    setList(list.filter(i => i !== item));
  };


  return (
    <div className="space-y-6">
      {canManageTeams && (
        <Card ref={formRef}>
          <CardHeader>
            <CardTitle>Atur Cakupan Penilaian</CardTitle>
            <CardDescription>
              Tentukan karyawan mana yang akan dinilai oleh seorang Penilai (Manager/Team Leader) berdasarkan proyek, posisi, atau perorangan.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
                <Label className="font-semibold">1. Pilih Penilai</Label>
                <Popover>
                    <PopoverTrigger asChild>
                        <Button variant="outline" role="combobox" className="w-full md:w-[300px] justify-between">
                            {selectedLeader ? `${selectedLeader.name} (${selectedLeader.reviewerRole})` : "Pilih Penilai..."}
                            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                        </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-[400px] p-0">
                        <Command>
                            <CommandInput placeholder="Cari nama..." />
                            <CommandList>
                                <CommandEmpty>Tidak ada penilai ditemukan.</CommandEmpty>
                                <CommandGroup>
                                    {leaders.filter(l => l.reviewerRole === 'Team Leader').map((leader) => (
                                        <CommandItem
                                            key={leader.id}
                                            value={`${leader.name} ${leader.reviewerRole}`}
                                            onSelect={() => setSelectedLeader(leader)}
                                        >
                                            <Check className={cn("mr-2 h-4 w-4", selectedLeader?.id === leader.id ? "opacity-100" : "opacity-0")} />
                                            {leader.name} - <span className="text-muted-foreground ml-2">{leader.reviewerRole}</span>
                                        </CommandItem>
                                    ))}
                                </CommandGroup>
                            </CommandList>
                        </Command>
                    </PopoverContent>
                </Popover>
            </div>

            {selectedLeader && (
              <div className="p-4 border rounded-lg space-y-6">
                <p className="text-sm font-semibold">2. Tentukan Cakupan Penilaian untuk {selectedLeader.name}</p>
                
                {/* Projects */}
                <div className="space-y-2">
                  <Label>Berdasarkan Proyek</Label>
                  <div className="flex items-center gap-2">
                    <Select value={projectToAdd} onValueChange={setProjectToAdd}>
                      <SelectTrigger><SelectValue placeholder="Pilih proyek..." /></SelectTrigger>
                      <SelectContent>
                        {allSites.filter(s => !selectedProjects.includes(s.id)).map(site => <SelectItem key={site.id} value={site.id}>{site.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                    <Button type="button" size="sm" onClick={() => { addToList(selectedProjects, setSelectedProjects, projectToAdd); setProjectToAdd(''); }} disabled={!projectToAdd}><PlusCircle className="mr-2 h-4 w-4"/>Tambah</Button>
                  </div>
                  <div className="flex flex-wrap gap-2 p-2 border rounded-md min-h-[40px]">
                    {selectedProjects.map(id => (
                      <Badge key={id} variant="secondary" className="flex items-center gap-2">
                        {allSites.find(s => s.id === id)?.name}
                        <button type="button" onClick={() => removeFromList(selectedProjects, setSelectedProjects, id)} className="ml-1 rounded-full hover:bg-destructive/20 p-0.5">
                          <Trash2 className="h-3 w-3 text-destructive"/>
                        </button>
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Positions */}
                <div className="space-y-2">
                  <Label>Berdasarkan Posisi</Label>
                  <div className="flex items-center gap-2">
                    <Select value={positionToAdd} onValueChange={setPositionToAdd}>
                      <SelectTrigger><SelectValue placeholder="Pilih posisi..." /></SelectTrigger>
                      <SelectContent>
                        {allPositions.filter(p => !selectedPositions.includes(p.name)).map(pos => <SelectItem key={pos.id} value={pos.name}>{pos.name}</SelectItem>)}
                      </SelectContent>
                    </Select>
                     <Button type="button" size="sm" onClick={() => { addToList(selectedPositions, setSelectedPositions, positionToAdd); setPositionToAdd(''); }} disabled={!positionToAdd}><PlusCircle className="mr-2 h-4 w-4"/>Tambah</Button>
                  </div>
                  <div className="flex flex-wrap gap-2 p-2 border rounded-md min-h-[40px]">
                     {selectedPositions.map(name => (
                      <Badge key={name} variant="secondary" className="flex items-center gap-2">
                        {name}
                        <button type="button" onClick={() => removeFromList(selectedPositions, setSelectedPositions, name)} className="ml-1 rounded-full hover:bg-destructive/20 p-0.5">
                          <Trash2 className="h-3 w-3 text-destructive"/>
                        </button>
                      </Badge>
                    ))}
                  </div>
                </div>

                {/* Individual Employees */}
                <div className="space-y-2">
                  <Label>Berdasarkan Karyawan Individual (Pengecualian/Tambahan)</Label>
                  <div className="flex items-center gap-2">
                    <Popover open={openEmployeePopover} onOpenChange={setOpenEmployeePopover}>
                        <PopoverTrigger asChild>
                            <Button variant="outline" role="combobox" className="w-[300px] justify-between">
                                {employeeToAdd
                                    ? allEmployees.find((e) => e.id === employeeToAdd)?.name
                                    : "Cari & pilih karyawan..."}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[300px] p-0">
                            <Command>
                                <CommandInput placeholder="Cari nama karyawan..." />
                                <CommandList>
                                    <CommandEmpty>Karyawan tidak ditemukan.</CommandEmpty>
                                    <CommandGroup>
                                        {allEmployees
                                            .filter(e => !selectedIndividualEmployees.includes(e.id))
                                            .map((emp) => (
                                                <CommandItem
                                                    key={emp.id}
                                                    value={emp.name}
                                                    onSelect={() => {
                                                        setEmployeeToAdd(emp.id);
                                                        setOpenEmployeePopover(false);
                                                    }}
                                                >
                                                    <Check className={cn("mr-2 h-4 w-4", employeeToAdd === emp.id ? "opacity-100" : "opacity-0")} />
                                                    {emp.name}
                                                </CommandItem>
                                            ))}
                                    </CommandGroup>
                                </CommandList>
                            </Command>
                        </PopoverContent>
                    </Popover>
                    <Button type="button" size="sm" onClick={() => { addToList(selectedIndividualEmployees, setSelectedIndividualEmployees, employeeToAdd); setEmployeeToAdd(''); }} disabled={!employeeToAdd}><PlusCircle className="mr-2 h-4 w-4"/>Tambah</Button>
                  </div>
                  <div className="flex flex-wrap gap-2 p-2 border rounded-md min-h-[40px]">
                     {selectedIndividualEmployees.map(id => (
                      <Badge key={id} variant="secondary" className="flex items-center gap-2">
                        {allEmployees.find(e => e.id === id)?.name}
                        <button type="button" onClick={() => removeFromList(selectedIndividualEmployees, setSelectedIndividualEmployees, id)} className="ml-1 rounded-full hover:bg-destructive/20 p-0.5">
                          <Trash2 className="h-3 w-3 text-destructive"/>
                        </button>
                      </Badge>
                    ))}
                  </div>
                </div>

                <div className="flex justify-end pt-4">
                  <Button onClick={handleSaveScope} disabled={isSaving}>
                      {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Simpan Cakupan
                  </Button>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Struktur Tim Penilaian Saat Ini</CardTitle>
          <CardDescription>Daftar semua penilai dan karyawan yang mereka nilai.</CardDescription>
        </CardHeader>
        <CardContent>
          <Accordion type="single" collapsible className="w-full">
             <AccordionItem value="global">
                <AccordionTrigger className="hover:no-underline"><h4 className="font-semibold text-base flex items-center gap-2"><UserCog/> Penilai Global (HR & Direksi)</h4></AccordionTrigger>
                <AccordionContent>
                    <p className="text-sm text-muted-foreground mb-4">Pengguna ini dapat menilai semua karyawan aktif di semua proyek.</p>
                     <ul className="space-y-4">
                        {globalReviewers.map(reviewer => (
                            <li key={reviewer.id} className="flex items-center gap-4 p-3 border rounded-md">
                                <Avatar className="h-10 w-10">
                                    <AvatarImage src={reviewer.avatar} alt={reviewer.name} />
                                    <AvatarFallback>{reviewer.name?.charAt(0)}</AvatarFallback>
                                </Avatar>
                                <div>
                                    <p className="font-semibold">{reviewer.name}</p>
                                    <Badge variant="outline">{reviewer.reviewerRole}</Badge>
                                </div>
                            </li>
                        ))}
                    </ul>
                </AccordionContent>
            </AccordionItem>
            {teams.map((team) => (
              <AccordionItem value={team.leader.id} key={team.leader.id}>
                  <AccordionTrigger className="hover:no-underline">
                      <div className="flex items-center gap-3">
                      <Avatar className="h-9 w-9">
                          <AvatarImage src={team.leader.avatar} alt={team.leader.name} />
                          <AvatarFallback>{team.leader.name?.charAt(0)}</AvatarFallback>
                      </Avatar>
                      <div>
                          <div className="font-semibold">{team.leader.name} <span className="text-sm font-normal text-muted-foreground">({team.leader.reviewerRole})</span></div>
                          <div className="text-sm text-muted-foreground">
                          {team.members.length} anggota tim
                          </div>
                      </div>
                      </div>
                  </AccordionTrigger>
                <AccordionContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Nama Anggota</TableHead>
                        <TableHead>Jabatan</TableHead>
                        <TableHead>Proyek</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {team.members.map((member) => (
                        <TableRow key={member.id}>
                          <TableCell>{member.name}</TableCell>
                          <TableCell>{member.positions?.join(', ')}</TableCell>
                          <TableCell>{member.siteLocation}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </AccordionContent>
              </AccordionItem>
            ))}
            {teams.length === 0 && globalReviewers.length === 0 && (
                <div className="text-center text-muted-foreground p-8">Belum ada struktur tim yang diatur.</div>
            )}
          </Accordion>
        </CardContent>
      </Card>

    </div>
  );
}
