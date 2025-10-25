

'use client';

import { useState, useMemo, useTransition, useRef } from 'react';
import { useRouter } from 'next/navigation';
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
import { updateTeamStructure, removeTeamStructure } from '@/actions/users';
import type { Employee, Position, User, Site } from '@/lib/types';
import { Check, ChevronsUpDown, Loader2, Save, Users, Briefcase, PlusCircle, Trash2, Pencil, Crown, Shield } from 'lucide-react';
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
  const [teamLeader, setTeamLeader] = useState<User | null>(null);
  const [selectedPositions, setSelectedPositions] = useState<string[]>([]);
  const [positionToAdd, setPositionToAdd] = useState('');
  const [isSaving, startSaving] = useTransition();
  const { toast } = useToast();
  const currentUser = useUser();
  const router = useRouter();
  const formRef = useRef<HTMLDivElement>(null);
  const [projectFilterForTeam, setProjectFilterForTeam] = useState('');


  const teamMembers = useMemo(() => {
    if (selectedPositions.length === 0) return [];
    return allEmployees.filter(e => 
      selectedPositions.some(pos => e.positions?.includes(pos)) &&
      (projectFilterForTeam === '' || e.siteLocation === allSites.find(s => s.id === projectFilterForTeam)?.name)
    );
  }, [allEmployees, selectedPositions, projectFilterForTeam, allSites]);
  
  const filteredPositions = useMemo(() => {
    if (!projectFilterForTeam) return [];
    const selectedSite = allSites.find(s => s.id === projectFilterForTeam);
    if (!selectedSite) return [];
    return allPositions.filter(p => !p.projectName || p.projectName === selectedSite.name);
  }, [allPositions, projectFilterForTeam, allSites]);

  const addPosition = () => {
    if (positionToAdd && !selectedPositions.includes(positionToAdd)) {
        setSelectedPositions([...selectedPositions, positionToAdd]);
        setPositionToAdd('');
    }
  };

  const removePosition = (positionName: string) => {
      setSelectedPositions(selectedPositions.filter(p => p !== positionName));
  };
  
  const handleEditTeam = (team: Team) => {
    setTeamLeader(team.leader);
    const memberPositions = new Set(team.members.flatMap(m => m.positions || []));
    setSelectedPositions(Array.from(memberPositions));
    
    // Find project based on member's siteLocation
    const memberSiteName = team.members[0]?.siteLocation;
    const site = allSites.find(s => s.name === memberSiteName);
    setProjectFilterForTeam(site?.id || '');

    formRef.current?.scrollIntoView({ behavior: 'smooth' });
  };


  const handleSave = () => {
    if (!teamLeader || selectedPositions.length === 0) {
        toast({ variant: 'destructive', title: 'Error', description: 'Harap pilih Atasan dan minimal satu Jabatan.' });
        return;
    }

    startSaving(async () => {
      try {
        await updateTeamStructure(teamLeader.id, selectedPositions);
        toast({ title: 'Sukses!', description: `Struktur tim telah diperbarui.` });
        setTeamLeader(null);
        setSelectedPositions([]);
        setProjectFilterForTeam('');
        router.refresh();
      } catch (error) {
        toast({ variant: 'destructive', title: 'Error', description: 'Gagal menyimpan perubahan struktur tim.' });
      }
    });
  };

  const handleDeleteTeam = (leaderId: string) => {
    startSaving(async () => {
        try {
            await removeTeamStructure(leaderId);
            setTeams(prev => prev.filter(team => team.leader.id !== leaderId));
            toast({ title: 'Sukses!', description: 'Struktur tim telah dihapus.'});
        } catch (error) {
             toast({ variant: 'destructive', title: 'Error', description: 'Gagal menghapus struktur tim.' });
        }
    })
  }

  if (!currentUser) return <div className="flex justify-center items-center h-64"><Loader2 className="h-8 w-8 animate-spin"/></div>
  
  const canManageTeams = currentUser.role === 'Administrator' || currentUser.role === 'HR';
  
  const globalReviewers = leaders.filter(l => l.reviewerRole === 'Direksi' || l.reviewerRole === 'HR');


  return (
    <div className="space-y-6">
      {canManageTeams && (
        <Card ref={formRef}>
          <CardHeader>
            <CardTitle>Atur Struktur Tim & Penilaian</CardTitle>
            <CardDescription>
              Tentukan Atasan (Manager/Team Leader) dan anggota timnya berdasarkan jabatan. Karyawan akan dinilai oleh atasan yang diatur di sini.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 p-6 border rounded-lg">
                <div className="space-y-2">
                    <Label className="flex items-center gap-2 font-semibold">
                        <Users className="h-5 w-5" /> Pilih Atasan
                    </Label>
                    <Popover>
                        <PopoverTrigger asChild>
                            <Button variant="outline" role="combobox" className="w-full justify-between">
                                {teamLeader ? `${teamLeader.name} (${teamLeader.reviewerRole})` : "Pilih Atasan..."}
                                <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-[400px] p-0">
                            <Command>
                                <CommandInput placeholder="Cari nama..." />
                                <CommandList>
                                    <CommandEmpty>Tidak ada atasan ditemukan.</CommandEmpty>
                                    <CommandGroup>
                                        {leaders.filter(l => l.reviewerRole === 'Team Leader').map((leader) => (
                                            <CommandItem
                                                key={leader.id}
                                                value={`${leader.name} ${leader.reviewerRole}`}
                                                onSelect={() => setTeamLeader(leader)}
                                            >
                                                <Check className={cn("mr-2 h-4 w-4", teamLeader?.id === leader.id ? "opacity-100" : "opacity-0")} />
                                                {leader.name} - <span className="text-muted-foreground ml-2">{leader.reviewerRole}</span>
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
                   <div className="space-y-2">
                    <Label htmlFor="projectFilter" className="text-xs">Lokasi Proyek</Label>
                      <Select value={projectFilterForTeam} onValueChange={setProjectFilterForTeam}>
                          <SelectTrigger><SelectValue placeholder="Pilih proyek..." /></SelectTrigger>
                          <SelectContent>
                              {allSites.map(s => <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>)}
                          </SelectContent>
                      </Select>
                  </div>
                  <div className="flex items-center gap-2">
                    <Select value={positionToAdd} onValueChange={setPositionToAdd} disabled={!projectFilterForTeam}>
                        <SelectTrigger>
                            <SelectValue placeholder="Pilih jabatan..." />
                        </SelectTrigger>
                        <SelectContent>
                            {filteredPositions.map(pos => <SelectItem key={pos.id} value={pos.name}>{pos.name}</SelectItem>)}
                        </SelectContent>
                    </Select>
                    <Button type="button" variant="outline" onClick={addPosition} disabled={!positionToAdd}>
                      <PlusCircle className="h-4 w-4" />
                    </Button>
                  </div>
                   <div className="flex flex-wrap gap-2 p-2 border rounded-md min-h-[40px]">
                      {selectedPositions.length > 0 ? (
                          selectedPositions.map((pos) => (
                          <Badge key={pos} variant="secondary" className="flex items-center gap-2">
                              {pos}
                              <button type="button" onClick={() => removePosition(pos)} className="ml-1 rounded-full hover:bg-destructive/20 p-0.5">
                                  <Trash2 className="h-3 w-3 text-destructive" />
                              </button>
                          </Badge>
                      ))
                      ) : (
                          <p className="text-sm text-muted-foreground">Belum ada jabatan dipilih.</p>
                      )}
                  </div>
              </div>
            </div>
            
            {teamMembers.length > 0 && (
                <Card>
                    <CardHeader>
                        <CardTitle>Pratinjau Anggota Tim</CardTitle>
                        <CardDescription>
                            Berikut adalah daftar karyawan dengan jabatan yang dipilih, yang akan melapor ke <span className="font-bold">{teamLeader?.name || '...'}</span>.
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
                <Button onClick={handleSave} disabled={isSaving || !teamLeader || selectedPositions.length === 0}>
                    {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Simpan Struktur Tim
                </Button>
            </div>
          </CardContent>
        </Card>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Struktur Tim Saat Ini</CardTitle>
            <CardDescription>Daftar semua tim (Atasan & Anggota) yang telah diatur.</CardDescription>
          </CardHeader>
          <CardContent>
            <Accordion type="single" collapsible className="w-full">
              {teams.length > 0 ? (
                teams.map((team) => (
                  <AccordionItem value={team.leader.id} key={team.leader.id}>
                      <div className="flex items-center border-b">
                          <AccordionTrigger className="flex-1 py-3 hover:no-underline">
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
                          {canManageTeams && (
                              <div className="flex items-center pr-4">
                                 <Button variant="ghost" size="icon" className="mr-2 h-8 w-8" onClick={() => handleEditTeam(team)}>
                                      <Pencil className="h-4 w-4" />
                                  </Button>
                                  <AlertDialog>
                                      <AlertDialogTrigger asChild>
                                          <Button variant="ghost" size="icon" className="text-destructive hover:bg-destructive/10 hover:text-destructive h-8 w-8">
                                              <Trash2 className="h-4 w-4" />
                                          </Button>
                                      </AlertDialogTrigger>
                                      <AlertDialogContent>
                                          <AlertDialogHeader>
                                              <AlertDialogTitle>Hapus Tim Ini?</AlertDialogTitle>
                                              <AlertDialogDescription>
                                                  Aksi ini akan menghapus {team.leader.name} sebagai atasan untuk {team.members.length} anggotanya. Ini tidak bisa dibatalkan.
                                              </AlertDialogDescription>
                                          </AlertDialogHeader>
                                          <AlertDialogFooter>
                                              <AlertDialogCancel>Batal</AlertDialogCancel>
                                              <AlertDialogAction onClick={() => handleDeleteTeam(team.leader.id)} disabled={isSaving}>
                                                  {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />} Hapus
                                              </AlertDialogAction>
                                          </AlertDialogFooter>
                                      </AlertDialogContent>
                                  </AlertDialog>
                              </div>
                          )}
                      </div>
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
                ))
              ) : (
                <div className="text-center text-muted-foreground p-8">
                  Belum ada struktur tim yang diatur.
                </div>
              )}
            </Accordion>
          </CardContent>
        </Card>

        <Card>
            <CardHeader>
                <CardTitle>Penilai Global</CardTitle>
                <CardDescription>Pengguna dengan peran Direksi atau HR dapat menilai semua karyawan.</CardDescription>
            </CardHeader>
            <CardContent>
                <ul className="space-y-4">
                    {globalReviewers.map(reviewer => (
                        <li key={reviewer.id} className="flex items-center gap-4 p-3 border rounded-md">
                            <Avatar className="h-10 w-10">
                                <AvatarImage src={reviewer.avatar} alt={reviewer.name} />
                                <AvatarFallback>{reviewer.name?.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <div>
                                <p className="font-semibold">{reviewer.name}</p>
                                <Badge variant="outline">
                                    {reviewer.reviewerRole === 'Direksi' ? <Crown className="h-3 w-3 mr-1"/> : <Shield className="h-3 w-3 mr-1"/>}
                                    {reviewer.reviewerRole}
                                </Badge>
                            </div>
                        </li>
                    ))}
                    {globalReviewers.length === 0 && <p className="text-sm text-muted-foreground text-center">Tidak ada penilai global yang diatur.</p>}
                </ul>
            </CardContent>
        </Card>
      </div>
    </div>
  );
}
