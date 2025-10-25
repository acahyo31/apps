
'use client';

import { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import type { ProjectStats } from './page';
import { Users, UserCheck, UserX, UserRoundSearch, Briefcase, Phone, UserSquare, Eye } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';

export default function ManagementDashboardClient({ projectStats }: { projectStats: ProjectStats[] }) {
  const [selectedProject, setSelectedProject] = useState<ProjectStats | null>(null);

  const formatPhoneNumberForWhatsApp = (phone?: string) => {
    if (!phone) return '';
    // Remove non-numeric characters and ensure it starts with '62'
    let cleaned = phone.replace(/\D/g, '');
    if (cleaned.startsWith('0')) {
      cleaned = '62' + cleaned.substring(1);
    } else if (!cleaned.startsWith('62')) {
      cleaned = '62' + cleaned;
    }
    return `https://wa.me/${cleaned}`;
  };

  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle>Statistik Proyek</CardTitle>
          <CardDescription>Klik "Lihat Detail" untuk melihat informasi lengkap setiap proyek.</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {projectStats.length > 0 ? (
            projectStats.map(({ site, stats }) => (
              <Card key={site.id} className="flex flex-col justify-between">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Briefcase className="h-5 w-5 text-muted-foreground" />
                    {site.name}
                  </CardTitle>
                  <CardDescription>{(stats.active + stats.separated + stats.pending)} Total Karyawan</CardDescription>
                </CardHeader>
                <CardContent className="flex-grow space-y-2 text-sm">
                   <div className="flex justify-between items-center">
                        <span className="flex items-center gap-2 text-green-600">
                           <UserCheck className="h-4 w-4" /> Aktif
                        </span>
                        <span className="font-bold">{stats.active}</span>
                   </div>
                   <div className="flex justify-between items-center">
                        <span className="flex items-center gap-2 text-red-600">
                           <UserX className="h-4 w-4" /> Keluar
                        </span>
                        <span className="font-bold">{stats.separated}</span>
                   </div>
                   <div className="flex justify-between items-center">
                        <span className="flex items-center gap-2 text-yellow-600">
                            <UserRoundSearch className="h-4 w-4" /> Pending
                        </span>
                       <span className="font-bold">{stats.pending}</span>
                   </div>
                </CardContent>
                <div className="p-4 pt-0">
                  <Button variant="outline" className="w-full" onClick={() => setSelectedProject({ site, stats })}>
                    <Eye className="mr-2 h-4 w-4" /> Lihat Detail
                  </Button>
                </div>
              </Card>
            ))
          ) : (
            <div className="col-span-full text-center text-muted-foreground py-10">
              Tidak ada data proyek untuk ditampilkan.
            </div>
          )}
        </CardContent>
      </Card>
      
      <Dialog open={!!selectedProject} onOpenChange={(isOpen) => !isOpen && setSelectedProject(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl">
              <Briefcase className="h-5 w-5" /> {selectedProject?.site.name}
            </DialogTitle>
            <DialogDescription>Detail informasi proyek dan kontak.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="p-4 bg-muted/50 rounded-lg">
              <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-xs">PIC Proyek</Label>
                    <p className="font-semibold">{selectedProject?.site.picName || 'N/A'}</p>
                  </div>
                  {selectedProject?.site.picContact && (
                    <Button asChild size="sm">
                      <a href={formatPhoneNumberForWhatsApp(selectedProject.site.picContact)} target="_blank" rel="noopener noreferrer">
                        <Phone className="mr-2 h-4 w-4" /> Hubungi
                      </a>
                    </Button>
                  )}
              </div>
            </div>
            <div>
              <Label className="text-xs">Pengawas</Label>
              {selectedProject?.site.supervisors && selectedProject.site.supervisors.length > 0 ? (
                <ul className="mt-1 space-y-2 text-sm">
                  {selectedProject.site.supervisors.map(s => (
                    <li key={s.id} className="flex items-center justify-between">
                      <span>{s.name}</span>
                      {s.phone && (
                        <Button asChild variant="link" className="p-0 h-auto">
                           <a href={formatPhoneNumberForWhatsApp(s.phone)} target="_blank" rel="noopener noreferrer">
                                <Phone className="mr-1 h-3 w-3" /> {s.phone}
                           </a>
                        </Button>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground">Tidak ada data pengawas.</p>
              )}
            </div>
            <div className="border-t pt-4">
              <Label className="text-xs">Total Karyawan Aktif</Label>
              <p className="text-2xl font-bold">{selectedProject?.stats.active}</p>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelectedProject(null)}>Tutup</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
