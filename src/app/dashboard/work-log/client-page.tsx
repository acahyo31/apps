

'use client';

import { useState, useTransition, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { format } from 'date-fns';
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
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogClose,
} from "@/components/ui/dialog"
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
} from "@/components/ui/alert-dialog"
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar as CalendarIcon, PlusCircle, Loader2, Pencil, Trash2, Eye } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { WorkLog, User, WorkLogCategory } from '@/lib/types';
import { createWorkLog, updateWorkLog, deleteWorkLog } from '@/actions/work-logs';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

type LogEntry = {
    id: number;
    time: string;
    title: string;
    description: string;
    category: WorkLogCategory;
};

type GroupedLog = {
    key: string;
    userId: string;
    userName: string;
    date: string;
    logs: WorkLog[];
    count: number;
};

const getPriorityVariant = (category?: WorkLogCategory) => {
    switch (category) {
        case 'High Priority':
            return 'bg-yellow-400/20 text-yellow-700';
        case 'Urgent Priority':
            return 'bg-red-400/20 text-red-700';
        case 'Low Priority':
        default:
            return 'bg-green-400/20 text-green-700';
    }
};


export default function WorkLogClientPage({
  initialLogs,
  currentUser,
  usersForFilter,
}: {
  initialLogs: WorkLog[];
  currentUser: User;
  usersForFilter: { id: string, name: string }[];
}) {
  const [logs, setLogs] = useState(initialLogs);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingLog, setEditingLog] = useState<WorkLog | null>(null);
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState<GroupedLog | null>(null);
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  const router = useRouter();

  // State for filtering
  const [userFilter, setUserFilter] = useState('all');
  const [date, setDate] = useState<Date | undefined>(new Date());
  
  // State for new log form
  const [logEntries, setLogEntries] = useState<LogEntry[]>([]);

  const groupedLogs = useMemo(() => {
    const filtered = logs.filter(log => {
      const logDate = new Date(log.date as string);
      const selectedDate = date ? new Date(date) : null;
      const matchesDate = !selectedDate || (
        logDate.getDate() === selectedDate.getDate() &&
        logDate.getMonth() === selectedDate.getMonth() &&
        logDate.getFullYear() === selectedDate.getFullYear()
      );
      const matchesUser = userFilter === 'all' || log.userId === userFilter;
      return matchesDate && matchesUser;
    });

    const groups: Record<string, GroupedLog> = {};

    filtered.forEach(log => {
        const dateKey = format(new Date(log.date as string), 'yyyy-MM-dd');
        const groupKey = `${log.userId}-${dateKey}`;
        if (!groups[groupKey]) {
            groups[groupKey] = {
                key: groupKey,
                userId: log.userId,
                userName: log.userName,
                date: dateKey,
                logs: [],
                count: 0,
            };
        }
        groups[groupKey].logs.push(log);
        groups[groupKey].count++;
    });

    // Sort logs within each group by time
    Object.values(groups).forEach(group => {
      group.logs.sort((a, b) => new Date(a.date as string).getTime() - new Date(b.date as string).getTime());
    });
    
    return Object.values(groups).sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [logs, userFilter, date]);

  const handleOpenDialog = (log: WorkLog | null = null) => {
    setEditingLog(log);
    if (log) {
        const logDate = new Date(log.date as string);
        setLogEntries([{ 
            id: log.id as any, 
            title: log.title, 
            description: log.description,
            time: format(logDate, 'HH:mm'),
            category: log.category || 'Low Priority'
        }]);
    } else {
        setLogEntries([{ 
            id: Date.now(), 
            title: '', 
            description: '',
            time: format(new Date(), 'HH:mm'),
            category: 'Low Priority'
        }]);
    }
    setIsDialogOpen(true);
  };
  
  const handleViewDetails = (group: GroupedLog) => {
    setSelectedGroup(group);
    setIsDetailDialogOpen(true);
  };

  const handleEntryChange = (id: number, field: 'title' | 'description' | 'time' | 'category', value: string) => {
    setLogEntries(prev => prev.map(entry => entry.id === id ? { ...entry, [field]: value } : entry));
  };
  
  const addLogEntry = () => {
    setLogEntries(prev => [...prev, { 
        id: Date.now(), 
        title: '', 
        description: '',
        time: format(new Date(), 'HH:mm'),
        category: 'Low Priority'
    }]);
  };

  const removeLogEntry = (id: number) => {
    setLogEntries(prev => prev.filter(entry => entry.id !== id));
  };


  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (editingLog) { // Handle single log edit
      const entry = logEntries[0];
      const [hours, minutes] = entry.time.split(':').map(Number);
      const combinedDate = new Date(editingLog.date);
      if (!isNaN(hours) && !isNaN(minutes)) {
          combinedDate.setHours(hours, minutes);
      }
      
      if (!entry.title || !entry.description) {
        toast({ variant: 'destructive', title: 'Error', description: 'Semua kolom wajib diisi.' });
        return;
      }
      startTransition(async () => {
        try {
            await updateWorkLog(editingLog.id, { 
                title: entry.title, 
                description: entry.description, 
                date: combinedDate,
                category: entry.category,
            });
            toast({ title: 'Sukses!', description: 'Catatan berhasil diperbarui.' });
            setIsDialogOpen(false);
            router.refresh();
        } catch (error) {
            toast({ variant: 'destructive', title: 'Error', description: 'Gagal memperbarui catatan.' });
        }
      });
    } else { // Handle multiple new logs creation
        const validEntries = logEntries.filter(entry => entry.title.trim() && entry.description.trim());
        if (validEntries.length === 0) {
            toast({ variant: 'destructive', title: 'Error', description: 'Isi setidaknya satu catatan dengan lengkap.' });
            return;
        }

        startTransition(async () => {
            try {
                for (const entry of validEntries) {
                    const today = new Date();
                    const [hours, minutes] = entry.time.split(':').map(Number);
                    if (!isNaN(hours) && !isNaN(minutes)) {
                        today.setHours(hours, minutes, 0, 0);
                    }
                    await createWorkLog({
                        userId: currentUser.id,
                        userName: currentUser.name,
                        userRole: currentUser.role,
                        date: today,
                        title: entry.title,
                        description: entry.description,
                        category: entry.category,
                    });
                }
                toast({ title: 'Sukses!', description: `${validEntries.length} catatan baru berhasil disimpan.` });
                setIsDialogOpen(false);
                router.refresh();
            } catch (error) {
                toast({ variant: 'destructive', title: 'Error', description: 'Gagal menyimpan beberapa catatan.' });
            }
        });
    }
  };
  
  const handleDelete = (id: string) => {
    startTransition(async () => {
      try {
        await deleteWorkLog(id);
        toast({ title: 'Sukses!', description: 'Catatan telah dihapus.' });
        setLogs(prev => prev.filter(log => log.id !== id));
      } catch (error) {
        toast({ variant: 'destructive', title: 'Error', description: 'Gagal menghapus catatan.' });
      }
    });
  };

  const canAddLog = currentUser.role === 'Admin Proyek' || currentUser.role === 'Rekrutmen';
  const canFilterUser = currentUser.role === 'Administrator' || currentUser.role === 'HR';

  return (
    <>
    <Card>
      <CardHeader>
        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <CardTitle>Buku Catatan Kerja</CardTitle>
            <CardDescription>
              {canAddLog 
                ? 'Catat dan lihat aktivitas kerja harian Anda.' 
                : 'Lihat catatan kerja harian dari tim Anda.'
              }
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
             {canFilterUser && (
                <Select value={userFilter} onValueChange={setUserFilter}>
                    <SelectTrigger className="w-full sm:w-[200px]">
                        <SelectValue placeholder="Filter Pengguna" />
                    </SelectTrigger>
                    <SelectContent>
                        <SelectItem value="all">Semua Pengguna</SelectItem>
                        {usersForFilter.map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}
                    </SelectContent>
                </Select>
             )}
             <Popover>
                <PopoverTrigger asChild>
                    <Button variant={'outline'} className={cn('w-full sm:w-[240px] justify-start text-left font-normal', !date && 'text-muted-foreground')}>
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {date ? format(date, 'PPP') : <span>Pilih tanggal</span>}
                    </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0"><Calendar mode="single" selected={date} onSelect={setDate} initialFocus /></PopoverContent>
            </Popover>
            {canAddLog && (
              <Button onClick={() => handleOpenDialog()}>
                <PlusCircle className="mr-2 h-4 w-4" /> Tambah Catatan
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[65vh]">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tanggal</TableHead>
                {canFilterUser && <TableHead>Pengguna</TableHead>}
                <TableHead>Jumlah Catatan</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {groupedLogs.length > 0 ? (
                groupedLogs.map((group) => (
                  <TableRow key={group.key}>
                    <TableCell>{format(new Date(group.date), 'PPP')}</TableCell>
                    {canFilterUser && <TableCell>{group.userName}</TableCell>}
                    <TableCell>{group.count} catatan</TableCell>
                    <TableCell className="text-right">
                       <Button variant="ghost" size="icon" onClick={() => handleViewDetails(group)}><Eye className="h-4 w-4" /></Button>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={canFilterUser ? 4 : 3} className="h-24 text-center">
                    Tidak ada catatan untuk tanggal yang dipilih.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </ScrollArea>
      </CardContent>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-3xl h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle>{editingLog ? 'Edit Catatan Kerja' : 'Tambah Catatan Kerja Baru'}</DialogTitle>
            <DialogDescription>Tanggal: {format(new Date(), 'PPP')}</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="flex-1 flex flex-col overflow-hidden">
            <ScrollArea className="flex-1 pr-6">
                <div className="space-y-4">
                    {logEntries.map((entry, index) => (
                        <div key={entry.id} className="space-y-3 p-4 border rounded-lg relative">
                             {!editingLog && (
                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="icon"
                                    className="absolute top-2 right-2 h-7 w-7"
                                    onClick={() => removeLogEntry(entry.id)}
                                    disabled={logEntries.length <= 1}
                                >
                                    <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                             )}
                             <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor={`time-${entry.id}`}>Waktu</Label>
                                    <Input id={`time-${entry.id}`} type="time" value={entry.time} onChange={(e) => handleEntryChange(entry.id, 'time', e.target.value)} required />
                                </div>
                                <div className="space-y-2">
                                  <Label htmlFor={`category-${entry.id}`}>Kategori Pekerjaan</Label>
                                  <Select value={entry.category} onValueChange={(value) => handleEntryChange(entry.id, 'category', value)}>
                                      <SelectTrigger id={`category-${entry.id}`}><SelectValue /></SelectTrigger>
                                      <SelectContent>
                                          <SelectItem value="Low Priority">Low Priority</SelectItem>
                                          <SelectItem value="High Priority">High Priority</SelectItem>
                                          <SelectItem value="Urgent Priority">Urgent Priority</SelectItem>
                                      </SelectContent>
                                  </Select>
                                </div>
                             </div>
                            <div className="space-y-2">
                                <Label htmlFor={`title-${entry.id}`}>Nama Pekerjaan</Label>
                                <Input id={`title-${entry.id}`} value={entry.title} onChange={(e) => handleEntryChange(entry.id, 'title', e.target.value)} placeholder="e.g., Follow up kandidat" required />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor={`description-${entry.id}`}>Deskripsi/Detail Pekerjaan</Label>
                                <Textarea id={`description-${entry.id}`} value={entry.description} onChange={(e) => handleEntryChange(entry.id, 'description', e.target.value)} placeholder="Jelaskan aktivitas yang dilakukan..." required />
                            </div>
                        </div>
                    ))}
                    {!editingLog && (
                        <Button type="button" variant="outline" onClick={addLogEntry}>
                            <PlusCircle className="mr-2 h-4 w-4" /> Tambah Catatan Lain
                        </Button>
                    )}
                </div>
            </ScrollArea>
            <DialogFooter className="pt-4 mt-auto">
              <DialogClose asChild><Button type="button" variant="outline">Batal</Button></DialogClose>
              <Button type="submit" disabled={isPending}>
                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Simpan
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
      
      <Dialog open={isDetailDialogOpen} onOpenChange={setIsDetailDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detail Catatan Kerja</DialogTitle>
            <DialogDescription>
              Oleh {selectedGroup?.userName} pada {selectedGroup && format(new Date(selectedGroup.date as string), 'PPP')}
            </DialogDescription>
          </DialogHeader>
          <ScrollArea className="max-h-[60vh] p-1">
            <div className="space-y-4 py-4 pr-4">
              {selectedGroup?.logs.map(log => (
                <div key={log.id} className={cn("space-y-2 border-l-4 pl-4 py-2", getPriorityVariant(log.category))}>
                  <div className="flex justify-between items-baseline">
                    <h4 className="font-semibold">{log.title}</h4>
                    <p className="text-xs text-muted-foreground">{format(new Date(log.date as string), 'HH:mm')}</p>
                  </div>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">{log.description}</p>
                   {log.userId === currentUser.id && (
                     <div className="flex gap-2 justify-end pt-2">
                         <Button variant="ghost" size="sm" onClick={() => handleOpenDialog(log)}><Pencil className="h-3 w-3 mr-1" /> Edit</Button>
                         <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/10 hover:text-destructive"><Trash2 className="h-3 w-3 mr-1" /> Hapus</Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>Hapus Catatan?</AlertDialogTitle>
                                    <AlertDialogDescription>Aksi ini tidak dapat dibatalkan.</AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>Batal</AlertDialogCancel>
                                    <AlertDialogAction onClick={() => {handleDelete(log.id); setIsDetailDialogOpen(false);}}>Hapus</AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </div>
                   )}
                </div>
              ))}
            </div>
          </ScrollArea>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDetailDialogOpen(false)}>Tutup</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
    </>
  );
}
