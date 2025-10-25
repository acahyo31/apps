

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
} from '@/components/ui/dialog';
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
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import type { KpiDefinition } from '@/lib/types';
import { createKpiDefinition, updateKpiDefinition, deleteKpiDefinition } from '@/actions/performance';
import { useRouter } from 'next/navigation';
import { Badge } from '@/components/ui/badge';
import { PlusCircle, Loader2, Trash2, Pencil } from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';

export default function KpiDefinitionsClientPage({ initialKpis }: { initialKpis: KpiDefinition[] }) {
  const [kpis, setKpis] = useState(initialKpis);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingKpi, setEditingKpi] = useState<Partial<KpiDefinition> | null>(null);
  const [selectedRoles, setSelectedRoles] = useState<Set<string>>(new Set());
  const [isPending, startTransition] = useTransition();
  const { toast } = useToast();
  const router = useRouter();

  const handleOpenDialog = (kpi: Partial<KpiDefinition> | null = null) => {
    setEditingKpi(kpi);
    setSelectedRoles(new Set(kpi?.roles || []));
    setIsDialogOpen(true);
  };
  
  const handleRoleToggle = (role: string, checked: boolean) => {
      setSelectedRoles(prev => {
          const newRoles = new Set(prev);
          if (checked) {
              newRoles.add(role);
          } else {
              newRoles.delete(role);
          }
          return newRoles;
      });
  }

  const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const data: Omit<KpiDefinition, 'id'> = {
      name: formData.get('name') as string,
      description: formData.get('description') as string,
      weight: parseFloat(formData.get('weight') as string),
      roles: Array.from(selectedRoles) as any[],
    };

    startTransition(async () => {
      try {
        if (editingKpi?.id) {
          await updateKpiDefinition(editingKpi.id, data);
          toast({ title: 'Sukses!', description: 'Indikator penilaian berhasil diperbarui.' });
        } else {
          await createKpiDefinition(data);
          toast({ title: 'Sukses!', description: 'Indikator penilaian baru berhasil ditambahkan.' });
        }
        setIsDialogOpen(false);
        router.refresh();
      } catch (error) {
        toast({ variant: 'destructive', title: 'Error', description: 'Gagal menyimpan indikator.' });
      }
    });
  };

  const handleDelete = (id: string) => {
    startTransition(async () => {
      try {
        await deleteKpiDefinition(id);
        toast({ title: 'Sukses!', description: 'Indikator penilaian telah dihapus.' });
        router.refresh();
      } catch (error) {
        toast({ variant: 'destructive', title: 'Error', description: 'Gagal menghapus indikator.' });
      }
    });
  };
  
  const allRoles: ('Team Leader' | 'Direksi' | 'HR')[] = ['Team Leader', 'Direksi', 'HR'];

  return (
    <>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Indikator Penilaian Kinerja (KPI)</CardTitle>
              <CardDescription>Kelola kriteria yang digunakan untuk penilaian kinerja karyawan.</CardDescription>
            </div>
            <Button onClick={() => handleOpenDialog()}><PlusCircle className="mr-2 h-4 w-4" /> Tambah Indikator</Button>
          </div>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nama Indikator</TableHead>
                <TableHead>Deskripsi</TableHead>
                <TableHead>Bobot</TableHead>
                <TableHead>Peran Penilai</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {kpis.map((kpi) => (
                <TableRow key={kpi.id}>
                  <TableCell className="font-medium">{kpi.name}</TableCell>
                  <TableCell>{kpi.description}</TableCell>
                  <TableCell>{kpi.weight}</TableCell>
                  <TableCell>
                    <div className="flex flex-wrap gap-1">
                      {kpi.roles?.map(role => <Badge key={role} variant="secondary">{role}</Badge>)}
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                     <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(kpi)}><Pencil className="h-4 w-4" /></Button>
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                           <Button variant="ghost" size="icon" className="text-destructive"><Trash2 className="h-4 w-4" /></Button>
                        </AlertDialogTrigger>
                         <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>Anda yakin?</AlertDialogTitle>
                              <AlertDialogDescription>Aksi ini akan menghapus indikator secara permanen.</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                                <AlertDialogCancel>Batal</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDelete(kpi.id)}>Hapus</AlertDialogAction>
                            </AlertDialogFooter>
                        </AlertDialogContent>
                    </AlertDialog>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogContent>
              <DialogHeader>
                  <DialogTitle>{editingKpi?.id ? 'Edit Indikator' : 'Tambah Indikator Baru'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="space-y-2">
                      <Label htmlFor="name">Nama Indikator</Label>
                      <Input id="name" name="name" defaultValue={editingKpi?.name} required />
                  </div>
                  <div className="space-y-2">
                      <Label htmlFor="description">Deskripsi</Label>
                      <Textarea id="description" name="description" defaultValue={editingKpi?.description} required />
                  </div>
                  <div className="space-y-2">
                      <Label htmlFor="weight">Bobot</Label>
                      <Input id="weight" name="weight" type="number" step="0.01" min="0" max="1" defaultValue={editingKpi?.weight} required />
                      <p className="text-xs text-muted-foreground">Gunakan format desimal, contoh: 0.25 untuk 25%.</p>
                  </div>
                   <div className="space-y-3">
                      <Label>Peran Penilai</Label>
                      <div className="grid grid-cols-2 gap-4">
                          {allRoles.map(role => (
                               <div key={role} className="flex items-center space-x-2">
                                  <Checkbox 
                                      id={`role-${role}`} 
                                      checked={selectedRoles.has(role)} 
                                      onCheckedChange={(checked) => handleRoleToggle(role, !!checked)}
                                  />
                                  <Label htmlFor={`role-${role}`}>{role}</Label>
                              </div>
                          ))}
                      </div>
                  </div>
                  <DialogFooter>
                      <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>Batal</Button>
                      <Button type="submit" disabled={isPending}>
                          {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          Simpan
                      </Button>
                  </DialogFooter>
              </form>
          </DialogContent>
      </Dialog>
    </>
  );
}
